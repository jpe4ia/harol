-- ================================================================
-- HAROL - Schéma Questionnaire Investisseur & Workflow Onboarding
-- Version 1.0
-- ================================================================

-- Table principale du workflow onboarding
CREATE TABLE IF NOT EXISTS onboarding_workflow (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  
  -- Étapes du workflow
  step_questionnaire TEXT DEFAULT 'pending' CHECK (step_questionnaire IN ('pending', 'completed', 'rejected', 'eliminated')),
  step_pacte TEXT DEFAULT 'pending' CHECK (step_pacte IN ('pending', 'completed')),
  step_kyc TEXT DEFAULT 'pending' CHECK (step_kyc IN ('pending', 'uploaded', 'validated', 'rejected')),
  step_final TEXT DEFAULT 'pending' CHECK (step_final IN ('pending', 'approved', 'rejected')),
  
  -- Dates de complétion
  questionnaire_completed_at TIMESTAMPTZ,
  pacte_signed_at TIMESTAMPTZ,
  kyc_completed_at TIMESTAMPTZ,
  final_approved_at TIMESTAMPTZ,
  
  -- Métadonnées
  rejection_reason TEXT,
  rejection_step TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table des réponses au questionnaire investisseur
CREATE TABLE IF NOT EXISTS questionnaire_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  workflow_id UUID REFERENCES onboarding_workflow(id) ON DELETE CASCADE,
  
  -- Version du questionnaire
  questionnaire_version TEXT DEFAULT '1.0',
  
  -- SECTION 1 - Identification (stocké dans profiles, référencé ici)
  identity_confirmed BOOLEAN DEFAULT FALSE,
  
  -- SECTION 2 - Situation financière
  annual_income TEXT, -- '<30k', '30-60k', '60-100k', '>100k'
  financial_patrimony TEXT, -- '<50k', '50-150k', '150-500k', '>500k'
  patrimony_share TEXT, -- '<10%', '10-25%', '25-50%', '>50%'
  funds_not_essential BOOLEAN DEFAULT FALSE, -- Question éliminatoire
  
  -- SECTION 3 - Expérience des marchés
  investment_experience JSONB DEFAULT '[]', -- ['actions', 'etf', 'options', 'futures', 'crypto', 'aucun']
  investment_seniority TEXT, -- '<1an', '1-3ans', '3-5ans', '>5ans'
  experienced_30_loss BOOLEAN,
  
  -- SECTION 4 - Compréhension Futures & Risque
  understands_leverage BOOLEAN DEFAULT FALSE,
  understands_scalping_losses BOOLEAN DEFAULT FALSE,
  understands_drawdowns BOOLEAN DEFAULT FALSE,
  understands_rapid_loss BOOLEAN DEFAULT FALSE,
  understands_past_performance BOOLEAN DEFAULT FALSE,
  futures_risk_answer TEXT, -- 'loss_important', 'capital_reduced', 'dont_know' (éliminatoire si 'dont_know')
  
  -- SECTION 5 - Trading algorithmique
  accepts_algo_trading BOOLEAN DEFAULT FALSE, -- Éliminatoire
  accepts_spread_strategies BOOLEAN DEFAULT FALSE,
  understands_technical_risks BOOLEAN DEFAULT FALSE,
  
  -- SECTION 6 - Absence de garantie & Décharge
  accepts_no_capital_guarantee BOOLEAN DEFAULT FALSE, -- Éliminatoire
  accepts_no_performance_promise BOOLEAN DEFAULT FALSE, -- Éliminatoire
  accepts_potential_total_loss BOOLEAN DEFAULT FALSE, -- Éliminatoire
  accepts_obligation_moyens BOOLEAN DEFAULT FALSE,
  accepts_no_financial_advice BOOLEAN DEFAULT FALSE, -- Éliminatoire
  accepts_irrevocably BOOLEAN DEFAULT FALSE,
  
  -- SECTION 7 - Statut investisseur
  understands_shareholder_status BOOLEAN DEFAULT FALSE, -- Éliminatoire
  understands_prop_trading BOOLEAN DEFAULT FALSE,
  
  -- SECTION 9 (AML) - Origine des fonds
  funds_lawful_origin BOOLEAN DEFAULT FALSE, -- Éliminatoire
  
  -- SECTION 8 - Signature électronique
  signature_name TEXT,
  signature_date DATE,
  signature_confirmed BOOLEAN DEFAULT FALSE, -- Éliminatoire (validation finale)
  
  -- Métadonnées d'archivage
  ip_address TEXT,
  user_agent TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Résultat
  is_eligible BOOLEAN,
  elimination_reasons JSONB DEFAULT '[]', -- Liste des raisons d'élimination
  has_warning BOOLEAN DEFAULT FALSE, -- Si patrimony_share = '25-50%'
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table d'historique/audit du workflow
CREATE TABLE IF NOT EXISTS workflow_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id UUID REFERENCES onboarding_workflow(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  
  action TEXT NOT NULL, -- 'questionnaire_submitted', 'questionnaire_eliminated', 'pacte_signed', 'kyc_uploaded', 'kyc_validated', 'final_approved', 'rejected'
  step TEXT, -- 'questionnaire', 'pacte', 'kyc', 'final'
  details JSONB,
  
  performed_by UUID REFERENCES profiles(id), -- NULL si automatique, sinon ID admin
  ip_address TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_onboarding_workflow_user ON onboarding_workflow(user_id);
CREATE INDEX IF NOT EXISTS idx_questionnaire_responses_user ON questionnaire_responses(user_id);
CREATE INDEX IF NOT EXISTS idx_workflow_audit_log_workflow ON workflow_audit_log(workflow_id);

-- RLS Policies
ALTER TABLE onboarding_workflow ENABLE ROW LEVEL SECURITY;
ALTER TABLE questionnaire_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_audit_log ENABLE ROW LEVEL SECURITY;

-- Utilisateur peut voir son propre workflow
CREATE POLICY "Users view own workflow"
ON onboarding_workflow FOR SELECT
USING (user_id = auth.uid() OR public.get_user_role() IN ('super_admin', 'admin'));

-- Utilisateur peut créer son workflow
CREATE POLICY "Users create own workflow"
ON onboarding_workflow FOR INSERT
WITH CHECK (user_id = auth.uid());

-- Admin peut tout modifier
CREATE POLICY "Admin update workflow"
ON onboarding_workflow FOR UPDATE
USING (public.get_user_role() IN ('super_admin', 'admin'));

-- Questionnaire responses
CREATE POLICY "Users view own questionnaire"
ON questionnaire_responses FOR SELECT
USING (user_id = auth.uid() OR public.get_user_role() IN ('super_admin', 'admin'));

CREATE POLICY "Users create own questionnaire"
ON questionnaire_responses FOR INSERT
WITH CHECK (user_id = auth.uid());

-- Audit log (lecture seule pour admins)
CREATE POLICY "Admin view audit log"
ON workflow_audit_log FOR SELECT
USING (public.get_user_role() IN ('super_admin', 'admin'));

CREATE POLICY "System insert audit log"
ON workflow_audit_log FOR INSERT
WITH CHECK (true);

-- Fonction pour créer automatiquement un workflow à la création du profil
CREATE OR REPLACE FUNCTION create_onboarding_workflow()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO onboarding_workflow (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour créer le workflow automatiquement
DROP TRIGGER IF EXISTS on_profile_created_workflow ON profiles;
CREATE TRIGGER on_profile_created_workflow
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION create_onboarding_workflow();

-- ================================================================
-- FIN - Exécuter ce script dans Supabase SQL Editor
-- ================================================================







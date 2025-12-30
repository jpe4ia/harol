-- ================================================================
-- HAROL - Schéma Pacte d'Actionnaires
-- Version 1.0
-- ================================================================

-- Table des signatures du pacte d'actionnaires
CREATE TABLE IF NOT EXISTS pacte_signatures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  workflow_id UUID REFERENCES onboarding_workflow(id) ON DELETE CASCADE,
  
  -- Version du pacte
  pacte_version TEXT DEFAULT '1.0',
  
  -- Informations de signature
  signatory_name TEXT NOT NULL,
  signature_location TEXT NOT NULL,
  signature_date DATE NOT NULL,
  
  -- Confirmations articles clés
  confirms_article_2 BOOLEAN DEFAULT FALSE, -- Statut actionnaires
  confirms_article_3 BOOLEAN DEFAULT FALSE, -- Gouvernance
  confirms_article_5 BOOLEAN DEFAULT FALSE, -- Risque et responsabilité
  confirms_article_6 BOOLEAN DEFAULT FALSE, -- Cessibilité
  confirms_article_7 BOOLEAN DEFAULT FALSE, -- Sortie
  confirms_article_8 BOOLEAN DEFAULT FALSE, -- Non-contestation
  confirms_article_9 BOOLEAN DEFAULT FALSE, -- Confidentialité
  
  -- Validation finale
  accepts_full_agreement BOOLEAN DEFAULT FALSE,
  
  -- Référence au questionnaire
  questionnaire_id UUID REFERENCES questionnaire_responses(id),
  
  -- Métadonnées d'archivage
  ip_address TEXT,
  user_agent TEXT,
  
  -- Timestamps
  signed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_pacte_signatures_user ON pacte_signatures(user_id);
CREATE INDEX IF NOT EXISTS idx_pacte_signatures_workflow ON pacte_signatures(workflow_id);

-- RLS
ALTER TABLE pacte_signatures ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users view own pacte signature"
ON pacte_signatures FOR SELECT
USING (user_id = auth.uid() OR public.get_user_role() IN ('super_admin', 'admin'));

CREATE POLICY "Users create own pacte signature"
ON pacte_signatures FOR INSERT
WITH CHECK (user_id = auth.uid());

-- ================================================================
-- FIN - Exécuter ce script dans Supabase SQL Editor
-- ================================================================







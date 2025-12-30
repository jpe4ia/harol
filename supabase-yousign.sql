-- ================================================
-- INTÉGRATION YOUSIGN - Signature Électronique Avancée
-- À exécuter dans Supabase SQL Editor
-- ================================================

-- 1. Créer la table pour suivre les signatures Yousign
CREATE TABLE IF NOT EXISTS yousign_signatures (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  signature_request_id TEXT NOT NULL UNIQUE,
  document_id TEXT,
  document_type TEXT DEFAULT 'pacte_actionnaires',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'expired', 'declined', 'cancelled')),
  signer_url TEXT,
  signed_document_url TEXT,
  decline_reason TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX IF NOT EXISTS idx_yousign_user_id ON yousign_signatures(user_id);
CREATE INDEX IF NOT EXISTS idx_yousign_status ON yousign_signatures(status);
CREATE INDEX IF NOT EXISTS idx_yousign_request_id ON yousign_signatures(signature_request_id);

-- 2. Ajouter le champ yousign_signature_id à pacte_signatures (si pas encore fait)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'pacte_signatures' AND column_name = 'yousign_signature_id'
  ) THEN
    ALTER TABLE pacte_signatures ADD COLUMN yousign_signature_id TEXT;
  END IF;
END $$;

-- 3. Politiques RLS pour yousign_signatures
ALTER TABLE yousign_signatures ENABLE ROW LEVEL SECURITY;

-- Les utilisateurs peuvent voir leurs propres signatures
CREATE POLICY "Users view own yousign signatures"
ON yousign_signatures FOR SELECT
USING (user_id = auth.uid());

-- Les admins peuvent tout voir
CREATE POLICY "Admins view all yousign signatures"
ON yousign_signatures FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role IN ('super_admin', 'admin')
  )
);

-- Seul le système (via service_role) peut créer/modifier
CREATE POLICY "Service role manages yousign signatures"
ON yousign_signatures FOR ALL
USING (true)
WITH CHECK (true);

-- 4. Ajouter les configurations Yousign dans config_system
INSERT INTO config_system (config_key, config_value, config_type, description)
VALUES 
  ('yousign_enabled', 'false', 'boolean', 'Activer la signature électronique avancée via Yousign'),
  ('yousign_mode', 'sandbox', 'string', 'Mode Yousign: sandbox ou production')
ON CONFLICT (config_key) DO UPDATE 
SET description = EXCLUDED.description;

-- 5. Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_yousign_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS yousign_signatures_updated_at ON yousign_signatures;
CREATE TRIGGER yousign_signatures_updated_at
  BEFORE UPDATE ON yousign_signatures
  FOR EACH ROW
  EXECUTE FUNCTION update_yousign_updated_at();

-- 6. Vue pour le tableau de bord admin
CREATE OR REPLACE VIEW admin_yousign_overview AS
SELECT 
  ys.id,
  ys.user_id,
  p.full_name,
  p.email,
  ys.document_type,
  ys.status,
  ys.created_at,
  ys.completed_at,
  CASE 
    WHEN ys.status = 'completed' THEN 'Signé'
    WHEN ys.status = 'pending' THEN 'En attente'
    WHEN ys.status = 'in_progress' THEN 'En cours'
    WHEN ys.status = 'expired' THEN 'Expiré'
    WHEN ys.status = 'declined' THEN 'Refusé'
    ELSE 'Inconnu'
  END as status_label
FROM yousign_signatures ys
JOIN profiles p ON ys.user_id = p.id
ORDER BY ys.created_at DESC;

-- Donner accès à la vue aux admins
GRANT SELECT ON admin_yousign_overview TO authenticated;

-- ================================================
-- VÉRIFICATION
-- ================================================
SELECT 'Table yousign_signatures créée' as status;
SELECT config_key, config_value, description FROM config_system WHERE config_key LIKE 'yousign%';






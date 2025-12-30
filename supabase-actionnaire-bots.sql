-- Migration: Ajouter visibilité bots pour actionnaires + bots manquants
-- Date: 2025-12-31

-- 1. Ajouter colonne visible_to_actionnaires à la table bots
ALTER TABLE bots ADD COLUMN IF NOT EXISTS visible_to_actionnaires BOOLEAN DEFAULT false;

-- 2. Ajouter les bots manquants (KBOT_B et KBOT_D)
INSERT INTO bots (name, code, description, strategy_type, status, visible_to_actionnaires)
VALUES 
  ('KBOT B - Spreader Original', 'KBOT_B_SPREADER_ORIGINAL', 'Bot de spread MNQ/MES original', 'spread', 'stopped', false),
  ('KBOT D - Scalper ATR<20', 'KBOT_D_SCALPER_ATR20', 'Scalping faible volatilité (ATR < 20)', 'scalping', 'stopped', false)
ON CONFLICT (code) DO NOTHING;

-- 3. Mettre à jour les bots existants (aucun visible par défaut)
UPDATE bots SET visible_to_actionnaires = false WHERE visible_to_actionnaires IS NULL;

-- 4. Index pour performance
CREATE INDEX IF NOT EXISTS idx_bots_visible_actionnaires ON bots(visible_to_actionnaires);

-- 5. Vérification - devrait montrer 4 bots
SELECT code, name, visible_to_actionnaires FROM bots ORDER BY code;


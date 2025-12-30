-- Ajouter la colonne interface_url à la table bots
ALTER TABLE bots ADD COLUMN IF NOT EXISTS interface_url TEXT;

-- Mettre à jour les URLs des bots existants
UPDATE bots SET interface_url = 'https://bots-api.harol.org/scalper/' WHERE code = 'KBOT_A_SCALPING';
UPDATE bots SET interface_url = 'https://bots-api.harol.org/spreader-pure/' WHERE code = 'KBOT_C_SPREADER';

-- Insérer KBOT D - Scalper ATR20
INSERT INTO bots (name, code, description, strategy_type, status, interface_url) VALUES
  ('KBOT D - Scalper ATR<20', 'KBOT_D_SCALPER_ATR20', 'Bot de scalping faible volatilité (ATR<20)', 'scalping', 'running', 'https://bots-api.harol.org/scalper-atr20/')
ON CONFLICT (code) DO UPDATE SET
  interface_url = EXCLUDED.interface_url,
  name = EXCLUDED.name,
  description = EXCLUDED.description;


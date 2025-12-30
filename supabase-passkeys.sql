-- =====================================================
-- SCHÉMA POUR L'AUTHENTIFICATION BIOMÉTRIQUE (WebAuthn/Passkeys)
-- =====================================================
-- Ce schéma permet aux utilisateurs d'utiliser Touch ID, Face ID,
-- empreinte digitale ou Windows Hello comme méthode 2FA alternative

-- Table pour stocker les credentials Passkey/WebAuthn
CREATE TABLE IF NOT EXISTS passkeys (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    
    -- Identifiants WebAuthn
    credential_id TEXT NOT NULL UNIQUE,
    public_key TEXT NOT NULL,
    
    -- Métadonnées du dispositif
    device_name TEXT,
    device_type TEXT, -- 'platform' (biométrie intégrée) ou 'cross-platform' (clé USB)
    transports TEXT[], -- ['internal', 'usb', 'ble', 'nfc']
    
    -- Compteur pour prévenir les attaques par rejeu
    counter INTEGER DEFAULT 0,
    
    -- Informations sur l'authenticator
    aaguid TEXT, -- ID de l'authenticator (ex: Touch ID, Face ID)
    
    -- Statut
    is_active BOOLEAN DEFAULT true,
    last_used_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Index pour recherches rapides
    CONSTRAINT unique_credential_per_user UNIQUE (user_id, credential_id)
);

-- Table pour stocker les challenges temporaires (anti-rejeu)
CREATE TABLE IF NOT EXISTS passkey_challenges (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    challenge TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('registration', 'authentication')),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour performances
CREATE INDEX IF NOT EXISTS idx_passkeys_user_id ON passkeys(user_id);
CREATE INDEX IF NOT EXISTS idx_passkeys_credential_id ON passkeys(credential_id);
CREATE INDEX IF NOT EXISTS idx_passkey_challenges_user_id ON passkey_challenges(user_id);
CREATE INDEX IF NOT EXISTS idx_passkey_challenges_expires ON passkey_challenges(expires_at);

-- Fonction pour nettoyer les challenges expirés
CREATE OR REPLACE FUNCTION cleanup_expired_challenges()
RETURNS void AS $$
BEGIN
    DELETE FROM passkey_challenges 
    WHERE expires_at < NOW() OR used = true;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_passkey_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER passkeys_updated_at
    BEFORE UPDATE ON passkeys
    FOR EACH ROW
    EXECUTE FUNCTION update_passkey_timestamp();

-- RLS (Row Level Security)
ALTER TABLE passkeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE passkey_challenges ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour passkeys
CREATE POLICY "Users can view their own passkeys"
    ON passkeys FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own passkeys"
    ON passkeys FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own passkeys"
    ON passkeys FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own passkeys"
    ON passkeys FOR DELETE
    USING (auth.uid() = user_id);

-- Politiques RLS pour challenges
CREATE POLICY "Users can view their own challenges"
    ON passkey_challenges FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own challenges"
    ON passkey_challenges FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own challenges"
    ON passkey_challenges FOR UPDATE
    USING (auth.uid() = user_id);

-- Commentaires
COMMENT ON TABLE passkeys IS 'Stocke les credentials WebAuthn/Passkey pour authentification biométrique';
COMMENT ON COLUMN passkeys.credential_id IS 'ID unique du credential généré par l authenticator';
COMMENT ON COLUMN passkeys.public_key IS 'Clé publique COSE encodée en base64';
COMMENT ON COLUMN passkeys.device_type IS 'platform = biométrie intégrée (Touch ID, Face ID), cross-platform = clé externe';
COMMENT ON COLUMN passkeys.counter IS 'Compteur incrémenté à chaque utilisation pour détecter les clones';


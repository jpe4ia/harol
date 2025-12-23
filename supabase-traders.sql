-- =====================================================
-- HAROL TRADERS - Tables et Configuration
-- Script à exécuter dans Supabase SQL Editor
-- =====================================================

-- NOTE: Le type role dans profiles est un TEXT, pas un ENUM
-- Le rôle 'trader' sera simplement accepté comme valeur TEXT

-- 1. Table des candidatures traders
CREATE TABLE IF NOT EXISTS trader_candidatures (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    city TEXT,
    country TEXT DEFAULT 'France',
    trading_experience_years INTEGER DEFAULT 0,
    markets_traded TEXT[] DEFAULT '{}',
    strategies_used TEXT[] DEFAULT '{}',
    average_monthly_return TEXT,
    max_drawdown_experienced TEXT,
    capital_available TEXT,
    available_hours_per_day INTEGER DEFAULT 8,
    has_own_setup BOOLEAN DEFAULT false,
    motivation TEXT NOT NULL,
    linkedin_url TEXT,
    cv_file_path TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'interview_scheduled', 'accepted', 'rejected')),
    admin_notes TEXT,
    interview_date TIMESTAMP WITH TIME ZONE,
    reviewed_by UUID REFERENCES profiles(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    ip_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Table des profils traders (pour ceux acceptés et actifs)
CREATE TABLE IF NOT EXISTS trader_profiles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
    trader_code TEXT UNIQUE NOT NULL, -- ex: TRD-001
    trading_capital DECIMAL(15,2) DEFAULT 0,
    max_daily_loss DECIMAL(15,2) DEFAULT 500, -- Perte max journalière autorisée
    max_total_drawdown DECIMAL(5,2) DEFAULT 10, -- Drawdown max en %
    profit_share_percentage DECIMAL(5,2) DEFAULT 50, -- % de profit partagé
    is_active BOOLEAN DEFAULT true,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Table des trades des traders
CREATE TABLE IF NOT EXISTS trader_trades (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    trader_id UUID REFERENCES trader_profiles(id) ON DELETE CASCADE NOT NULL,
    trade_date DATE NOT NULL,
    symbol TEXT NOT NULL,
    side TEXT NOT NULL CHECK (side IN ('LONG', 'SHORT')),
    entry_price DECIMAL(15,6) NOT NULL,
    exit_price DECIMAL(15,6),
    quantity DECIMAL(15,6) NOT NULL,
    pnl DECIMAL(15,2),
    pnl_percentage DECIMAL(10,4),
    fees DECIMAL(15,2) DEFAULT 0,
    entry_time TIMESTAMP WITH TIME ZONE NOT NULL,
    exit_time TIMESTAMP WITH TIME ZONE,
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'closed', 'cancelled')),
    strategy TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Table des performances journalières
CREATE TABLE IF NOT EXISTS trader_daily_performance (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    trader_id UUID REFERENCES trader_profiles(id) ON DELETE CASCADE NOT NULL,
    date DATE NOT NULL,
    starting_balance DECIMAL(15,2) NOT NULL,
    ending_balance DECIMAL(15,2) NOT NULL,
    daily_pnl DECIMAL(15,2) NOT NULL,
    daily_return_percentage DECIMAL(10,4) NOT NULL,
    total_trades INTEGER DEFAULT 0,
    winning_trades INTEGER DEFAULT 0,
    losing_trades INTEGER DEFAULT 0,
    max_drawdown DECIMAL(15,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(trader_id, date)
);

-- 5. Table des performances mensuelles
CREATE TABLE IF NOT EXISTS trader_monthly_performance (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    trader_id UUID REFERENCES trader_profiles(id) ON DELETE CASCADE NOT NULL,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
    starting_balance DECIMAL(15,2) NOT NULL,
    ending_balance DECIMAL(15,2) NOT NULL,
    monthly_pnl DECIMAL(15,2) NOT NULL,
    monthly_return_percentage DECIMAL(10,4) NOT NULL,
    total_trades INTEGER DEFAULT 0,
    winning_trades INTEGER DEFAULT 0,
    losing_trades INTEGER DEFAULT 0,
    win_rate DECIMAL(5,2) DEFAULT 0,
    profit_factor DECIMAL(10,4),
    max_drawdown DECIMAL(15,2) DEFAULT 0,
    sharpe_ratio DECIMAL(10,4),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(trader_id, year, month)
);

-- 6. Table des objectifs/limites journalières
CREATE TABLE IF NOT EXISTS trader_daily_limits (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    trader_id UUID REFERENCES trader_profiles(id) ON DELETE CASCADE NOT NULL,
    date DATE NOT NULL,
    max_loss_reached BOOLEAN DEFAULT false,
    daily_loss DECIMAL(15,2) DEFAULT 0,
    trades_count INTEGER DEFAULT 0,
    is_locked BOOLEAN DEFAULT false,
    locked_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(trader_id, date)
);

-- 7. Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_trader_candidatures_status ON trader_candidatures(status);
CREATE INDEX IF NOT EXISTS idx_trader_candidatures_email ON trader_candidatures(email);
CREATE INDEX IF NOT EXISTS idx_trader_trades_trader_date ON trader_trades(trader_id, trade_date);
CREATE INDEX IF NOT EXISTS idx_trader_daily_perf_trader ON trader_daily_performance(trader_id);
CREATE INDEX IF NOT EXISTS idx_trader_monthly_perf_trader ON trader_monthly_performance(trader_id);

-- 8. RLS Policies

-- Activer RLS sur toutes les tables
ALTER TABLE trader_candidatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_daily_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_monthly_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_daily_limits ENABLE ROW LEVEL SECURITY;

-- Supprimer les anciennes policies si elles existent
DROP POLICY IF EXISTS "Anyone can submit candidature" ON trader_candidatures;
DROP POLICY IF EXISTS "Admins can view all candidatures" ON trader_candidatures;
DROP POLICY IF EXISTS "Admins can update candidatures" ON trader_candidatures;
DROP POLICY IF EXISTS "Traders can view own profile" ON trader_profiles;
DROP POLICY IF EXISTS "Admins can view all trader profiles" ON trader_profiles;
DROP POLICY IF EXISTS "Admins can manage trader profiles" ON trader_profiles;
DROP POLICY IF EXISTS "Traders can manage own trades" ON trader_trades;
DROP POLICY IF EXISTS "Admins can view all trades" ON trader_trades;
DROP POLICY IF EXISTS "Traders can view own daily performance" ON trader_daily_performance;
DROP POLICY IF EXISTS "Admins can view all daily performance" ON trader_daily_performance;
DROP POLICY IF EXISTS "Traders can view own monthly performance" ON trader_monthly_performance;
DROP POLICY IF EXISTS "Admins can view all monthly performance" ON trader_monthly_performance;
DROP POLICY IF EXISTS "Traders can view own daily limits" ON trader_daily_limits;
DROP POLICY IF EXISTS "Admins can manage all daily limits" ON trader_daily_limits;

-- Candidatures: Lecture pour admins, insertion publique
CREATE POLICY "Anyone can submit candidature"
ON trader_candidatures FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admins can view all candidatures"
ON trader_candidatures FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_admin', 'admin')
    )
);

CREATE POLICY "Admins can update candidatures"
ON trader_candidatures FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_admin', 'admin')
    )
);

-- Trader Profiles
CREATE POLICY "Traders can view own profile"
ON trader_profiles FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all trader profiles"
ON trader_profiles FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_admin', 'admin')
    )
);

CREATE POLICY "Admins can manage trader profiles"
ON trader_profiles FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role = 'super_admin'
    )
);

-- Trader Trades
CREATE POLICY "Traders can manage own trades"
ON trader_trades FOR ALL
USING (
    trader_id IN (
        SELECT id FROM trader_profiles WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Admins can view all trades"
ON trader_trades FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_admin', 'admin')
    )
);

-- Daily Performance
CREATE POLICY "Traders can view own daily performance"
ON trader_daily_performance FOR SELECT
USING (
    trader_id IN (
        SELECT id FROM trader_profiles WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Admins can view all daily performance"
ON trader_daily_performance FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_admin', 'admin')
    )
);

-- Monthly Performance
CREATE POLICY "Traders can view own monthly performance"
ON trader_monthly_performance FOR SELECT
USING (
    trader_id IN (
        SELECT id FROM trader_profiles WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Admins can view all monthly performance"
ON trader_monthly_performance FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_admin', 'admin')
    )
);

-- Daily Limits
CREATE POLICY "Traders can view own daily limits"
ON trader_daily_limits FOR SELECT
USING (
    trader_id IN (
        SELECT id FROM trader_profiles WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Admins can manage all daily limits"
ON trader_daily_limits FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_admin', 'admin')
    )
);

-- 9. Fonction pour générer le code trader
CREATE OR REPLACE FUNCTION generate_trader_code()
RETURNS TEXT AS $$
DECLARE
    new_code TEXT;
    counter INTEGER;
BEGIN
    SELECT COUNT(*) + 1 INTO counter FROM trader_profiles;
    new_code := 'TRD-' || LPAD(counter::TEXT, 3, '0');
    RETURN new_code;
END;
$$ LANGUAGE plpgsql;

-- 10. Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_trader_candidatures_updated_at ON trader_candidatures;
CREATE TRIGGER update_trader_candidatures_updated_at
    BEFORE UPDATE ON trader_candidatures
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_trader_profiles_updated_at ON trader_profiles;
CREATE TRIGGER update_trader_profiles_updated_at
    BEFORE UPDATE ON trader_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 11. Bucket Storage pour les CV (à créer manuellement dans Storage si nécessaire)
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('trader-documents', 'trader-documents', false)
-- ON CONFLICT (id) DO NOTHING;

SELECT 'Tables et configuration traders créées avec succès!' as result;

-- ========================================
-- HAROL Trading Dashboard Pro - Schema SQL
-- ========================================
-- Ce script crée les tables nécessaires pour le dashboard de pilotage trading
-- basé sur la méthodologie SMART et le document de référence.

-- ========================================
-- 1. MISE À JOUR DE LA TABLE trader_profiles
-- ========================================

-- Ajouter les colonnes manquantes si elles n'existent pas
ALTER TABLE trader_profiles 
ADD COLUMN IF NOT EXISTS level VARCHAR(10) DEFAULT 'Jr', -- Jr, Int, Sr
ADD COLUMN IF NOT EXISTS mentor_id UUID REFERENCES trader_profiles(id),
ADD COLUMN IF NOT EXISTS instruments TEXT[] DEFAULT '{"MNQ", "MES"}',
ADD COLUMN IF NOT EXISTS shift_start TIME,
ADD COLUMN IF NOT EXISTS shift_end TIME,
ADD COLUMN IF NOT EXISTS notes TEXT;

-- ========================================
-- 2. MISE À JOUR DE LA TABLE trader_daily_performance
-- ========================================

-- Ajouter la colonne hourly_pnl pour la heatmap
ALTER TABLE trader_daily_performance
ADD COLUMN IF NOT EXISTS hourly_pnl DECIMAL(10,2)[] DEFAULT '{0,0,0,0,0,0}',
ADD COLUMN IF NOT EXISTS session_asie DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS session_europe DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS session_us DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS expectancy DECIMAL(10,4) DEFAULT 0,
ADD COLUMN IF NOT EXISTS profit_factor DECIMAL(10,4) DEFAULT 0,
ADD COLUMN IF NOT EXISTS risk_reward_ratio DECIMAL(10,4) DEFAULT 0,
ADD COLUMN IF NOT EXISTS notes TEXT;

-- ========================================
-- 3. TABLE trader_daily_limits (limites de risque)
-- ========================================

CREATE TABLE IF NOT EXISTS trader_daily_limits (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trader_id UUID NOT NULL REFERENCES trader_profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  current_daily_loss DECIMAL(10,2) DEFAULT 0,
  daily_limit_reached BOOLEAN DEFAULT FALSE,
  cutoff_triggered BOOLEAN DEFAULT FALSE,
  cutoff_time TIMESTAMPTZ,
  consecutive_losses INT DEFAULT 0,
  pause_triggered BOOLEAN DEFAULT FALSE,
  pause_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(trader_id, date)
);

-- ========================================
-- 4. TABLE trader_alerts (système d'alertes)
-- ========================================

CREATE TABLE IF NOT EXISTS trader_alerts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trader_id UUID NOT NULL REFERENCES trader_profiles(id) ON DELETE CASCADE,
  alert_type VARCHAR(50) NOT NULL, -- 'performance', 'risk', 'discipline', 'organizational'
  severity VARCHAR(20) NOT NULL, -- 'info', 'warning', 'critical'
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  is_resolved BOOLEAN DEFAULT FALSE,
  resolved_by UUID REFERENCES profiles(id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 5. TABLE trader_objectives (Objectifs SMART)
-- ========================================

CREATE TABLE IF NOT EXISTS trader_objectives (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trader_id UUID NOT NULL REFERENCES trader_profiles(id) ON DELETE CASCADE,
  level VARCHAR(10) NOT NULL DEFAULT 'Jr', -- Jr, Int, Sr
  daily_pnl_target DECIMAL(10,2) NOT NULL DEFAULT 10,
  min_winrate DECIMAL(5,2) NOT NULL DEFAULT 50,
  max_drawdown DECIMAL(10,2) NOT NULL DEFAULT 100,
  max_trades_per_day INT DEFAULT 45,
  valid_from DATE NOT NULL DEFAULT CURRENT_DATE,
  valid_until DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 6. TABLE trader_shifts (planning des shifts)
-- ========================================

CREATE TABLE IF NOT EXISTS trader_shifts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trader_id UUID NOT NULL REFERENCES trader_profiles(id) ON DELETE CASCADE,
  day_of_week INT NOT NULL, -- 0=Dimanche, 1=Lundi, ..., 6=Samedi
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  session VARCHAR(20), -- 'asie', 'europe', 'us', 'overlap'
  is_mentoring BOOLEAN DEFAULT FALSE,
  mentor_id UUID REFERENCES trader_profiles(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 7. TABLE trader_reports (rapports automatiques)
-- ========================================

CREATE TABLE IF NOT EXISTS trader_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  report_type VARCHAR(20) NOT NULL, -- 'daily', 'weekly', 'monthly'
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  total_pnl DECIMAL(12,2),
  total_trades INT,
  avg_winrate DECIMAL(5,2),
  max_drawdown DECIMAL(10,2),
  best_trader_id UUID REFERENCES trader_profiles(id),
  alerts_count INT DEFAULT 0,
  incidents_count INT DEFAULT 0,
  report_data JSONB, -- Données complètes en JSON
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  generated_by UUID REFERENCES profiles(id)
);

-- ========================================
-- 8. INSERTION DES OBJECTIFS SMART PAR DÉFAUT
-- ========================================

-- Objectifs pour Junior
INSERT INTO trader_objectives (trader_id, level, daily_pnl_target, min_winrate, max_drawdown, max_trades_per_day, valid_from)
SELECT id, 'Jr', 10, 50, 100, 45, CURRENT_DATE
FROM trader_profiles tp
WHERE NOT EXISTS (
  SELECT 1 FROM trader_objectives WHERE trader_id = tp.id AND level = 'Jr'
);

-- Objectifs pour Intermédiaire
INSERT INTO trader_objectives (trader_id, level, daily_pnl_target, min_winrate, max_drawdown, max_trades_per_day, valid_from)
SELECT id, 'Int', 20, 55, 200, 40, CURRENT_DATE
FROM trader_profiles tp
WHERE NOT EXISTS (
  SELECT 1 FROM trader_objectives WHERE trader_id = tp.id AND level = 'Int'
);

-- Objectifs pour Senior
INSERT INTO trader_objectives (trader_id, level, daily_pnl_target, min_winrate, max_drawdown, max_trades_per_day, valid_from)
SELECT id, 'Sr', 50, 60, 300, 50, CURRENT_DATE
FROM trader_profiles tp
WHERE NOT EXISTS (
  SELECT 1 FROM trader_objectives WHERE trader_id = tp.id AND level = 'Sr'
);

-- ========================================
-- 9. RLS POLICIES
-- ========================================

-- Activer RLS
ALTER TABLE trader_daily_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_reports ENABLE ROW LEVEL SECURITY;

-- Policies pour trader_daily_limits
CREATE POLICY "Admins can manage daily limits" ON trader_daily_limits
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'admin'))
  );

CREATE POLICY "Traders can view own limits" ON trader_daily_limits
  FOR SELECT USING (
    trader_id IN (SELECT id FROM trader_profiles WHERE user_id = auth.uid())
  );

-- Policies pour trader_alerts
CREATE POLICY "Admins can manage alerts" ON trader_alerts
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'admin'))
  );

CREATE POLICY "Traders can view own alerts" ON trader_alerts
  FOR SELECT USING (
    trader_id IN (SELECT id FROM trader_profiles WHERE user_id = auth.uid())
  );

-- Policies pour trader_objectives
CREATE POLICY "Admins can manage objectives" ON trader_objectives
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'admin'))
  );

CREATE POLICY "Traders can view own objectives" ON trader_objectives
  FOR SELECT USING (
    trader_id IN (SELECT id FROM trader_profiles WHERE user_id = auth.uid())
  );

-- Policies pour trader_shifts
CREATE POLICY "Admins can manage shifts" ON trader_shifts
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'admin'))
  );

CREATE POLICY "Traders can view shifts" ON trader_shifts
  FOR SELECT USING (true);

-- Policies pour trader_reports
CREATE POLICY "Admins can manage reports" ON trader_reports
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'admin'))
  );

-- ========================================
-- 10. FONCTIONS UTILITAIRES
-- ========================================

-- Fonction pour calculer le classement des traders
CREATE OR REPLACE FUNCTION get_trader_ranking(p_date DATE DEFAULT CURRENT_DATE)
RETURNS TABLE (
  trader_id UUID,
  trader_name TEXT,
  level VARCHAR(10),
  pnl_net DECIMAL,
  pnl_vs_objective DECIMAL,
  winrate DECIMAL,
  drawdown DECIMAL,
  rank INT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    tp.id,
    p.full_name,
    COALESCE(tp.level, 'Jr')::VARCHAR(10),
    COALESCE(tdp.net_pnl, 0),
    CASE 
      WHEN COALESCE(tp.level, 'Jr') = 'Jr' THEN COALESCE(tdp.net_pnl, 0) / 10 * 100
      WHEN COALESCE(tp.level, 'Jr') = 'Int' THEN COALESCE(tdp.net_pnl, 0) / 20 * 100
      ELSE COALESCE(tdp.net_pnl, 0) / 50 * 100
    END,
    COALESCE(tdp.win_rate, 0),
    COALESCE(tdl.current_daily_loss, 0),
    ROW_NUMBER() OVER (ORDER BY COALESCE(tdp.net_pnl, 0) DESC)::INT
  FROM trader_profiles tp
  JOIN profiles p ON tp.user_id = p.id
  LEFT JOIN trader_daily_performance tdp ON tp.id = tdp.trader_id AND tdp.date = p_date
  LEFT JOIN trader_daily_limits tdl ON tp.id = tdl.trader_id AND tdl.date = p_date
  WHERE tp.is_active = true
  ORDER BY COALESCE(tdp.net_pnl, 0) DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour créer une alerte automatique
CREATE OR REPLACE FUNCTION create_trader_alert()
RETURNS TRIGGER AS $$
DECLARE
  v_trader_level VARCHAR(10);
  v_max_drawdown DECIMAL;
BEGIN
  -- Récupérer le niveau du trader
  SELECT COALESCE(level, 'Jr') INTO v_trader_level FROM trader_profiles WHERE id = NEW.trader_id;
  
  -- Définir le drawdown max selon le niveau
  v_max_drawdown := CASE v_trader_level
    WHEN 'Jr' THEN 100
    WHEN 'Int' THEN 200
    ELSE 300
  END;

  -- Alerte si drawdown > 80% de la limite
  IF NEW.current_daily_loss > v_max_drawdown * 0.8 THEN
    INSERT INTO trader_alerts (trader_id, alert_type, severity, message)
    VALUES (
      NEW.trader_id,
      'risk',
      CASE WHEN NEW.current_daily_loss > v_max_drawdown * 0.9 THEN 'critical' ELSE 'warning' END,
      'Drawdown élevé: ' || NEW.current_daily_loss || '€ / ' || v_max_drawdown || '€'
    );
  END IF;

  -- Alerte si limite atteinte
  IF NEW.daily_limit_reached = true AND (OLD IS NULL OR OLD.daily_limit_reached = false) THEN
    INSERT INTO trader_alerts (trader_id, alert_type, severity, message)
    VALUES (
      NEW.trader_id,
      'risk',
      'critical',
      'Limite journalière atteinte - Trading suspendu'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger pour les alertes automatiques
DROP TRIGGER IF EXISTS on_daily_limits_update ON trader_daily_limits;
CREATE TRIGGER on_daily_limits_update
  AFTER INSERT OR UPDATE ON trader_daily_limits
  FOR EACH ROW
  EXECUTE FUNCTION create_trader_alert();

-- ========================================
-- 11. INDEX POUR LA PERFORMANCE
-- ========================================

CREATE INDEX IF NOT EXISTS idx_trader_daily_performance_date ON trader_daily_performance(date);
CREATE INDEX IF NOT EXISTS idx_trader_daily_performance_trader ON trader_daily_performance(trader_id);
CREATE INDEX IF NOT EXISTS idx_trader_daily_limits_date ON trader_daily_limits(date);
CREATE INDEX IF NOT EXISTS idx_trader_alerts_trader ON trader_alerts(trader_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trader_alerts_unread ON trader_alerts(is_read, is_resolved);

-- ========================================
-- 12. DONNÉES DE DÉMONSTRATION (optionnel)
-- ========================================

-- Décommentez pour insérer des données de test
/*
-- Insérer des performances de test pour aujourd'hui
INSERT INTO trader_daily_performance (trader_id, date, gross_pnl, net_pnl, total_trades, win_rate, winning_trades, losing_trades, hourly_pnl)
SELECT 
  tp.id,
  CURRENT_DATE,
  CASE tp.level 
    WHEN 'Jr' THEN 12.5
    WHEN 'Int' THEN 24.8
    ELSE 56.3
  END,
  CASE tp.level 
    WHEN 'Jr' THEN 11.2
    WHEN 'Int' THEN 22.1
    ELSE 51.2
  END,
  CASE tp.level 
    WHEN 'Jr' THEN 45
    WHEN 'Int' THEN 38
    ELSE 52
  END,
  CASE tp.level 
    WHEN 'Jr' THEN 52
    WHEN 'Int' THEN 58
    ELSE 63
  END,
  25, 20,
  '{0.5, 1.2, 2.8, 3.1, 2.4, 1.2}'
FROM trader_profiles tp
WHERE NOT EXISTS (
  SELECT 1 FROM trader_daily_performance WHERE trader_id = tp.id AND date = CURRENT_DATE
);
*/

-- ========================================
-- FIN DU SCRIPT
-- ========================================






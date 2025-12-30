'use client'

import { useState, useEffect } from 'react'
import { 
  TrendingUp, 
  TrendingDown,
  DollarSign, 
  Target, 
  Clock,
  BarChart3,
  Activity,
  AlertTriangle,
  CheckCircle,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Percent,
  Award,
  Zap
} from 'lucide-react'
import { createClient, Profile, TraderProfile, TraderDailyPerformance, TraderMonthlyPerformance, TraderTrade } from '@/lib/supabase'

interface TraderDashboardProps {
  profile: Profile
}

export default function TraderDashboard({ profile }: TraderDashboardProps) {
  const [traderProfile, setTraderProfile] = useState<TraderProfile | null>(null)
  const [dailyPerf, setDailyPerf] = useState<TraderDailyPerformance[]>([])
  const [monthlyPerf, setMonthlyPerf] = useState<TraderMonthlyPerformance[]>([])
  const [recentTrades, setRecentTrades] = useState<TraderTrade[]>([])
  const [loading, setLoading] = useState(true)
  const [todayStats, setTodayStats] = useState({
    pnl: 0,
    trades: 0,
    winRate: 0,
    dailyLossUsed: 0
  })

  useEffect(() => {
    loadTraderData()
  }, [profile.id])

  const loadTraderData = async () => {
    const supabase = createClient()
    
    try {
      // Charger le profil trader
      const { data: traderData } = await supabase
        .from('trader_profiles')
        .select('*')
        .eq('user_id', profile.id)
        .single()

      if (traderData) {
        setTraderProfile(traderData)

        // Charger les performances journalières (30 derniers jours)
        const { data: dailyData } = await supabase
          .from('trader_daily_performance')
          .select('*')
          .eq('trader_id', traderData.id)
          .order('date', { ascending: false })
          .limit(30)

        if (dailyData) setDailyPerf(dailyData)

        // Charger les performances mensuelles
        const { data: monthlyData } = await supabase
          .from('trader_monthly_performance')
          .select('*')
          .eq('trader_id', traderData.id)
          .order('year', { ascending: false })
          .order('month', { ascending: false })
          .limit(12)

        if (monthlyData) setMonthlyPerf(monthlyData)

        // Charger les trades récents
        const { data: tradesData } = await supabase
          .from('trader_trades')
          .select('*')
          .eq('trader_id', traderData.id)
          .order('entry_time', { ascending: false })
          .limit(10)

        if (tradesData) setRecentTrades(tradesData)

        // Stats du jour
        const today = new Date().toISOString().split('T')[0]
        const { data: todayData } = await supabase
          .from('trader_daily_performance')
          .select('*')
          .eq('trader_id', traderData.id)
          .eq('date', today)
          .single()

        if (todayData) {
          setTodayStats({
            pnl: todayData.daily_pnl,
            trades: todayData.total_trades,
            winRate: todayData.winning_trades / (todayData.total_trades || 1) * 100,
            dailyLossUsed: Math.abs(Math.min(0, todayData.daily_pnl)) / (traderData.max_daily_loss || 500) * 100
          })
        }
      }
    } catch (error) {
      console.error('Erreur chargement données trader:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-10 h-10 border-2 border-[#C5A052] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!traderProfile) {
    return (
      <div className="glass-card rounded-xl p-8 text-center">
        <AlertTriangle className="w-16 h-16 text-yellow-400/50 mx-auto mb-4" />
        <h2 className="text-xl text-white mb-2">Profil trader non configuré</h2>
        <p className="text-white/50">Votre compte trader n'est pas encore activé. Contactez l'administration.</p>
      </div>
    )
  }

  const currentMonthPerf = monthlyPerf[0]
  const totalPnL = monthlyPerf.reduce((acc, m) => acc + (m.monthly_pnl || 0), 0)
  const avgWinRate = monthlyPerf.length > 0 
    ? monthlyPerf.reduce((acc, m) => acc + (m.win_rate || 0), 0) / monthlyPerf.length 
    : 0

  return (
    <div className="space-y-6">
      {/* Header Trader */}
      <div className="glass-card rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#C5A052]/20 flex items-center justify-center">
              <span className="text-2xl font-bold text-[#C5A052]">
                {profile.full_name?.charAt(0) || 'T'}
              </span>
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-light text-white">{profile.full_name}</h1>
              <p className="text-[#C5A052] font-mono">{traderProfile.trader_code}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-white/50 text-sm">Capital Alloué</p>
              <p className="text-xl font-semibold text-white">
                {traderProfile.trading_capital?.toLocaleString('fr-FR')} €
              </p>
            </div>
            <span className={`px-4 py-2 rounded-full text-sm font-medium ${
              traderProfile.is_active 
                ? 'bg-green-500/20 text-green-400' 
                : 'bg-red-500/20 text-red-400'
            }`}>
              {traderProfile.is_active ? '● En trading' : '○ Inactif'}
            </span>
          </div>
        </div>
      </div>

      {/* Stats du jour + Jauge de risque */}
      <div className="grid md:grid-cols-5 gap-4">
        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              todayStats.pnl >= 0 ? 'bg-green-500/20' : 'bg-red-500/20'
            }`}>
              {todayStats.pnl >= 0 
                ? <TrendingUp className="w-5 h-5 text-green-400" />
                : <TrendingDown className="w-5 h-5 text-red-400" />
              }
            </div>
          </div>
          <p className={`text-2xl font-semibold ${
            todayStats.pnl >= 0 ? 'text-green-400' : 'text-red-400'
          }`}>
            {todayStats.pnl >= 0 ? '+' : ''}{todayStats.pnl.toLocaleString('fr-FR')} €
          </p>
          <p className="text-sm text-white/50">P&L Aujourd'hui</p>
        </div>

        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-blue-400" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-white">{todayStats.trades}</p>
          <p className="text-sm text-white/50">Trades aujourd'hui</p>
        </div>

        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
              <Target className="w-5 h-5 text-purple-400" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-white">{todayStats.winRate.toFixed(0)}%</p>
          <p className="text-sm text-white/50">Win Rate jour</p>
        </div>

        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-[#C5A052]/20 flex items-center justify-center">
              <Percent className="w-5 h-5 text-[#C5A052]" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-white">{traderProfile.profit_share_percentage}%</p>
          <p className="text-sm text-white/50">Votre profit share</p>
        </div>

        {/* Jauge de risque journalier */}
        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-white/50">Limite perte jour</p>
            <p className="text-sm text-white">{todayStats.dailyLossUsed.toFixed(0)}%</p>
          </div>
          <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all ${
                todayStats.dailyLossUsed > 80 ? 'bg-red-500' :
                todayStats.dailyLossUsed > 50 ? 'bg-yellow-500' : 'bg-green-500'
              }`}
              style={{ width: `${Math.min(100, todayStats.dailyLossUsed)}%` }}
            />
          </div>
          <p className="text-xs text-white/40 mt-2">
            Max: -{traderProfile.max_daily_loss?.toLocaleString('fr-FR')} €
          </p>
        </div>
      </div>

      {/* Performance mensuelle + Trades récents */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Performance du mois */}
        <div className="glass-card rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#C5A052]" />
            Performance du Mois
          </h3>
          
          {currentMonthPerf ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-white/5 rounded-lg">
                  <p className="text-white/50 text-sm mb-1">P&L</p>
                  <p className={`text-xl font-semibold ${
                    currentMonthPerf.monthly_pnl >= 0 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {currentMonthPerf.monthly_pnl >= 0 ? '+' : ''}
                    {currentMonthPerf.monthly_pnl?.toLocaleString('fr-FR')} €
                  </p>
                </div>
                <div className="p-4 bg-white/5 rounded-lg">
                  <p className="text-white/50 text-sm mb-1">Rendement</p>
                  <p className={`text-xl font-semibold ${
                    currentMonthPerf.monthly_return_percentage >= 0 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {currentMonthPerf.monthly_return_percentage >= 0 ? '+' : ''}
                    {currentMonthPerf.monthly_return_percentage?.toFixed(2)}%
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 bg-white/5 rounded-lg">
                  <p className="text-xl font-semibold text-white">{currentMonthPerf.total_trades}</p>
                  <p className="text-xs text-white/50">Trades</p>
                </div>
                <div className="text-center p-3 bg-white/5 rounded-lg">
                  <p className="text-xl font-semibold text-green-400">{currentMonthPerf.winning_trades}</p>
                  <p className="text-xs text-white/50">Gagnants</p>
                </div>
                <div className="text-center p-3 bg-white/5 rounded-lg">
                  <p className="text-xl font-semibold text-red-400">{currentMonthPerf.losing_trades}</p>
                  <p className="text-xs text-white/50">Perdants</p>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                <div>
                  <p className="text-white/50 text-sm">Win Rate</p>
                  <p className="text-white font-medium">{currentMonthPerf.win_rate?.toFixed(1)}%</p>
                </div>
                {currentMonthPerf.profit_factor && (
                  <div>
                    <p className="text-white/50 text-sm">Profit Factor</p>
                    <p className="text-white font-medium">{currentMonthPerf.profit_factor?.toFixed(2)}</p>
                  </div>
                )}
                <div>
                  <p className="text-white/50 text-sm">Max Drawdown</p>
                  <p className="text-red-400 font-medium">
                    -{currentMonthPerf.max_drawdown?.toLocaleString('fr-FR')} €
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <BarChart3 className="w-12 h-12 text-white/20 mx-auto mb-3" />
              <p className="text-white/40">Pas encore de données ce mois</p>
            </div>
          )}
        </div>

        {/* Trades récents */}
        <div className="glass-card rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#C5A052]" />
            Derniers Trades
          </h3>
          
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {recentTrades.length > 0 ? (
              recentTrades.map(trade => (
                <div 
                  key={trade.id}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      trade.side === 'LONG' ? 'bg-green-500/20' : 'bg-red-500/20'
                    }`}>
                      {trade.side === 'LONG' 
                        ? <ArrowUpRight className="w-4 h-4 text-green-400" />
                        : <ArrowDownRight className="w-4 h-4 text-red-400" />
                      }
                    </div>
                    <div>
                      <p className="text-white font-medium">{trade.symbol}</p>
                      <p className="text-xs text-white/40">
                        {new Date(trade.entry_time).toLocaleString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    {trade.pnl !== null ? (
                      <p className={`font-semibold ${
                        trade.pnl >= 0 ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {trade.pnl >= 0 ? '+' : ''}{trade.pnl?.toFixed(2)} €
                      </p>
                    ) : (
                      <span className="text-xs px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded-full">
                        Ouvert
                      </span>
                    )}
                    <p className="text-xs text-white/40">{trade.quantity} contrats</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <Activity className="w-12 h-12 text-white/20 mx-auto mb-3" />
                <p className="text-white/40">Aucun trade récent</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Historique mensuel */}
      <div className="glass-card rounded-xl overflow-hidden">
        <div className="p-4 border-b border-white/10">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-[#C5A052]" />
            Historique des Performances
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-medium text-white/50">Mois</th>
                <th className="text-right px-6 py-3 text-sm font-medium text-white/50">P&L</th>
                <th className="text-right px-6 py-3 text-sm font-medium text-white/50">Rendement</th>
                <th className="text-right px-6 py-3 text-sm font-medium text-white/50 hidden md:table-cell">Trades</th>
                <th className="text-right px-6 py-3 text-sm font-medium text-white/50 hidden md:table-cell">Win Rate</th>
                <th className="text-right px-6 py-3 text-sm font-medium text-white/50 hidden lg:table-cell">Profit Factor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {monthlyPerf.map(perf => (
                <tr key={perf.id} className="hover:bg-white/5">
                  <td className="px-6 py-3 text-white">
                    {new Date(perf.year, perf.month - 1).toLocaleDateString('fr-FR', { 
                      month: 'long', year: 'numeric' 
                    })}
                  </td>
                  <td className={`px-6 py-3 text-right font-medium ${
                    perf.monthly_pnl >= 0 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {perf.monthly_pnl >= 0 ? '+' : ''}{perf.monthly_pnl?.toLocaleString('fr-FR')} €
                  </td>
                  <td className={`px-6 py-3 text-right ${
                    perf.monthly_return_percentage >= 0 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {perf.monthly_return_percentage >= 0 ? '+' : ''}{perf.monthly_return_percentage?.toFixed(2)}%
                  </td>
                  <td className="px-6 py-3 text-right text-white/70 hidden md:table-cell">{perf.total_trades}</td>
                  <td className="px-6 py-3 text-right text-white/70 hidden md:table-cell">{perf.win_rate?.toFixed(0)}%</td>
                  <td className="px-6 py-3 text-right text-white/70 hidden lg:table-cell">
                    {perf.profit_factor?.toFixed(2) || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-white/5 border-t border-white/10">
              <tr>
                <td className="px-6 py-3 text-white font-semibold">Total</td>
                <td className={`px-6 py-3 text-right font-semibold ${
                  totalPnL >= 0 ? 'text-green-400' : 'text-red-400'
                }`}>
                  {totalPnL >= 0 ? '+' : ''}{totalPnL.toLocaleString('fr-FR')} €
                </td>
                <td className="px-6 py-3 text-right text-white/50">-</td>
                <td className="px-6 py-3 text-right text-white/50 hidden md:table-cell">
                  {monthlyPerf.reduce((acc, m) => acc + (m.total_trades || 0), 0)}
                </td>
                <td className="px-6 py-3 text-right text-white/50 hidden md:table-cell">
                  {avgWinRate.toFixed(0)}%
                </td>
                <td className="px-6 py-3 text-right text-white/50 hidden lg:table-cell">-</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}






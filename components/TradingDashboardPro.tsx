'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { 
  Users, 
  Zap, 
  Clock, 
  Wifi,
  Upload,
  Settings,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Activity,
  BarChart3,
  PieChart,
  RefreshCw,
  Download,
  FileText,
  Calendar,
  ChevronLeft,
  Eye,
  Bell
} from 'lucide-react'

// Types
interface TraderData {
  id: string
  name: string
  level: 'Jr' | 'Int' | 'Sr'
  traderCode?: string
  tradingCapital?: number
  profitSharePercentage?: number
  pnlBrut: number
  pnlNet: number
  pnlObjectif: number
  trades: number
  winrate: number
  winrateObjectif: number
  drawdown: number
  drawdownLimit: number
  maxDailyLoss?: number
  maxTotalDrawdown?: number
  isActive?: boolean
  startedAt?: string
  hourlyPnl: number[] // 6 tranches horaires
  monthlyPnl?: number
  monthlyReturn?: number
  monthlyTrades?: number
  monthlyWinRate?: number
}

interface DashboardStats {
  pnlTotal: number
  winrateGlobal: number
  drawdownTotal: number
  totalTrades: number
  totalCapital?: number
  activeTraders?: number
}

interface Alert {
  id: string
  traderId: string
  traderName: string
  type: 'performance' | 'risk' | 'discipline'
  severity: 'info' | 'warning' | 'critical'
  message: string
  createdAt: string
}

// Données de démonstration (utilisées si pas de données réelles)
const DEMO_TRADERS: TraderData[] = [
  {
    id: '1',
    name: 'Alex M.',
    level: 'Jr',
    traderCode: 'HAROL-JR-001',
    pnlBrut: 12.5,
    pnlNet: 11.2,
    pnlObjectif: 10,
    trades: 45,
    winrate: 52,
    winrateObjectif: 50,
    drawdown: 85,
    drawdownLimit: 100,
    hourlyPnl: [0.5, 1.2, 2.8, 3.1, 2.4, 1.2]
  },
  {
    id: '2',
    name: 'Sarah L.',
    level: 'Int',
    traderCode: 'HAROL-INT-002',
    pnlBrut: 24.8,
    pnlNet: 22.1,
    pnlObjectif: 20,
    trades: 38,
    winrate: 58,
    winrateObjectif: 55,
    drawdown: 165,
    drawdownLimit: 200,
    hourlyPnl: [1.1, 2.3, 4.2, 5.8, 6.5, 2.2]
  },
  {
    id: '3',
    name: 'Thomas R.',
    level: 'Sr',
    traderCode: 'HAROL-SR-003',
    pnlBrut: 56.3,
    pnlNet: 51.2,
    pnlObjectif: 50,
    trades: 52,
    winrate: 63,
    winrateObjectif: 60,
    drawdown: 245,
    drawdownLimit: 300,
    hourlyPnl: [2.1, 4.5, 9.8, 12.1, 14.2, 8.5]
  },
  {
    id: '4',
    name: 'Marie K.',
    level: 'Sr',
    traderCode: 'HAROL-SR-004',
    pnlBrut: 48.9,
    pnlNet: 44.5,
    pnlObjectif: 50,
    trades: 47,
    winrate: 61,
    winrateObjectif: 60,
    drawdown: 280,
    drawdownLimit: 300,
    hourlyPnl: [1.8, 3.9, 8.5, 10.8, 12.5, 7.0]
  }
]

const HOUR_LABELS = ['0-4h', '4-8h', '8-12h', '12-16h', '16-20h', '20-24h']

export default function TradingDashboardPro() {
  const [traders, setTraders] = useState<TraderData[]>(DEMO_TRADERS)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analytics' | 'traders' | 'rapports'>('dashboard')
  const [isLoading, setIsLoading] = useState(false)
  const [lastUpdate, setLastUpdate] = useState(new Date())
  const [selectedTrader, setSelectedTrader] = useState<TraderData | null>(null)
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [apiConnected, setApiConnected] = useState(false)

  // Charger les données depuis l'API
  const loadDashboardData = useCallback(async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/trading/dashboard')
      const data = await response.json()
      
      if (data.success) {
        if (data.traders?.length > 0) {
          // On a des vrais traders
          setTraders(data.traders)
          setApiConnected(true)
        } else {
          // Pas de traders dans la base
          setTraders([])
          setApiConnected(true) // API connectée mais pas de traders
        }
      } else {
        // Erreur API - fallback démo
        setTraders(DEMO_TRADERS)
        setApiConnected(false)
      }
      setLastUpdate(new Date())
    } catch (error) {
      console.error('Erreur chargement dashboard:', error)
      setTraders(DEMO_TRADERS)
      setApiConnected(false)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Charger les données au montage
  useEffect(() => {
    loadDashboardData()
  }, [loadDashboardData])

  // Calcul des stats globales
  const stats: DashboardStats = useMemo(() => ({
    pnlTotal: traders.reduce((acc, t) => acc + t.pnlNet, 0),
    winrateGlobal: traders.length > 0 ? traders.reduce((acc, t) => acc + t.winrate, 0) / traders.length : 0,
    drawdownTotal: traders.length > 0 ? Math.max(...traders.map(t => t.drawdown)) : 0,
    totalTrades: traders.reduce((acc, t) => acc + t.trades, 0),
    totalCapital: traders.reduce((acc, t) => acc + (t.tradingCapital || 0), 0),
    activeTraders: traders.filter(t => t.isActive !== false).length
  }), [traders])

  // Classification des traders
  const classifiedTraders = useMemo(() => {
    const bons: TraderData[] = []
    const aSurveiller: TraderData[] = []
    const alertes: { trader: TraderData; reasons: string[] }[] = []

    traders.forEach(trader => {
      const reasons: string[] = []
      
      // Vérifier le drawdown
      if (trader.drawdown > trader.drawdownLimit * 0.9) {
        reasons.push('Drawdown élevé')
      }
      
      // Vérifier le P&L vs objectif
      if (trader.pnlNet < trader.pnlObjectif * 0.7) {
        reasons.push('P&L insuffisant')
      }
      
      // Vérifier le winrate
      if (trader.winrate < trader.winrateObjectif * 0.9) {
        reasons.push('Winrate faible')
      }

      if (reasons.length >= 2) {
        alertes.push({ trader, reasons })
      } else if (reasons.length === 1) {
        aSurveiller.push(trader)
      } else {
        bons.push(trader)
      }
    })

    return { bons, aSurveiller, alertes }
  }, [traders])

  // Données pour le graphique P&L cumulé
  const pnlCumuleData = useMemo(() => {
    const hours = Array.from({ length: 21 }, (_, i) => i)
    return hours.map(h => {
      // Simulation d'une courbe de P&L cumulé croissante
      const progress = h / 20
      return stats.pnlTotal * progress * (1 + Math.sin(h * 0.5) * 0.1)
    })
  }, [stats.pnlTotal])

  // Données pour le volume horaire
  const volumeHoraire = useMemo(() => {
    return HOUR_LABELS.map((_, i) => 
      traders.reduce((acc, t) => acc + Math.abs(t.hourlyPnl[i] || 0) * 3, 0)
    )
  }, [traders])

  // Répartition du P&L par trader
  const repartition = useMemo(() => {
    const total = traders.reduce((acc, t) => acc + Math.max(0, t.pnlNet), 0)
    return traders.map(t => ({
      name: t.name,
      percentage: total > 0 ? (Math.max(0, t.pnlNet) / total) * 100 : 25
    }))
  }, [traders])

  const refreshData = () => {
    loadDashboardData()
  }

  // Générer des alertes basées sur les données
  useEffect(() => {
    const newAlerts: Alert[] = []
    
    traders.forEach(trader => {
      // Alerte drawdown élevé
      if (trader.drawdown > trader.drawdownLimit * 0.8) {
        newAlerts.push({
          id: `alert-dd-${trader.id}`,
          traderId: trader.id,
          traderName: trader.name,
          type: 'risk',
          severity: trader.drawdown > trader.drawdownLimit * 0.9 ? 'critical' : 'warning',
          message: `Drawdown élevé: ${trader.drawdown.toFixed(0)}€ / ${trader.drawdownLimit}€`,
          createdAt: new Date().toISOString()
        })
      }
      
      // Alerte P&L insuffisant
      if (trader.pnlNet < trader.pnlObjectif * 0.5) {
        newAlerts.push({
          id: `alert-pnl-${trader.id}`,
          traderId: trader.id,
          traderName: trader.name,
          type: 'performance',
          severity: trader.pnlNet < 0 ? 'critical' : 'warning',
          message: `P&L insuffisant: ${trader.pnlNet.toFixed(1)}€ / ${trader.pnlObjectif}€`,
          createdAt: new Date().toISOString()
        })
      }
      
      // Alerte winrate faible
      if (trader.winrate < trader.winrateObjectif * 0.9 && trader.trades > 10) {
        newAlerts.push({
          id: `alert-wr-${trader.id}`,
          traderId: trader.id,
          traderName: trader.name,
          type: 'discipline',
          severity: 'info',
          message: `Winrate faible: ${trader.winrate.toFixed(0)}% / ≥${trader.winrateObjectif}%`,
          createdAt: new Date().toISOString()
        })
      }
    })
    
    setAlerts(newAlerts)
  }, [traders])

  // Fonction pour obtenir la couleur du statut
  const getStatusColor = (trader: TraderData) => {
    const pnlRatio = trader.pnlNet / trader.pnlObjectif
    const ddRatio = trader.drawdown / trader.drawdownLimit
    
    if (pnlRatio >= 0.9 && ddRatio < 0.8) return 'bg-green-500'
    if (pnlRatio >= 0.7 || ddRatio > 0.9) return 'bg-orange-500'
    return 'bg-red-500'
  }

  // Fonction pour la couleur de la heatmap
  const getHeatmapColor = (value: number, max: number) => {
    const ratio = value / max
    if (ratio >= 0.8) return 'bg-green-500 text-white'
    if (ratio >= 0.6) return 'bg-green-400 text-white'
    if (ratio >= 0.4) return 'bg-yellow-400 text-black'
    if (ratio >= 0.2) return 'bg-orange-400 text-black'
    return 'bg-orange-300 text-black'
  }

  const getLevelBadge = (level: 'Jr' | 'Int' | 'Sr') => {
    switch (level) {
      case 'Jr': return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      case 'Int': return 'bg-purple-500/20 text-purple-400 border-purple-500/30'
      case 'Sr': return 'bg-[#C5A052]/20 text-[#C5A052] border-[#C5A052]/30'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-semibold text-white flex items-center gap-3">
              Trading Dashboard Pro
              <span className="text-xs text-white/40 font-normal">v2.1.3</span>
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-white/5 rounded-lg text-xs text-white/60">
              <Users className="w-3.5 h-3.5" />
              {traders.length}
            </span>
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-[#C5A052]/10 rounded-lg text-xs text-[#C5A052]">
              <Zap className="w-3.5 h-3.5" />
              Scalping
            </span>
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-white/5 rounded-lg text-xs text-white/60">
              <Clock className="w-3.5 h-3.5" />
              24/5
            </span>
            <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs ${
              apiConnected ? 'bg-green-500/10 text-green-400' : 'bg-orange-500/10 text-orange-400'
            }`}>
              <Wifi className="w-3.5 h-3.5" />
              {apiConnected ? 'API' : 'Demo'}
            </span>
            {alerts.filter(a => a.severity === 'critical').length > 0 && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 bg-red-500/10 rounded-lg text-xs text-red-400 animate-pulse">
                <Bell className="w-3.5 h-3.5" />
                {alerts.filter(a => a.severity === 'critical').length}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-3 py-2 text-white/60 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-sm">
            <Upload className="w-4 h-4" />
            Import
          </button>
          <button className="flex items-center gap-2 px-3 py-2 text-white/60 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-sm">
            <BarChart3 className="w-4 h-4" />
            API
          </button>
          <button className="flex items-center gap-2 px-3 py-2 text-white/60 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-sm">
            <Settings className="w-4 h-4" />
            Config
          </button>
          <button 
            onClick={refreshData}
            className="flex items-center gap-2 px-3 py-2 bg-[#C5A052] text-black rounded-lg transition-colors text-sm font-medium hover:bg-[#C5A052]/90"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-white/10">
        <nav className="flex gap-1">
          {(['dashboard', 'analytics', 'traders', 'rapports'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px capitalize ${
                activeTab === tab
                  ? 'text-[#C5A052] border-[#C5A052]'
                  : 'text-white/50 border-transparent hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'dashboard' && (
        <>
          {/* Info banner si données réelles mais pas de performance */}
          {apiConnected && traders.length > 0 && stats.totalTrades === 0 && (
            <div className="mb-4 p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl flex items-start gap-3">
              <Activity className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-blue-400 font-medium">Traders connectés - En attente de données</p>
                <p className="text-sm text-blue-400/70 mt-1">
                  {traders.length} trader(s) validé(s). Les performances s'afficheront dès que les données de trading seront importées.
                </p>
              </div>
            </div>
          )}

          {/* Info si pas de traders */}
          {apiConnected && traders.length === 0 && (
            <div className="mb-4 p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl flex items-start gap-3">
              <Users className="w-5 h-5 text-orange-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-orange-400 font-medium">Aucun trader actif</p>
                <p className="text-sm text-orange-400/70 mt-1">
                  Créez des comptes traders depuis l'onglet Utilisateurs ou Candidatures pour commencer le suivi.
                </p>
              </div>
            </div>
          )}

          {/* Info mode démo */}
          {!apiConnected && (
            <div className="mb-4 p-4 bg-purple-500/10 border border-purple-500/30 rounded-xl flex items-start gap-3">
              <Zap className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-purple-400 font-medium">Mode démonstration</p>
                <p className="text-sm text-purple-400/70 mt-1">
                  Affichage de données fictives. Les vrais traders apparaîtront une fois créés et validés.
                </p>
              </div>
            </div>
          )}

          {/* KPIs Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* P&L Total */}
            <div className="glass-card rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-white/50 text-sm">P&L Total</span>
                <TrendingUp className="w-4 h-4 text-white/30" />
              </div>
              <p className={`text-2xl md:text-3xl font-semibold ${stats.pnlTotal >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {stats.pnlTotal >= 0 ? '+' : ''}{stats.pnlTotal.toFixed(1)}€
              </p>
            </div>

            {/* Winrate */}
            <div className="glass-card rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-white/50 text-sm">Winrate</span>
                <Activity className="w-4 h-4 text-white/30" />
              </div>
              <p className="text-2xl md:text-3xl font-semibold text-white">
                {stats.winrateGlobal.toFixed(1)}%
              </p>
            </div>

            {/* Drawdown */}
            <div className="glass-card rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-white/50 text-sm">Drawdown</span>
                <TrendingDown className="w-4 h-4 text-white/30" />
              </div>
              <p className="text-2xl md:text-3xl font-semibold text-red-400">
                {stats.drawdownTotal}€
              </p>
            </div>

            {/* Trades */}
            <div className="glass-card rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-white/50 text-sm">Trades</span>
                <BarChart3 className="w-4 h-4 text-white/30" />
              </div>
              <p className="text-2xl md:text-3xl font-semibold text-white">
                {stats.totalTrades}
              </p>
            </div>
          </div>

          {/* Traders Classification Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Bons Traders */}
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-green-500/10 border-b border-green-500/20 flex items-center justify-between">
                <span className="text-green-400 font-medium flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-400" />
                  Bons Traders
                </span>
                <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
                  {classifiedTraders.bons.length}
                </span>
              </div>
              <div className="p-4 space-y-3 max-h-[200px] overflow-y-auto">
                {classifiedTraders.bons.map(trader => (
                  <div key={trader.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-white font-medium">{trader.name}</p>
                      <p className="text-xs text-white/40">
                        Objectif: {Math.round(trader.pnlNet / trader.pnlObjectif * 100)}%
                        <span className="ml-2">WR: {trader.winrate}%</span>
                      </p>
                    </div>
                    <span className="text-green-400 font-semibold">{trader.pnlNet.toFixed(1)}€</span>
                  </div>
                ))}
                {classifiedTraders.bons.length === 0 && (
                  <p className="text-white/40 text-sm text-center py-4">Aucun trader dans cette catégorie</p>
                )}
              </div>
            </div>

            {/* À Surveiller */}
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-orange-500/10 border-b border-orange-500/20 flex items-center justify-between">
                <span className="text-orange-400 font-medium flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-orange-400" />
                  À Surveiller
                </span>
                <span className="text-xs bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded-full">
                  {classifiedTraders.aSurveiller.length}
                </span>
              </div>
              <div className="p-4 space-y-3 max-h-[200px] overflow-y-auto">
                {classifiedTraders.aSurveiller.map(trader => (
                  <div key={trader.id} className="p-2 bg-white/5 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-white font-medium">{trader.name}</p>
                      <span className="text-orange-400 font-semibold">{trader.pnlNet.toFixed(1)}€</span>
                    </div>
                    <p className="text-xs text-white/40">
                      Objectif: {Math.round(trader.pnlNet / trader.pnlObjectif * 100)}%
                      <span className="ml-2">WR: {trader.winrate}%</span>
                    </p>
                    <div className="mt-1 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-orange-400" />
                      <span className="text-xs text-orange-400">Drawdown élevé</span>
                    </div>
                  </div>
                ))}
                {classifiedTraders.aSurveiller.length === 0 && (
                  <p className="text-white/40 text-sm text-center py-4">Aucun trader à surveiller</p>
                )}
              </div>
            </div>

            {/* Alertes */}
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-red-500/10 border-b border-red-500/20 flex items-center justify-between">
                <span className="text-red-400 font-medium flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-400" />
                  Alerte
                </span>
                <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">
                  {classifiedTraders.alertes.length}
                </span>
              </div>
              <div className="p-4 space-y-3 max-h-[200px] overflow-y-auto">
                {classifiedTraders.alertes.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle className="w-8 h-8 text-white/20 mx-auto mb-2" />
                    <p className="text-white/40 text-sm">Aucune alerte</p>
                  </div>
                ) : (
                  classifiedTraders.alertes.map(({ trader, reasons }) => (
                    <div key={trader.id} className="p-2 bg-red-500/10 rounded-lg border border-red-500/20">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-white font-medium">{trader.name}</p>
                        <span className="text-red-400 font-semibold">{trader.pnlNet.toFixed(1)}€</span>
                      </div>
                      <div className="space-y-1">
                        {reasons.map((reason, i) => (
                          <div key={i} className="flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-red-400" />
                            <span className="text-xs text-red-400">{reason}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            {/* P&L Cumulé */}
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-white font-medium mb-4">P&L Cumulé</h3>
              <div className="h-32 flex items-end justify-between gap-0.5">
                {pnlCumuleData.map((value, i) => (
                  <div
                    key={i}
                    className="flex-1 bg-gradient-to-t from-green-500/50 to-green-400 rounded-t"
                    style={{ height: `${Math.max(5, (value / stats.pnlTotal) * 100)}%` }}
                  />
                ))}
              </div>
              <div className="flex justify-between mt-2 text-xs text-white/40">
                <span>00h</span>
                <span>08h</span>
                <span>16h</span>
                <span>20h</span>
              </div>
            </div>

            {/* Volume Horaire */}
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-white font-medium mb-4">Volume Horaire</h3>
              <div className="h-32 flex items-end justify-between gap-2">
                {volumeHoraire.map((value, i) => {
                  const maxVolume = Math.max(...volumeHoraire)
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-full bg-blue-500 rounded-t"
                        style={{ height: `${(value / maxVolume) * 100}%` }}
                      />
                    </div>
                  )
                })}
              </div>
              <div className="flex justify-between mt-2 text-[10px] text-white/40">
                {HOUR_LABELS.map(label => (
                  <span key={label}>{label}</span>
                ))}
              </div>
            </div>

            {/* Répartition */}
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-white font-medium mb-4">Répartition</h3>
              <div className="flex items-center justify-center">
                <div className="relative w-28 h-28">
                  {/* Simple pie visualization */}
                  <svg viewBox="0 0 100 100" className="transform -rotate-90">
                    {repartition.reduce((acc, item, i) => {
                      const colors = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444']
                      const startAngle = acc.angle
                      const angle = (item.percentage / 100) * 360
                      const endAngle = startAngle + angle
                      
                      const startRad = (startAngle * Math.PI) / 180
                      const endRad = (endAngle * Math.PI) / 180
                      
                      const x1 = 50 + 40 * Math.cos(startRad)
                      const y1 = 50 + 40 * Math.sin(startRad)
                      const x2 = 50 + 40 * Math.cos(endRad)
                      const y2 = 50 + 40 * Math.sin(endRad)
                      
                      const largeArc = angle > 180 ? 1 : 0
                      
                      acc.paths.push(
                        <path
                          key={i}
                          d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArc} 1 ${x2} ${y2} Z`}
                          fill={colors[i % colors.length]}
                        />
                      )
                      acc.angle = endAngle
                      return acc
                    }, { paths: [] as JSX.Element[], angle: 0 }).paths}
                  </svg>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-2 mt-3">
                {repartition.map((item, i) => {
                  const colors = ['bg-green-500', 'bg-blue-500', 'bg-yellow-500', 'bg-red-500']
                  return (
                    <div key={item.name} className="flex items-center gap-1 text-xs">
                      <span className={`w-2 h-2 rounded-full ${colors[i % colors.length]}`} />
                      <span className="text-white/60">{item.name} {item.percentage.toFixed(0)}%</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Heatmap */}
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-white font-medium mb-4">Heatmap Performance (P&L/h)</h3>
              <div className="space-y-1">
                {traders.map(trader => {
                  const maxPnl = Math.max(...trader.hourlyPnl)
                  return (
                    <div key={trader.id} className="flex items-center gap-1">
                      <span className="w-14 text-xs text-white/60 truncate">{trader.name.split(' ')[0]}</span>
                      <div className="flex-1 flex gap-0.5">
                        {trader.hourlyPnl.map((value, i) => (
                          <div
                            key={i}
                            className={`flex-1 h-6 rounded text-[9px] flex items-center justify-center font-medium ${getHeatmapColor(value, maxPnl)}`}
                          >
                            {value.toFixed(1)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="flex justify-end gap-0.5 mt-2">
                {HOUR_LABELS.map(label => (
                  <span key={label} className="flex-1 text-[8px] text-white/30 text-center">{label}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Performance vs Objectifs SMART Table */}
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10">
              <h3 className="text-white font-medium">Performance vs Objectifs SMART</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-white/5">
                  <tr>
                    <th className="text-left px-5 py-3 text-sm font-medium text-white/50">Trader</th>
                    <th className="text-left px-5 py-3 text-sm font-medium text-white/50">Niv</th>
                    <th className="text-right px-5 py-3 text-sm font-medium text-white/50">P&L Brut</th>
                    <th className="text-right px-5 py-3 text-sm font-medium text-white/50">P&L Net</th>
                    <th className="text-right px-5 py-3 text-sm font-medium text-white/50">Trades</th>
                    <th className="text-right px-5 py-3 text-sm font-medium text-white/50">Winrate</th>
                    <th className="text-right px-5 py-3 text-sm font-medium text-white/50">Drawdown</th>
                    <th className="text-center px-5 py-3 text-sm font-medium text-white/50">St.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {traders.map(trader => (
                    <tr key={trader.id} className="hover:bg-white/5">
                      <td className="px-5 py-4 text-white font-medium">{trader.name}</td>
                      <td className="px-5 py-4">
                        <span className={`text-xs px-2 py-1 rounded border ${getLevelBadge(trader.level)}`}>
                          {trader.level}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right text-white/70">{trader.pnlBrut.toFixed(1)}€</td>
                      <td className="px-5 py-4 text-right">
                        <span className={trader.pnlNet >= trader.pnlObjectif ? 'text-green-400' : 'text-orange-400'}>
                          {trader.pnlNet.toFixed(1)}€
                        </span>
                        <span className="text-white/30">/{trader.pnlObjectif}</span>
                      </td>
                      <td className="px-5 py-4 text-right text-white/70">{trader.trades}</td>
                      <td className="px-5 py-4 text-right">
                        <span className={trader.winrate >= trader.winrateObjectif ? 'text-green-400' : 'text-white/70'}>
                          {trader.winrate}%
                        </span>
                        <span className="text-white/30">/≥{trader.winrateObjectif}%</span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className={trader.drawdown <= trader.drawdownLimit * 0.8 ? 'text-green-400' : 'text-orange-400'}>
                          {trader.drawdown}
                        </span>
                        <span className="text-white/30">/{trader.drawdownLimit}</span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className={`w-3 h-3 rounded-full inline-block ${getStatusColor(trader)}`} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Last Update */}
          <div className="text-center text-xs text-white/30">
            Dernière mise à jour : {lastUpdate.toLocaleString('fr-FR')}
          </div>
        </>
      )}

      {/* Onglet Traders - Liste détaillée */}
      {activeTab === 'traders' && (
        <div className="space-y-6">
          {selectedTrader ? (
            /* Vue détaillée d'un trader */
            <div className="space-y-6">
              <button
                onClick={() => setSelectedTrader(null)}
                className="flex items-center gap-2 text-white/60 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                Retour à la liste
              </button>

              <div className="grid md:grid-cols-3 gap-6">
                {/* Profil */}
                <div className="glass-card rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#C5A052]" />
                    Profil Trader
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-white/50 text-sm">Nom</p>
                      <p className="text-white font-medium">{selectedTrader.name}</p>
                    </div>
                    {selectedTrader.traderCode && (
                      <div>
                        <p className="text-white/50 text-sm">Code</p>
                        <p className="text-[#C5A052] font-mono">{selectedTrader.traderCode}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-white/50 text-sm">Niveau</p>
                      <span className={`text-sm px-3 py-1 rounded-full ${getLevelBadge(selectedTrader.level)}`}>
                        {selectedTrader.level === 'Jr' ? 'Junior' : selectedTrader.level === 'Int' ? 'Intermédiaire' : 'Senior'}
                      </span>
                    </div>
                    {selectedTrader.tradingCapital && (
                      <div>
                        <p className="text-white/50 text-sm">Capital alloué</p>
                        <p className="text-white text-lg font-semibold">
                          {selectedTrader.tradingCapital.toLocaleString('fr-FR')} €
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Objectifs SMART */}
                <div className="glass-card rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-[#C5A052]" />
                    Objectifs SMART
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-white/50">P&L Net</span>
                        <span className={selectedTrader.pnlNet >= selectedTrader.pnlObjectif ? 'text-green-400' : 'text-orange-400'}>
                          {selectedTrader.pnlNet.toFixed(1)}€ / {selectedTrader.pnlObjectif}€
                        </span>
                      </div>
                      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all ${selectedTrader.pnlNet >= selectedTrader.pnlObjectif ? 'bg-green-500' : 'bg-orange-500'}`}
                          style={{ width: `${Math.min(100, (selectedTrader.pnlNet / selectedTrader.pnlObjectif) * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-white/50">Winrate</span>
                        <span className={selectedTrader.winrate >= selectedTrader.winrateObjectif ? 'text-green-400' : 'text-white'}>
                          {selectedTrader.winrate.toFixed(0)}% / ≥{selectedTrader.winrateObjectif}%
                        </span>
                      </div>
                      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all ${selectedTrader.winrate >= selectedTrader.winrateObjectif ? 'bg-green-500' : 'bg-white/30'}`}
                          style={{ width: `${Math.min(100, (selectedTrader.winrate / selectedTrader.winrateObjectif) * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-white/50">Drawdown</span>
                        <span className={selectedTrader.drawdown <= selectedTrader.drawdownLimit * 0.8 ? 'text-green-400' : 'text-red-400'}>
                          {selectedTrader.drawdown.toFixed(0)}€ / {selectedTrader.drawdownLimit}€
                        </span>
                      </div>
                      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all ${selectedTrader.drawdown <= selectedTrader.drawdownLimit * 0.8 ? 'bg-green-500' : 'bg-red-500'}`}
                          style={{ width: `${Math.min(100, (selectedTrader.drawdown / selectedTrader.drawdownLimit) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Performance du jour */}
                <div className="glass-card rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-[#C5A052]" />
                    Performance du Jour
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">P&L Brut</span>
                      <span className="text-white font-semibold">{selectedTrader.pnlBrut.toFixed(1)}€</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">P&L Net</span>
                      <span className={`font-semibold ${selectedTrader.pnlNet >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {selectedTrader.pnlNet >= 0 ? '+' : ''}{selectedTrader.pnlNet.toFixed(1)}€
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">Trades</span>
                      <span className="text-white">{selectedTrader.trades}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">Winrate</span>
                      <span className="text-white">{selectedTrader.winrate.toFixed(0)}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Heatmap individuelle */}
              <div className="glass-card rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Performance par Tranche Horaire</h3>
                <div className="flex items-center gap-2">
                  {selectedTrader.hourlyPnl.map((value, i) => {
                    const maxPnl = Math.max(...selectedTrader.hourlyPnl)
                    return (
                      <div key={i} className="flex-1 text-center">
                        <div 
                          className={`h-20 rounded-lg flex items-center justify-center font-semibold ${getHeatmapColor(value, maxPnl)}`}
                        >
                          {value.toFixed(1)}€
                        </div>
                        <span className="text-xs text-white/40 mt-2 block">{HOUR_LABELS[i]}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* Liste des traders */
            <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {traders.map(trader => (
                <div
                  key={trader.id}
                  onClick={() => setSelectedTrader(trader)}
                  className="glass-card rounded-xl p-5 cursor-pointer hover:bg-white/10 transition-colors group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-[#C5A052]/20 flex items-center justify-center">
                        <span className="text-[#C5A052] font-semibold text-lg">
                          {trader.name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="text-white font-medium">{trader.name}</p>
                        <span className={`text-xs px-2 py-0.5 rounded ${getLevelBadge(trader.level)}`}>
                          {trader.level}
                        </span>
                      </div>
                    </div>
                    <span className={`w-3 h-3 rounded-full ${getStatusColor(trader)}`} />
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div>
                      <p className="text-white/40 text-xs">P&L Net</p>
                      <p className={`font-semibold ${trader.pnlNet >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {trader.pnlNet >= 0 ? '+' : ''}{trader.pnlNet.toFixed(1)}€
                      </p>
                    </div>
                    <div>
                      <p className="text-white/40 text-xs">Objectif</p>
                      <p className="text-white/70">{Math.round(trader.pnlNet / trader.pnlObjectif * 100)}%</p>
                    </div>
                    <div>
                      <p className="text-white/40 text-xs">Winrate</p>
                      <p className="text-white/70">{trader.winrate.toFixed(0)}%</p>
                    </div>
                    <div>
                      <p className="text-white/40 text-xs">Trades</p>
                      <p className="text-white/70">{trader.trades}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/10">
                    <span className="text-xs text-white/40">DD: {trader.drawdown.toFixed(0)}€</span>
                    <span className="text-[#C5A052] text-sm flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      Détails
                      <Eye className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Onglet Analytics */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Comparaison des performances */}
            <div className="glass-card rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#C5A052]" />
                Comparaison P&L par Niveau
              </h3>
              <div className="space-y-4">
                {['Jr', 'Int', 'Sr'].map(level => {
                  const levelTraders = traders.filter(t => t.level === level)
                  const avgPnl = levelTraders.length > 0 
                    ? levelTraders.reduce((acc, t) => acc + t.pnlNet, 0) / levelTraders.length 
                    : 0
                  const target = level === 'Jr' ? 10 : level === 'Int' ? 20 : 50
                  
                  return (
                    <div key={level}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-white/70">
                          {level === 'Jr' ? 'Junior' : level === 'Int' ? 'Intermédiaire' : 'Senior'}
                          <span className="text-white/40 ml-2">({levelTraders.length})</span>
                        </span>
                        <span className={avgPnl >= target ? 'text-green-400' : 'text-orange-400'}>
                          {avgPnl.toFixed(1)}€ / {target}€
                        </span>
                      </div>
                      <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all ${avgPnl >= target ? 'bg-green-500' : 'bg-orange-500'}`}
                          style={{ width: `${Math.min(100, Math.max(0, (avgPnl / target) * 100))}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Distribution des trades */}
            <div className="glass-card rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <PieChart className="w-5 h-5 text-[#C5A052]" />
                Distribution des Trades
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-green-500/10 rounded-lg">
                  <p className="text-3xl font-bold text-green-400">
                    {traders.reduce((acc, t) => acc + Math.round(t.trades * t.winrate / 100), 0)}
                  </p>
                  <p className="text-sm text-white/50">Trades gagnants</p>
                </div>
                <div className="text-center p-4 bg-red-500/10 rounded-lg">
                  <p className="text-3xl font-bold text-red-400">
                    {traders.reduce((acc, t) => acc + Math.round(t.trades * (100 - t.winrate) / 100), 0)}
                  </p>
                  <p className="text-sm text-white/50">Trades perdants</p>
                </div>
              </div>
            </div>
          </div>

          {/* Alertes actives */}
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#C5A052]" />
                Alertes Actives
              </h3>
              <span className="text-sm text-white/50">{alerts.length} alerte(s)</span>
            </div>
            <div className="divide-y divide-white/5">
              {alerts.length === 0 ? (
                <div className="p-8 text-center">
                  <CheckCircle className="w-12 h-12 text-green-400/50 mx-auto mb-3" />
                  <p className="text-white/50">Aucune alerte active</p>
                </div>
              ) : (
                alerts.map(alert => (
                  <div key={alert.id} className="px-6 py-4 flex items-center gap-4">
                    <div className={`w-2 h-2 rounded-full ${
                      alert.severity === 'critical' ? 'bg-red-500' :
                      alert.severity === 'warning' ? 'bg-orange-500' : 'bg-blue-500'
                    }`} />
                    <div className="flex-1">
                      <p className="text-white font-medium">{alert.traderName}</p>
                      <p className="text-sm text-white/50">{alert.message}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded ${
                      alert.type === 'risk' ? 'bg-red-500/20 text-red-400' :
                      alert.type === 'performance' ? 'bg-orange-500/20 text-orange-400' : 'bg-blue-500/20 text-blue-400'
                    }`}>
                      {alert.type}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Onglet Rapports */}
      {activeTab === 'rapports' && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-3 gap-6">
            {/* Rapport journalier */}
            <div className="glass-card rounded-xl p-6 hover:bg-white/5 transition-colors cursor-pointer group">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">Rapport Journalier</h3>
                  <p className="text-sm text-white/50">Synthèse du jour</p>
                </div>
              </div>
              <div className="space-y-2 text-sm text-white/60">
                <p>• P&L total de l'équipe</p>
                <p>• Objectifs SMART atteints</p>
                <p>• Alertes déclenchées</p>
              </div>
              <button className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg group-hover:bg-blue-500/30 transition-colors">
                <Download className="w-4 h-4" />
                Générer
              </button>
            </div>

            {/* Rapport hebdomadaire */}
            <div className="glass-card rounded-xl p-6 hover:bg-white/5 transition-colors cursor-pointer group">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">Rapport Hebdomadaire</h3>
                  <p className="text-sm text-white/50">Analyse de la semaine</p>
                </div>
              </div>
              <div className="space-y-2 text-sm text-white/60">
                <p>• Classement des traders</p>
                <p>• Tendances de performance</p>
                <p>• Plan d'action coaching</p>
              </div>
              <button className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-500/20 text-purple-400 rounded-lg group-hover:bg-purple-500/30 transition-colors">
                <Download className="w-4 h-4" />
                Générer
              </button>
            </div>

            {/* Rapport mensuel */}
            <div className="glass-card rounded-xl p-6 hover:bg-white/5 transition-colors cursor-pointer group">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-[#C5A052]/20 flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-[#C5A052]" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">Rapport Mensuel</h3>
                  <p className="text-sm text-white/50">Bilan complet</p>
                </div>
              </div>
              <div className="space-y-2 text-sm text-white/60">
                <p>• Évaluation managériale</p>
                <p>• Révision des objectifs</p>
                <p>• Bonus et sanctions</p>
              </div>
              <button className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 bg-[#C5A052]/20 text-[#C5A052] rounded-lg group-hover:bg-[#C5A052]/30 transition-colors">
                <Download className="w-4 h-4" />
                Générer
              </button>
            </div>
          </div>

          {/* Historique des rapports */}
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10">
              <h3 className="text-lg font-semibold text-white">Historique des Rapports</h3>
            </div>
            <div className="p-8 text-center">
              <FileText className="w-16 h-16 text-white/10 mx-auto mb-4" />
              <p className="text-white/40">Aucun rapport généré</p>
              <p className="text-sm text-white/30 mt-1">Les rapports générés apparaîtront ici</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


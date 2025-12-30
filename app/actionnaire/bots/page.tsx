'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-client'
import { Bot, TrendingUp, TrendingDown, Activity, RefreshCw, Eye, Lock, Wifi, WifiOff } from 'lucide-react'

interface BotStatus {
  id: string
  name: string
  code: string
  description: string | null
  strategy_type: string | null
  connected: boolean
  realTimeStatus: string
  stats?: {
    running: boolean
    inPosition: boolean
    totalTrades: number
    winRate: number
    totalPnL: number
  }
  prices?: {
    mnq: number | null
    mes: number | null
  }
  error?: string
}

export default function ActionnaireBots() {
  const [bots, setBots] = useState<BotStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const router = useRouter()

  // Vérifier l'authentification et le rôle
  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/login')
        return
      }
      
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()
      
      if (!profile || !['actionnaire', 'admin', 'super_admin'].includes(profile.role)) {
        router.push('/')
        return
      }
    }
    
    checkAuth()
  }, [router])

  // Charger les bots
  const fetchBots = useCallback(async () => {
    try {
      const response = await fetch('/api/bots/actionnaire', {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
        }
      })
      
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Erreur chargement')
      }
      
      const data = await response.json()
      setBots(data.bots || [])
      setLastUpdate(new Date())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchBots()
    
    // Rafraîchir toutes les 5 secondes
    const interval = setInterval(fetchBots, 5000)
    return () => clearInterval(interval)
  }, [fetchBots])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="flex items-center gap-3 text-white">
          <RefreshCw className="w-6 h-6 animate-spin" />
          <span>Chargement des bots...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Bot className="w-8 h-8 text-emerald-400" />
            <h1 className="text-3xl font-bold text-white">Trading Bots</h1>
            <span className="ml-auto flex items-center gap-2 px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-sm">
              <Eye className="w-4 h-4" />
              Lecture seule
            </span>
          </div>
          <p className="text-white/60">Vue en temps réel des bots de trading (accès actionnaire)</p>
          {lastUpdate && (
            <p className="text-xs text-white/40 mt-1">
              Dernière mise à jour: {lastUpdate.toLocaleTimeString('fr-FR')}
            </p>
          )}
        </div>

        {/* Erreur */}
        {error && (
          <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-red-400">
            {error}
          </div>
        )}

        {/* Message si aucun bot */}
        {bots.length === 0 && !error && (
          <div className="text-center py-12 bg-slate-800/50 rounded-xl border border-slate-700">
            <Lock className="w-12 h-12 text-white/30 mx-auto mb-4" />
            <p className="text-white/60">Aucun bot disponible pour consultation</p>
            <p className="text-white/40 text-sm mt-2">Contactez l&apos;administrateur pour plus d&apos;informations</p>
          </div>
        )}

        {/* Grille des bots */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {bots.map((bot) => (
            <div
              key={bot.id}
              className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700 p-6 hover:border-slate-600 transition-colors"
            >
              {/* Header du bot */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">{bot.name}</h3>
                  <p className="text-sm text-white/50">{bot.description || bot.strategy_type || 'Trading bot'}</p>
                </div>
                <div className="flex items-center gap-2">
                  {/* Status connexion */}
                  {bot.connected ? (
                    <Wifi className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <WifiOff className="w-4 h-4 text-red-400" />
                  )}
                  {/* Status running */}
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    bot.stats?.running 
                      ? 'bg-emerald-500/20 text-emerald-400' 
                      : 'bg-slate-600/50 text-slate-400'
                  }`}>
                    {bot.stats?.running ? 'ACTIF' : 'ARRÊTÉ'}
                  </span>
                </div>
              </div>

              {/* Erreur connexion */}
              {bot.error && (
                <div className="mb-4 p-2 bg-red-500/10 border border-red-500/20 rounded text-red-400 text-sm">
                  {bot.error}
                </div>
              )}

              {/* Stats si connecté */}
              {bot.connected && bot.stats && (
                <>
                  {/* Indicateurs */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    {/* Trades */}
                    <div className="bg-slate-700/50 rounded-lg p-3 text-center">
                      <Activity className="w-4 h-4 text-blue-400 mx-auto mb-1" />
                      <p className="text-lg font-bold text-white">{bot.stats.totalTrades}</p>
                      <p className="text-xs text-white/50">Trades</p>
                    </div>
                    
                    {/* Win Rate */}
                    <div className="bg-slate-700/50 rounded-lg p-3 text-center">
                      <TrendingUp className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                      <p className="text-lg font-bold text-white">{bot.stats.winRate.toFixed(1)}%</p>
                      <p className="text-xs text-white/50">Win Rate</p>
                    </div>
                    
                    {/* P&L */}
                    <div className="bg-slate-700/50 rounded-lg p-3 text-center">
                      {bot.stats.totalPnL >= 0 ? (
                        <TrendingUp className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-red-400 mx-auto mb-1" />
                      )}
                      <p className={`text-lg font-bold ${bot.stats.totalPnL >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        ${bot.stats.totalPnL.toFixed(2)}
                      </p>
                      <p className="text-xs text-white/50">P&L</p>
                    </div>
                  </div>

                  {/* Prix en temps réel */}
                  {bot.prices && (bot.prices.mnq || bot.prices.mes) && (
                    <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                      <span className="text-white/60 text-sm">Prix temps réel</span>
                      <div className="flex gap-4 text-sm">
                        {bot.prices.mnq && (
                          <span className="text-white">
                            <span className="text-white/50">MNQ:</span> {bot.prices.mnq.toFixed(2)}
                          </span>
                        )}
                        {bot.prices.mes && (
                          <span className="text-white">
                            <span className="text-white/50">MES:</span> {bot.prices.mes.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Indicateur position */}
                  {bot.stats.inPosition && (
                    <div className="mt-3 p-2 bg-amber-500/20 border border-amber-500/30 rounded-lg text-center">
                      <span className="text-amber-400 text-sm font-medium">🔥 Position en cours</span>
                    </div>
                  )}
                </>
              )}

              {/* Footer */}
              <div className="mt-4 pt-4 border-t border-slate-700 flex items-center justify-between">
                <span className="text-xs text-white/40">{bot.code}</span>
                <span className="flex items-center gap-1 text-xs text-white/40">
                  <Lock className="w-3 h-3" />
                  Accès lecture seule
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}


'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  ArrowLeft, 
  Activity, 
  Play, 
  Square, 
  RefreshCw,
  Wifi,
  WifiOff,
  Monitor,
  Server,
  Download,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react'

interface ScraperStatus {
  running: boolean
  connected: boolean
  lastPrice?: {
    mnq: number | null
    mes: number | null
    timestamp: number
  }
  error?: string
}

export default function AssistantPage() {
  const router = useRouter()
  const [scraperStatus, setScraperStatus] = useState<ScraperStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [authorized, setAuthorized] = useState(false)

  // Vérifier que l'utilisateur est super_admin
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { createClient } = await import('@/lib/supabase')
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
        
        if (!profile || profile.role !== 'super_admin') {
          router.push('/admin')
          return
        }
        
        setAuthorized(true)
      } catch {
        router.push('/admin')
      }
    }
    checkAuth()
  }, [router])

  const loadScraperStatus = async () => {
    try {
      const response = await fetch('/api/assistant/status')
      if (response.ok) {
        const data = await response.json()
        setScraperStatus(data)
      }
    } catch (error) {
      console.error('Erreur chargement status:', error)
    } finally {
      setLoading(false)
    }
  }

  const controlScraper = async (action: 'start' | 'stop' | 'restart', service: string = 'tradovate-scraper') => {
    setActionLoading(true)
    try {
      const response = await fetch('/api/assistant/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, service }),
      })
      const data = await response.json()
      if (data.success) {
        // Attendre un peu puis recharger le status
        setTimeout(() => loadScraperStatus(), 2000)
      } else {
        alert(data.error || 'Erreur lors de l\'action')
      }
    } catch (error) {
      console.error('Erreur contrôle scraper:', error)
      alert('Erreur de connexion')
    } finally {
      setActionLoading(false)
    }
  }

  useEffect(() => {
    if (authorized) {
      loadScraperStatus()
      const interval = setInterval(loadScraperStatus, 5000)
      return () => clearInterval(interval)
    }
  }, [authorized])

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#0a0f1a] flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-white/50 animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0f1a]">
      {/* Header */}
      <div className="bg-[#0d1320] border-b border-white/10 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="flex items-center gap-2 text-white/60 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              Retour Admin
            </Link>
            <div className="h-6 w-px bg-white/20" />
            <div className="flex items-center gap-3">
              <Activity className="w-6 h-6 text-blue-400" />
              <h1 className="text-xl font-light text-white">Assistant Trading</h1>
            </div>
          </div>
          <button
            onClick={loadScraperStatus}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-1.5 bg-white/5 text-white/70 rounded-lg hover:bg-white/10 transition-colors text-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        <div className="grid md:grid-cols-2 gap-6">
          
          {/* VPS Puppeteer Scraper */}
          <div className="glass-card rounded-xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <Server className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Scraper VPS</h2>
                <p className="text-sm text-white/50">Puppeteer sur serveur dédié</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <span className="text-white/60">Status</span>
                <div className="flex items-center gap-2">
                  {scraperStatus?.running ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                      <span className="text-green-400">Actif</span>
                    </>
                  ) : (
                    <>
                      <span className="w-2 h-2 rounded-full bg-red-400" />
                      <span className="text-red-400">Inactif</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <span className="text-white/60">Connexion Tradovate</span>
                <div className="flex items-center gap-2">
                  {scraperStatus?.connected ? (
                    <>
                      <Wifi className="w-4 h-4 text-green-400" />
                      <span className="text-green-400">Connecté</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-4 h-4 text-red-400" />
                      <span className="text-red-400">Déconnecté</span>
                    </>
                  )}
                </div>
              </div>

              {scraperStatus?.lastPrice && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-white/5 rounded-lg">
                    <p className="text-xs text-white/40 mb-1">MNQ</p>
                    <p className="text-lg font-mono text-white">
                      {scraperStatus.lastPrice.mnq?.toFixed(2) || '-'}
                    </p>
                  </div>
                  <div className="p-3 bg-white/5 rounded-lg">
                    <p className="text-xs text-white/40 mb-1">MES</p>
                    <p className="text-lg font-mono text-white">
                      {scraperStatus.lastPrice.mes?.toFixed(2) || '-'}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                {!scraperStatus?.running ? (
                  <button
                    onClick={() => controlScraper('start')}
                    disabled={actionLoading}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    Démarrer
                  </button>
                ) : (
                  <button
                    onClick={() => controlScraper('stop')}
                    disabled={actionLoading}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                  >
                    <Square className="w-4 h-4" />
                    Arrêter
                  </button>
                )}
                <button
                  onClick={() => controlScraper('restart')}
                  disabled={actionLoading}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-yellow-500/20 text-yellow-400 rounded-lg hover:bg-yellow-500/30 transition-colors"
                  title="Redémarrer Tradovate/Puppeteer"
                >
                  <RefreshCw className={`w-4 h-4 ${actionLoading ? 'animate-spin' : ''}`} />
                  Restart
                </button>
              </div>

              {/* Bouton restart tous les services */}
              <button
                onClick={() => controlScraper('restart', 'all')}
                disabled={actionLoading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-500/20 text-purple-400 rounded-lg hover:bg-purple-500/30 transition-colors text-sm"
              >
                <RefreshCw className={`w-4 h-4 ${actionLoading ? 'animate-spin' : ''}`} />
                Redémarrer tous les services VPS
              </button>

              <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                <p className="text-yellow-400 text-xs">
                  <strong>Note :</strong> Le scraper VPS nécessite que les credentials Tradovate soient configurés sur le serveur.
                </p>
              </div>
            </div>
          </div>

          {/* Extension Browser Locale */}
          <div className="glass-card rounded-xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Monitor className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Extension Locale</h2>
                <p className="text-sm text-white/50">Chrome Extension sur votre PC</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-white/5 rounded-lg">
                <h3 className="text-white font-medium mb-2">Installation</h3>
                <ol className="text-sm text-white/60 space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-[#C5A052]">1.</span>
                    Téléchargez l&apos;extension
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#C5A052]">2.</span>
                    Ouvrez chrome://extensions
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#C5A052]">3.</span>
                    Activez &quot;Mode développeur&quot;
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#C5A052]">4.</span>
                    Cliquez &quot;Charger l&apos;extension non empaquetée&quot;
                  </li>
                </ol>
              </div>

              <a
                href="/api/assistant/download-extension"
                className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors"
              >
                <Download className="w-4 h-4" />
                Télécharger Extension
              </a>

              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <p className="text-blue-400 text-xs">
                  <strong>Usage :</strong> L&apos;extension locale est utile pour tester ou quand le scraper VPS n&apos;est pas disponible.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Flux de données */}
        <div className="mt-6 glass-card rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Architecture du flux de données</h2>
          
          <div className="flex items-center justify-center gap-4 py-6">
            <div className="text-center">
              <div className="w-16 h-16 rounded-xl bg-blue-500/20 flex items-center justify-center mx-auto mb-2">
                <Monitor className="w-8 h-8 text-blue-400" />
              </div>
              <p className="text-sm text-white">Tradovate</p>
            </div>
            
            <div className="flex-1 max-w-[100px] h-0.5 bg-gradient-to-r from-blue-500 to-purple-500" />
            
            <div className="text-center">
              <div className="w-16 h-16 rounded-xl bg-purple-500/20 flex items-center justify-center mx-auto mb-2">
                <Activity className="w-8 h-8 text-purple-400" />
              </div>
              <p className="text-sm text-white">Assistant</p>
              <p className="text-xs text-white/40">VPS ou Local</p>
            </div>
            
            <div className="flex-1 max-w-[100px] h-0.5 bg-gradient-to-r from-purple-500 to-green-500" />
            
            <div className="text-center">
              <div className="w-16 h-16 rounded-xl bg-green-500/20 flex items-center justify-center mx-auto mb-2">
                <Server className="w-8 h-8 text-green-400" />
              </div>
              <p className="text-sm text-white">Bots VPS</p>
              <p className="text-xs text-white/40">8080, 8082, 8083, 8090</p>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .glass-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(10px);
        }
      `}</style>
    </div>
  )
}


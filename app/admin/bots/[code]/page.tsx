'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, RefreshCw, ExternalLink } from 'lucide-react'

const BOT_URLS: Record<string, { name: string; url: string }> = {
  'KBOT_A_SCALPING': {
    name: 'KBOT A - Scalping',
    url: '/api/bots/proxy?bot=scalper',
  },
  'KBOT_B_SPREADER_ORIGINAL': {
    name: 'KBOT B - Spreader Original',
    url: '/api/bots/proxy?bot=spreader',
  },
  'KBOT_C_SPREADER': {
    name: 'KBOT C - Spreader Pure',
    url: '/api/bots/proxy?bot=spreader-pure',
  },
  'KBOT_D_SCALPER_ATR20': {
    name: 'KBOT D - Scalper ATR<20',
    url: '/api/bots/proxy?bot=scalper-atr20',
  },
}

export default function BotInterfacePage() {
  const params = useParams()
  const router = useRouter()
  const code = params.code as string
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  const botConfig = BOT_URLS[code]
  
  useEffect(() => {
    if (!botConfig) {
      setError('Bot non trouvé')
      setLoading(false)
    }
  }, [botConfig])
  
  if (error || !botConfig) {
    return (
      <div className="min-h-screen bg-[#0a0f1a] flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error || 'Bot non trouvé'}</p>
          <button
            onClick={() => router.push('/admin?tab=bots')}
            className="text-[#C5A052] hover:underline"
          >
            Retour aux Bots Trading
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0f1a] flex flex-col">
      {/* Header */}
      <div className="bg-[#0d1320] border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/admin?tab=bots')}
            className="flex items-center gap-2 text-white/60 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Retour Bots
          </button>
          <div className="h-6 w-px bg-white/20" />
          <h1 className="text-white font-medium">{botConfig.name}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const iframe = document.getElementById('bot-iframe') as HTMLIFrameElement
              if (iframe) iframe.src = iframe.src
            }}
            className="flex items-center gap-2 px-3 py-1.5 bg-white/5 text-white/70 rounded-lg hover:bg-white/10 transition-colors text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Rafraîchir
          </button>
        </div>
      </div>
      
      {/* Bot Interface Iframe */}
      <div className="flex-1 relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0a0f1a]">
            <div className="text-center">
              <RefreshCw className="w-8 h-8 text-[#C5A052] animate-spin mx-auto mb-4" />
              <p className="text-white/50">Chargement de l&apos;interface...</p>
            </div>
          </div>
        )}
        <iframe
          id="bot-iframe"
          src={botConfig.url}
          className="w-full h-full border-0"
          style={{ minHeight: 'calc(100vh - 60px)' }}
          onLoad={() => setLoading(false)}
          onError={() => {
            setLoading(false)
            setError('Impossible de charger l\'interface du bot')
          }}
        />
      </div>
    </div>
  )
}


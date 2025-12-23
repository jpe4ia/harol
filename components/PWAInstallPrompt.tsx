'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { X, Download, Share, Plus } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// Fonction pour détecter si on est sur mobile
const isMobileDevice = () => {
  if (typeof window === 'undefined') return false
  
  // Vérifier via user agent
  const userAgent = navigator.userAgent.toLowerCase()
  const mobileKeywords = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile|tablet/i
  
  // Vérifier via la largeur d'écran (< 768px = mobile/tablette)
  const isSmallScreen = window.innerWidth < 768
  
  // Vérifier via touch support + petit écran
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0
  
  return mobileKeywords.test(userAgent) || (isTouchDevice && isSmallScreen)
}

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showPrompt, setShowPrompt] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    // Vérifier si on est sur mobile
    const mobile = isMobileDevice()
    setIsMobile(mobile)
    
    // Ne rien faire si on n'est pas sur mobile
    if (!mobile) return
    
    // Vérifier si déjà installé en mode standalone
    const standalone = window.matchMedia('(display-mode: standalone)').matches
    setIsStandalone(standalone)
    
    if (standalone) return

    // Détecter iOS
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    setIsIOS(iOS)

    // Vérifier si on a déjà refusé récemment
    const dismissed = localStorage.getItem('pwa-prompt-dismissed')
    if (dismissed) {
      const dismissedDate = new Date(dismissed)
      const now = new Date()
      const daysDiff = (now.getTime() - dismissedDate.getTime()) / (1000 * 60 * 60 * 24)
      if (daysDiff < 7) return // Ne pas réafficher pendant 7 jours
    }

    // Pour Android/Chrome - écouter l'événement beforeinstallprompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      // Afficher après un délai pour ne pas être intrusif
      setTimeout(() => setShowPrompt(true), 3000)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)

    // Pour iOS - afficher le prompt après un délai
    if (iOS && !standalone) {
      setTimeout(() => setShowPrompt(true), 5000)
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
    }
  }, [])

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === 'accepted') {
        setShowPrompt(false)
        setDeferredPrompt(null)
      }
    }
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    localStorage.setItem('pwa-prompt-dismissed', new Date().toISOString())
  }

  // Ne pas afficher si : pas mobile, pas de prompt à afficher, ou déjà installé
  if (!isMobile || !showPrompt || isStandalone) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-sm bg-[#111] border border-white/10 rounded-2xl overflow-hidden shadow-2xl animate-slideUp">
        {/* Header */}
        <div className="relative p-6 pb-4 text-center border-b border-white/10">
          <button
            onClick={handleDismiss}
            className="absolute top-4 right-4 p-2 text-white/40 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl overflow-hidden bg-black border border-[#C5A052]/30 flex items-center justify-center">
            <Image
              src="/logo.png"
              alt="HAROL"
              width={60}
              height={60}
              className="object-contain"
            />
          </div>
          
          <h3 className="text-xl font-semibold text-white mb-1">
            Installer HAROL
          </h3>
          <p className="text-white/50 text-sm">
            Accédez rapidement à votre portail actionnaire
          </p>
        </div>

        {/* Content */}
        <div className="p-6">
          {isIOS ? (
            // Instructions pour iOS
            <div className="space-y-4">
              <p className="text-white/70 text-sm text-center mb-4">
                Pour installer l&apos;application sur votre iPhone :
              </p>
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                  <div className="w-10 h-10 rounded-full bg-[#C5A052]/20 flex items-center justify-center flex-shrink-0">
                    <Share className="w-5 h-5 text-[#C5A052]" />
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">1. Appuyez sur Partager</p>
                    <p className="text-white/50 text-xs">En bas de Safari</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                  <div className="w-10 h-10 rounded-full bg-[#C5A052]/20 flex items-center justify-center flex-shrink-0">
                    <Plus className="w-5 h-5 text-[#C5A052]" />
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">2. &quot;Sur l&apos;écran d&apos;accueil&quot;</p>
                    <p className="text-white/50 text-xs">Faites défiler et appuyez</p>
                  </div>
                </div>
              </div>
              <button
                onClick={handleDismiss}
                className="w-full py-3 mt-4 bg-white/10 text-white rounded-xl font-medium hover:bg-white/20 transition-colors"
              >
                J&apos;ai compris
              </button>
            </div>
          ) : (
            // Bouton pour Android/Chrome
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                  <Download className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-white text-sm font-medium">Installation rapide</p>
                  <p className="text-white/50 text-xs">Accès direct depuis votre écran d&apos;accueil</p>
                </div>
              </div>
              
              <button
                onClick={handleInstall}
                className="w-full py-3.5 bg-gradient-to-r from-[#C5A052] to-[#E5C882] text-black rounded-xl font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              >
                <Download className="w-5 h-5" />
                Installer l&apos;application
              </button>
              
              <button
                onClick={handleDismiss}
                className="w-full py-3 text-white/50 text-sm hover:text-white transition-colors"
              >
                Plus tard
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}


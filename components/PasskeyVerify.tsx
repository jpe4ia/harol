'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { 
  Fingerprint, 
  Loader2, 
  AlertCircle, 
  LogOut,
  ScanFace,
  Shield,
  RefreshCw
} from 'lucide-react'

interface PasskeyVerifyProps {
  onSuccess: () => void
  onCancel: () => void
  onFallbackToTOTP?: () => void
}

// Convertir base64url vers ArrayBuffer
function base64urlToBuffer(base64url: string): ArrayBuffer {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/')
  const padding = '='.repeat((4 - base64.length % 4) % 4)
  const binary = atob(base64 + padding)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

// Convertir ArrayBuffer vers base64url
function bufferToBase64url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

export default function PasskeyVerify({ onSuccess, onCancel, onFallbackToTOTP }: PasskeyVerifyProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [autoStarted, setAutoStarted] = useState(false)
  const [deviceType, setDeviceType] = useState<'ios' | 'android' | 'mac' | 'windows' | 'unknown'>('unknown')

  useEffect(() => {
    // Détecter le type d'appareil
    const ua = navigator.userAgent
    if (/iPhone|iPad|iPod/.test(ua)) {
      setDeviceType('ios')
    } else if (/Android/.test(ua)) {
      setDeviceType('android')
    } else if (/Mac/.test(ua)) {
      setDeviceType('mac')
    } else if (/Windows/.test(ua)) {
      setDeviceType('windows')
    }

    // Démarrer automatiquement l'authentification après un court délai
    const timer = setTimeout(() => {
      if (!autoStarted) {
        setAutoStarted(true)
        startAuthentication()
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [])

  const getDeviceIcon = () => {
    switch (deviceType) {
      case 'ios':
      case 'mac':
        return <ScanFace className="w-8 h-8 text-[#C5A052]" />
      default:
        return <Fingerprint className="w-8 h-8 text-[#C5A052]" />
    }
  }

  const getDeviceText = () => {
    switch (deviceType) {
      case 'ios':
        return 'Face ID ou Touch ID'
      case 'android':
        return 'votre empreinte ou visage'
      case 'mac':
        return 'Touch ID'
      case 'windows':
        return 'Windows Hello'
      default:
        return 'la biométrie'
    }
  }

  const startAuthentication = async () => {
    setLoading(true)
    setError(null)

    try {
      // Demander les options d'authentification au serveur
      const optionsResponse = await fetch('/api/auth/passkey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start-authentication' })
      })

      const optionsData = await optionsResponse.json()

      if (!optionsData.success) {
        throw new Error(optionsData.error || 'Erreur lors de la vérification')
      }

      const { options } = optionsData

      // Préparer les options pour WebAuthn
      const publicKeyOptions: PublicKeyCredentialRequestOptions = {
        challenge: base64urlToBuffer(options.challenge),
        rpId: options.rpId,
        timeout: options.timeout,
        userVerification: options.userVerification,
        allowCredentials: options.allowCredentials.map((cred: any) => ({
          ...cred,
          id: base64urlToBuffer(cred.id)
        }))
      }

      // Demander l'authentification via WebAuthn
      const credential = await navigator.credentials.get({
        publicKey: publicKeyOptions
      }) as PublicKeyCredential

      if (!credential) {
        throw new Error('Échec de l\'authentification')
      }

      const response = credential.response as AuthenticatorAssertionResponse

      // Préparer les données pour le serveur
      const credentialData = {
        id: credential.id,
        rawId: bufferToBase64url(credential.rawId),
        type: credential.type,
        response: {
          clientDataJSON: bufferToBase64url(response.clientDataJSON),
          authenticatorData: bufferToBase64url(response.authenticatorData),
          signature: bufferToBase64url(response.signature),
          userHandle: response.userHandle ? bufferToBase64url(response.userHandle) : null
        }
      }

      // Finaliser l'authentification côté serveur
      const finishResponse = await fetch('/api/auth/passkey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'finish-authentication',
          credential: credentialData
        })
      })

      const finishData = await finishResponse.json()

      if (!finishData.success || !finishData.verified) {
        throw new Error(finishData.error || 'Vérification échouée')
      }

      // Succès !
      onSuccess()

    } catch (err) {
      console.error('Passkey authentication error:', err)
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError') {
          setError('Opération annulée. Réessayez ou utilisez une autre méthode.')
        } else if (err.name === 'InvalidStateError') {
          setError('Passkey non reconnu sur cet appareil.')
        } else if (err.name === 'SecurityError') {
          setError('Erreur de sécurité. Vérifiez que vous êtes sur un site sécurisé.')
        } else {
          setError(err.message)
        }
      } else {
        setError('Une erreur est survenue')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header avec déconnexion */}
        <div className="flex justify-end mb-8">
          <button
            onClick={onCancel}
            className="flex items-center gap-2 px-4 py-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            Annuler
          </button>
        </div>

        <div className="text-center mb-8">
          <Image
            src="/logo.png"
            alt="HAROL"
            width={180}
            height={60}
            className="mx-auto mb-6"
          />
        </div>

        <div className="glass-card rounded-xl p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#C5A052]/20 flex items-center justify-center">
              {loading ? (
                <Loader2 className="w-8 h-8 text-[#C5A052] animate-spin" />
              ) : (
                getDeviceIcon()
              )}
            </div>
            <h2 className="text-xl font-serif text-white mb-2">
              Vérification biométrique
            </h2>
            <p className="text-white/50 text-sm">
              {loading 
                ? `Utilisez ${getDeviceText()} pour vous authentifier`
                : error 
                  ? 'Vérification échouée'
                  : `Prêt à utiliser ${getDeviceText()}`
              }
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Animation de biométrie */}
          {loading && (
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="w-24 h-24 rounded-full border-2 border-[#C5A052]/30 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-2 border-[#C5A052] border-t-transparent animate-spin" />
                  <Fingerprint className="w-12 h-12 text-[#C5A052]/50" />
                </div>
              </div>
            </div>
          )}

          {/* Bouton réessayer */}
          {!loading && (
            <button
              onClick={startAuthentication}
              className="w-full py-3 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors font-medium flex items-center justify-center gap-2 mb-4"
            >
              <RefreshCw className="w-5 h-5" />
              {error ? 'Réessayer' : 'Vérifier maintenant'}
            </button>
          )}

          {/* Option de fallback vers TOTP */}
          {onFallbackToTOTP && (
            <button
              onClick={onFallbackToTOTP}
              disabled={loading}
              className="w-full py-3 bg-white/5 text-white/60 rounded-lg hover:bg-white/10 hover:text-white transition-colors text-sm flex items-center justify-center gap-2"
            >
              <Shield className="w-4 h-4" />
              Utiliser un code à 6 chiffres
            </button>
          )}

          <p className="text-white/40 text-xs text-center mt-4">
            {deviceType === 'ios' ? 'Regardez votre écran pour Face ID' :
             deviceType === 'mac' ? 'Posez votre doigt sur Touch ID' :
             deviceType === 'android' ? 'Utilisez le capteur biométrique de votre appareil' :
             deviceType === 'windows' ? 'Utilisez Windows Hello' :
             'Utilisez votre méthode biométrique habituelle'}
          </p>
        </div>
      </div>
    </div>
  )
}


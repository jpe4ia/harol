'use client'

import { useState, useEffect } from 'react'
import { 
  Fingerprint, 
  Smartphone, 
  CheckCircle, 
  Loader2,
  AlertCircle,
  ScanFace,
  ShieldCheck,
  Info
} from 'lucide-react'

interface PasskeySetupProps {
  onComplete?: () => void
  onSkip?: () => void
}

// Vérifier si WebAuthn est supporté
function isWebAuthnSupported(): boolean {
  return typeof window !== 'undefined' && 
         window.PublicKeyCredential !== undefined &&
         typeof window.PublicKeyCredential === 'function'
}

// Vérifier si l'authentificateur de plateforme est disponible (Touch ID, Face ID, etc.)
async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!isWebAuthnSupported()) return false
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
  } catch {
    return false
  }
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

export default function PasskeySetup({ onComplete, onSkip }: PasskeySetupProps) {
  const [step, setStep] = useState<'check' | 'intro' | 'setup' | 'success' | 'unsupported'>('check')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSupported, setIsSupported] = useState(false)
  const [deviceType, setDeviceType] = useState<'ios' | 'android' | 'mac' | 'windows' | 'unknown'>('unknown')

  useEffect(() => {
    checkSupport()
  }, [])

  const checkSupport = async () => {
    const supported = await isPlatformAuthenticatorAvailable()
    setIsSupported(supported)
    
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

    if (supported) {
      setStep('intro')
    } else {
      setStep('unsupported')
    }
  }

  const getDeviceIcon = () => {
    switch (deviceType) {
      case 'ios':
      case 'mac':
        return <ScanFace className="w-10 h-10 text-[#C5A052]" />
      case 'android':
      case 'windows':
      default:
        return <Fingerprint className="w-10 h-10 text-[#C5A052]" />
    }
  }

  const getDeviceName = () => {
    switch (deviceType) {
      case 'ios':
        return 'Face ID ou Touch ID'
      case 'android':
        return 'Empreinte digitale ou reconnaissance faciale'
      case 'mac':
        return 'Touch ID'
      case 'windows':
        return 'Windows Hello'
      default:
        return 'Authentification biométrique'
    }
  }

  const startRegistration = async () => {
    setLoading(true)
    setError(null)

    try {
      // Demander les options d'enregistrement au serveur
      const optionsResponse = await fetch('/api/auth/passkey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start-registration' })
      })

      const optionsData = await optionsResponse.json()
      
      if (!optionsData.success) {
        throw new Error(optionsData.error || 'Erreur lors de la configuration')
      }

      const { options } = optionsData

      // Convertir les valeurs base64 en ArrayBuffer pour WebAuthn
      const publicKeyOptions: PublicKeyCredentialCreationOptions = {
        challenge: base64urlToBuffer(options.challenge),
        rp: options.rp,
        user: {
          ...options.user,
          id: base64urlToBuffer(options.user.id)
        },
        pubKeyCredParams: options.pubKeyCredParams,
        timeout: options.timeout,
        attestation: options.attestation,
        authenticatorSelection: options.authenticatorSelection,
        excludeCredentials: options.excludeCredentials?.map((cred: any) => ({
          ...cred,
          id: base64urlToBuffer(cred.id)
        }))
      }

      // Créer le credential via l'API WebAuthn du navigateur
      const credential = await navigator.credentials.create({
        publicKey: publicKeyOptions
      }) as PublicKeyCredential

      if (!credential) {
        throw new Error('Échec de la création du passkey')
      }

      const response = credential.response as AuthenticatorAttestationResponse

      // Préparer les données pour le serveur
      const credentialData = {
        id: credential.id,
        rawId: bufferToBase64url(credential.rawId),
        type: credential.type,
        response: {
          clientDataJSON: bufferToBase64url(response.clientDataJSON),
          attestationObject: bufferToBase64url(response.attestationObject),
          publicKey: response.getPublicKey ? bufferToBase64url(response.getPublicKey()!) : null,
          transports: response.getTransports ? response.getTransports() : ['internal']
        },
        authenticatorAttachment: (credential as any).authenticatorAttachment
      }

      // Envoyer au serveur pour finaliser l'enregistrement
      const finishResponse = await fetch('/api/auth/passkey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'finish-registration',
          credential: credentialData,
          userAgent: navigator.userAgent
        })
      })

      const finishData = await finishResponse.json()

      if (!finishData.success) {
        throw new Error(finishData.error || 'Erreur lors de l\'enregistrement')
      }

      setStep('success')
      
      // Appeler onComplete après un délai
      setTimeout(() => {
        onComplete?.()
      }, 2000)

    } catch (err) {
      console.error('Passkey registration error:', err)
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError') {
          setError('Opération annulée ou refusée')
        } else if (err.name === 'InvalidStateError') {
          setError('Ce passkey est déjà enregistré')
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

  // Vérification en cours
  if (step === 'check') {
    return (
      <div className="w-full max-w-lg mx-auto">
        <div className="glass-card rounded-xl p-8 text-center">
          <Loader2 className="w-10 h-10 text-[#C5A052] mx-auto mb-4 animate-spin" />
          <p className="text-white/60">Vérification de la compatibilité...</p>
        </div>
      </div>
    )
  }

  // Appareil non supporté
  if (step === 'unsupported') {
    return (
      <div className="w-full max-w-lg mx-auto">
        <div className="glass-card rounded-xl p-8">
          <div className="text-center mb-6">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-yellow-500/20 flex items-center justify-center">
              <AlertCircle className="w-10 h-10 text-yellow-400" />
            </div>
            <h2 className="text-2xl font-serif text-white mb-3">
              Fonctionnalité non disponible
            </h2>
            <p className="text-white/60 mb-6">
              Votre appareil ou navigateur ne supporte pas l&apos;authentification biométrique (Passkeys/WebAuthn).
            </p>
            
            <div className="bg-white/5 rounded-lg p-4 text-left mb-6">
              <p className="text-white/50 text-sm mb-3">
                Cette fonctionnalité est supportée sur :
              </p>
              <ul className="space-y-2 text-white/70 text-sm">
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span> iPhone/iPad avec iOS 16+
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span> Android 9+ avec Chrome/Edge
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span> Mac avec Touch ID (Safari/Chrome)
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span> Windows 10/11 avec Windows Hello
                </li>
              </ul>
            </div>

            <p className="text-white/40 text-sm mb-6">
              Vous pouvez toujours utiliser une application d&apos;authentification (Google Authenticator, etc.) comme méthode 2FA.
            </p>
          </div>

          {onSkip && (
            <button
              onClick={onSkip}
              className="w-full py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
            >
              Retour
            </button>
          )}
        </div>
      </div>
    )
  }

  // Introduction
  if (step === 'intro') {
    return (
      <div className="w-full max-w-lg mx-auto">
        <div className="glass-card rounded-xl p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[#C5A052]/20 flex items-center justify-center">
              {getDeviceIcon()}
            </div>
            <h2 className="text-2xl font-serif text-white mb-3">
              Authentification biométrique
            </h2>
            <p className="text-white/60">
              Utilisez {getDeviceName()} pour vous connecter de manière sécurisée et rapide.
            </p>
          </div>

          <div className="bg-white/5 rounded-lg p-4 mb-6">
            <h3 className="text-white font-medium mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-green-400" />
              Avantages
            </h3>
            <ul className="space-y-2 text-white/60 text-sm">
              <li className="flex items-center gap-2">
                <span className="text-[#C5A052]">•</span>
                Plus rapide qu&apos;un code à 6 chiffres
              </li>
              <li className="flex items-center gap-2">
                <span className="text-[#C5A052]">•</span>
                Impossible à intercepter ou copier
              </li>
              <li className="flex items-center gap-2">
                <span className="text-[#C5A052]">•</span>
                Fonctionne même sans réseau
              </li>
              <li className="flex items-center gap-2">
                <span className="text-[#C5A052]">•</span>
                Aucune application supplémentaire requise
              </li>
            </ul>
          </div>

          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 mb-6 flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
            <p className="text-blue-300/80 text-sm">
              Votre empreinte ou visage n&apos;est jamais envoyé à nos serveurs. L&apos;authentification se fait entièrement sur votre appareil.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <button
              onClick={startRegistration}
              disabled={loading}
              className="w-full py-3 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors font-medium flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Fingerprint className="w-5 h-5" />
                  Configurer {deviceType === 'ios' || deviceType === 'mac' ? 'Face ID / Touch ID' : 'la biométrie'}
                </>
              )}
            </button>
            
            {onSkip && (
              <button
                onClick={onSkip}
                className="w-full py-3 bg-white/5 text-white/60 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
              >
                Retour
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Succès
  if (step === 'success') {
    return (
      <div className="w-full max-w-lg mx-auto">
        <div className="glass-card rounded-xl p-8 text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h2 className="text-2xl font-serif text-white mb-3">
            Passkey configuré !
          </h2>
          <p className="text-white/60 mb-6">
            Vous pouvez maintenant utiliser {getDeviceName()} pour vous authentifier.
          </p>
          <p className="text-white/40 text-sm">
            Redirection en cours...
          </p>
        </div>
      </div>
    )
  }

  return null
}


'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { 
  Shield, 
  Smartphone, 
  CheckCircle, 
  XCircle, 
  Copy, 
  ExternalLink,
  Loader2,
  AlertCircle,
  Key
} from 'lucide-react'
import { createClient } from '@/lib/supabase'

interface TwoFactorSetupProps {
  onComplete?: () => void
  onSkip?: () => void
  isRequired?: boolean
}

export default function TwoFactorSetup({ onComplete, onSkip, isRequired = false }: TwoFactorSetupProps) {
  const [step, setStep] = useState<'intro' | 'setup' | 'verify' | 'success'>('intro')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [secret, setSecret] = useState<string | null>(null)
  const [factorId, setFactorId] = useState<string | null>(null)
  const [verificationCode, setVerificationCode] = useState('')
  const [copied, setCopied] = useState(false)

  // Liens vers les apps d'authentification
  const authApps = [
    {
      name: 'Google Authenticator',
      ios: 'https://apps.apple.com/app/google-authenticator/id388497605',
      android: 'https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2',
      icon: '🔐'
    },
    {
      name: 'Microsoft Authenticator',
      ios: 'https://apps.apple.com/app/microsoft-authenticator/id983156458',
      android: 'https://play.google.com/store/apps/details?id=com.azure.authenticator',
      icon: '🛡️'
    },
    {
      name: 'Authy',
      ios: 'https://apps.apple.com/app/authy/id494168017',
      android: 'https://play.google.com/store/apps/details?id=com.authy.authy',
      icon: '🔑'
    }
  ]

  const startSetup = async () => {
    setLoading(true)
    setError(null)

    try {
      const supabase = createClient()
      
      // Créer un nouveau facteur TOTP
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'HAROL Portail Actionnaire',
        issuer: 'HAROL'
      })

      if (enrollError) throw enrollError

      if (data) {
        setQrCode(data.totp.qr_code)
        setSecret(data.totp.secret)
        setFactorId(data.id)
        setStep('setup')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la configuration')
    } finally {
      setLoading(false)
    }
  }

  const verifyCode = async () => {
    if (verificationCode.length !== 6) {
      setError('Le code doit contenir 6 chiffres')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const supabase = createClient()
      
      // Créer un challenge pour ce facteur
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId: factorId!
      })

      if (challengeError) throw challengeError

      // Vérifier le code
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: factorId!,
        challengeId: challengeData.id,
        code: verificationCode
      })

      if (verifyError) throw verifyError

      setStep('success')
      
      // Appeler onComplete après un délai
      setTimeout(() => {
        onComplete?.()
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Code invalide')
    } finally {
      setLoading(false)
    }
  }

  const copySecret = () => {
    if (secret) {
      navigator.clipboard.writeText(secret)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  // Étape d'introduction
  if (step === 'intro') {
    return (
      <div className="w-full max-w-lg mx-auto">
        <div className="glass-card rounded-xl p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[#C5A052]/20 flex items-center justify-center">
              <Shield className="w-10 h-10 text-[#C5A052]" />
            </div>
            <h2 className="text-2xl font-serif text-white mb-3">
              Sécurisez votre compte
            </h2>
            <p className="text-white/60">
              Activez l&apos;authentification à deux facteurs pour protéger votre accès au Portail Actionnaire.
            </p>
          </div>

          <div className="bg-white/5 rounded-lg p-4 mb-6">
            <h3 className="text-white font-medium mb-3 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#C5A052]" />
              Application requise
            </h3>
            <p className="text-white/50 text-sm mb-4">
              Téléchargez une application d&apos;authentification sur votre smartphone :
            </p>
            <div className="space-y-2">
              {authApps.map((app) => (
                <div key={app.name} className="flex items-center justify-between p-2 bg-white/5 rounded-lg">
                  <span className="text-white text-sm flex items-center gap-2">
                    <span>{app.icon}</span> {app.name}
                  </span>
                  <div className="flex gap-2">
                    <a 
                      href={app.ios} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-[#C5A052] hover:underline flex items-center gap-1"
                    >
                      iOS <ExternalLink className="w-3 h-3" />
                    </a>
                    <a 
                      href={app.android} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-[#C5A052] hover:underline flex items-center gap-1"
                    >
                      Android <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <button
              onClick={startSetup}
              disabled={loading}
              className="w-full py-3 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors font-medium flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Key className="w-5 h-5" />
                  Configurer le 2FA
                </>
              )}
            </button>
            
            {!isRequired && onSkip && (
              <button
                onClick={onSkip}
                className="w-full py-3 bg-white/5 text-white/60 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
              >
                Configurer plus tard
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Étape de configuration (QR Code)
  if (step === 'setup') {
    return (
      <div className="w-full max-w-lg mx-auto">
        <div className="glass-card rounded-xl p-8">
          <div className="text-center mb-6">
            <h2 className="text-xl font-serif text-white mb-2">
              Scanner le QR Code
            </h2>
            <p className="text-white/50 text-sm">
              Ouvrez votre application d&apos;authentification et scannez ce QR code
            </p>
          </div>

          {/* QR Code */}
          <div className="flex justify-center mb-6">
            <div className="bg-white p-4 rounded-xl">
              {qrCode && (
                <img 
                  src={qrCode} 
                  alt="QR Code 2FA" 
                  className="w-48 h-48"
                />
              )}
            </div>
          </div>

          {/* Clé secrète manuelle */}
          <div className="bg-white/5 rounded-lg p-4 mb-6">
            <p className="text-white/50 text-xs mb-2">
              Ou entrez ce code manuellement :
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-black/30 px-3 py-2 rounded text-[#C5A052] text-sm font-mono break-all">
                {secret}
              </code>
              <button
                onClick={copySecret}
                className="p-2 bg-white/10 rounded hover:bg-white/20 transition-colors"
                title="Copier"
              >
                {copied ? (
                  <CheckCircle className="w-4 h-4 text-green-400" />
                ) : (
                  <Copy className="w-4 h-4 text-white/70" />
                )}
              </button>
            </div>
          </div>

          <button
            onClick={() => setStep('verify')}
            className="w-full py-3 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors font-medium"
          >
            Continuer
          </button>
        </div>
      </div>
    )
  }

  // Étape de vérification
  if (step === 'verify') {
    return (
      <div className="w-full max-w-lg mx-auto">
        <div className="glass-card rounded-xl p-8">
          <div className="text-center mb-6">
            <h2 className="text-xl font-serif text-white mb-2">
              Vérification
            </h2>
            <p className="text-white/50 text-sm">
              Entrez le code à 6 chiffres affiché dans votre application
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Code input */}
          <div className="mb-6">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={verificationCode}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '')
                setVerificationCode(value)
                setError(null)
              }}
              placeholder="000000"
              className="w-full bg-white/5 border border-white/10 rounded-lg py-4 px-6 text-white text-center text-3xl tracking-[0.5em] font-mono placeholder:text-white/20 focus:outline-none focus:border-[#C5A052]/50"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep('setup')}
              className="flex-1 py-3 bg-white/5 text-white/60 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
            >
              Retour
            </button>
            <button
              onClick={verifyCode}
              disabled={loading || verificationCode.length !== 6}
              className="flex-1 py-3 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                'Vérifier'
              )}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Étape de succès
  if (step === 'success') {
    return (
      <div className="w-full max-w-lg mx-auto">
        <div className="glass-card rounded-xl p-8 text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h2 className="text-2xl font-serif text-white mb-3">
            2FA Activé !
          </h2>
          <p className="text-white/60 mb-6">
            Votre compte est maintenant protégé par l&apos;authentification à deux facteurs.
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


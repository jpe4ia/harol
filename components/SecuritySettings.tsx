'use client'

import { useState, useEffect } from 'react'
import { 
  Shield, 
  ShieldCheck, 
  ShieldOff,
  Smartphone,
  Fingerprint,
  ExternalLink,
  Loader2,
  AlertCircle,
  Trash2,
  Key,
  CheckCircle,
  ScanFace,
  Clock
} from 'lucide-react'
import { createClient } from '@/lib/supabase'
import TwoFactorSetup from './TwoFactorSetup'
import PasskeySetup from './PasskeySetup'

interface Factor {
  id: string
  friendly_name?: string | null
  factor_type: string
  status: string
  created_at: string
}

interface Passkey {
  id: string
  device_name: string
  device_type: string
  created_at: string
  last_used_at: string | null
  is_active: boolean
}

export default function SecuritySettings() {
  const [loading, setLoading] = useState(true)
  const [factors, setFactors] = useState<Factor[]>([])
  const [passkeys, setPasskeys] = useState<Passkey[]>([])
  const [showTOTPSetup, setShowTOTPSetup] = useState(false)
  const [showPasskeySetup, setShowPasskeySetup] = useState(false)
  const [disabling, setDisabling] = useState<string | null>(null)
  const [isPlatformAuthAvailable, setIsPlatformAuthAvailable] = useState(false)

  useEffect(() => {
    loadSecurityData()
    checkPlatformAuth()
  }, [])

  const checkPlatformAuth = async () => {
    if (typeof window !== 'undefined' && window.PublicKeyCredential) {
      try {
        const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        setIsPlatformAuthAvailable(available)
      } catch {
        setIsPlatformAuthAvailable(false)
      }
    }
  }

  const loadSecurityData = async () => {
    setLoading(true)
    await Promise.all([loadFactors(), loadPasskeys()])
    setLoading(false)
  }

  const loadFactors = async () => {
    const supabase = createClient()
    const { data } = await supabase.auth.mfa.listFactors()
    
    if (data?.totp) {
      setFactors(data.totp.filter(f => f.status === 'verified'))
    }
  }

  const loadPasskeys = async () => {
    try {
      const response = await fetch('/api/auth/passkey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'list' })
      })
      const data = await response.json()
      if (data.success) {
        setPasskeys(data.passkeys || [])
      }
    } catch (err) {
      console.error('Error loading passkeys:', err)
    }
  }

  const disableMFA = async (factorId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir désactiver cette méthode d\'authentification ?')) {
      return
    }

    setDisabling(factorId)
    
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.mfa.unenroll({ factorId })
      
      if (error) throw error
      
      await loadFactors()
    } catch (err) {
      console.error('Erreur désactivation 2FA:', err)
      alert('Erreur lors de la désactivation')
    } finally {
      setDisabling(null)
    }
  }

  const deletePasskey = async (passkeyId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce passkey ?')) {
      return
    }

    setDisabling(passkeyId)
    
    try {
      const response = await fetch('/api/auth/passkey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', passkeyId })
      })
      const data = await response.json()
      
      if (!data.success) throw new Error(data.error)
      
      await loadPasskeys()
    } catch (err) {
      console.error('Erreur suppression passkey:', err)
      alert('Erreur lors de la suppression')
    } finally {
      setDisabling(null)
    }
  }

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
    }
  ]

  if (loading) {
    return (
      <div className="glass-card rounded-xl p-6">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-8 h-8 text-[#C5A052] animate-spin" />
        </div>
      </div>
    )
  }

  // Afficher le setup TOTP
  if (showTOTPSetup) {
    return (
      <div className="glass-card rounded-xl p-6">
        <TwoFactorSetup 
          onComplete={() => {
            setShowTOTPSetup(false)
            loadSecurityData()
          }}
          onSkip={() => setShowTOTPSetup(false)}
        />
      </div>
    )
  }

  // Afficher le setup Passkey
  if (showPasskeySetup) {
    return (
      <div className="glass-card rounded-xl p-6">
        <PasskeySetup 
          onComplete={() => {
            setShowPasskeySetup(false)
            loadSecurityData()
          }}
          onSkip={() => setShowPasskeySetup(false)}
        />
      </div>
    )
  }

  const hasTOTP = factors.length > 0
  const hasPasskeys = passkeys.length > 0
  const has2FA = hasTOTP || hasPasskeys

  return (
    <div className="space-y-6">
      {/* Carte principale - Statut global */}
      <div className="glass-card rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#C5A052]" />
            Sécurité du compte
          </h3>
        </div>

        {/* Statut 2FA global */}
        <div className={`p-4 rounded-lg mb-6 ${has2FA ? 'bg-green-500/10 border border-green-500/30' : 'bg-yellow-500/10 border border-yellow-500/30'}`}>
          <div className="flex items-center gap-3">
            {has2FA ? (
              <ShieldCheck className="w-8 h-8 text-green-400" />
            ) : (
              <ShieldOff className="w-8 h-8 text-yellow-400" />
            )}
            <div>
              <p className={`font-medium ${has2FA ? 'text-green-400' : 'text-yellow-400'}`}>
                {has2FA ? 'Authentification 2FA activée' : 'Authentification 2FA non configurée'}
              </p>
              <p className="text-white/50 text-sm">
                {has2FA 
                  ? `${factors.length + passkeys.length} méthode(s) configurée(s)`
                  : 'Activez la 2FA pour sécuriser votre compte'}
              </p>
            </div>
          </div>
        </div>

        {/* Méthodes configurées */}
        {has2FA && (
          <div className="mb-6">
            <h4 className="text-white/70 text-sm mb-3">Méthodes actives</h4>
            <div className="space-y-2">
              {/* Facteurs TOTP */}
              {factors.map(factor => (
                <div key={factor.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#C5A052]/20 flex items-center justify-center">
                      <Smartphone className="w-5 h-5 text-[#C5A052]" />
                    </div>
                    <div>
                      <p className="text-white text-sm">{factor.friendly_name || 'Application d\'authentification'}</p>
                      <p className="text-white/40 text-xs">
                        Code à 6 chiffres • Ajouté le {new Date(factor.created_at).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <button
                      onClick={() => disableMFA(factor.id)}
                      disabled={disabling === factor.id}
                      className="p-2 text-red-400/50 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      title="Supprimer"
                    >
                      {disabling === factor.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              ))}

              {/* Passkeys */}
              {passkeys.map(passkey => (
                <div key={passkey.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                      {passkey.device_name?.includes('Face') ? (
                        <ScanFace className="w-5 h-5 text-blue-400" />
                      ) : (
                        <Fingerprint className="w-5 h-5 text-blue-400" />
                      )}
                    </div>
                    <div>
                      <p className="text-white text-sm">{passkey.device_name}</p>
                      <p className="text-white/40 text-xs flex items-center gap-1">
                        Biométrie • Ajouté le {new Date(passkey.created_at).toLocaleDateString('fr-FR')}
                        {passkey.last_used_at && (
                          <>
                            <span className="mx-1">•</span>
                            <Clock className="w-3 h-3" />
                            Dernier usage: {new Date(passkey.last_used_at).toLocaleDateString('fr-FR')}
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <button
                      onClick={() => deletePasskey(passkey.id)}
                      disabled={disabling === passkey.id}
                      className="p-2 text-red-400/50 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      title="Supprimer"
                    >
                      {disabling === passkey.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Carte - Ajouter une méthode */}
      <div className="glass-card rounded-xl p-6">
        <h4 className="text-white font-medium mb-4">Ajouter une méthode d&apos;authentification</h4>
        
        <div className="grid gap-4 md:grid-cols-2">
          {/* Option Passkey/Biométrie */}
          <div className={`p-4 rounded-lg border transition-all ${
            isPlatformAuthAvailable 
              ? 'bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/30 hover:border-blue-500/50' 
              : 'bg-white/5 border-white/10 opacity-50'
          }`}>
            <div className="flex items-start gap-3 mb-3">
              <div className="w-12 h-12 rounded-lg bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                <Fingerprint className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h5 className="text-white font-medium flex items-center gap-2">
                  Biométrie
                  {isPlatformAuthAvailable && (
                    <span className="px-2 py-0.5 text-[10px] bg-green-500/20 text-green-400 rounded-full">
                      Recommandé
                    </span>
                  )}
                </h5>
                <p className="text-white/50 text-sm">
                  Face ID, Touch ID, empreinte digitale
                </p>
              </div>
            </div>
            <p className="text-white/40 text-xs mb-3">
              Utilisez l&apos;authentification intégrée de votre appareil. Rapide, sécurisé et sans application externe.
            </p>
            {isPlatformAuthAvailable ? (
              <button
                onClick={() => setShowPasskeySetup(true)}
                className="w-full py-2 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors text-sm flex items-center justify-center gap-2"
              >
                <Fingerprint className="w-4 h-4" />
                Configurer la biométrie
              </button>
            ) : (
              <p className="text-white/30 text-xs text-center py-2">
                Non disponible sur cet appareil
              </p>
            )}
          </div>

          {/* Option TOTP */}
          <div className="p-4 rounded-lg bg-white/5 border border-white/10 hover:border-white/20 transition-all">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-12 h-12 rounded-lg bg-[#C5A052]/20 flex items-center justify-center flex-shrink-0">
                <Key className="w-6 h-6 text-[#C5A052]" />
              </div>
              <div>
                <h5 className="text-white font-medium">Application 2FA</h5>
                <p className="text-white/50 text-sm">
                  Google Authenticator, Authy, etc.
                </p>
              </div>
            </div>
            <p className="text-white/40 text-xs mb-3">
              Générez des codes à 6 chiffres avec une application d&apos;authentification sur votre smartphone.
            </p>
            <button
              onClick={() => setShowTOTPSetup(true)}
              className="w-full py-2 bg-[#C5A052]/20 text-[#C5A052] rounded-lg hover:bg-[#C5A052]/30 transition-colors text-sm flex items-center justify-center gap-2"
            >
              <Key className="w-4 h-4" />
              Configurer l&apos;application
            </button>
          </div>
        </div>
      </div>

      {/* Aide - Apps d'authentification (seulement si pas de TOTP configuré) */}
      {!hasTOTP && (
        <div className="glass-card rounded-xl p-6">
          <h4 className="text-white font-medium mb-3 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#C5A052]" />
            Applications d&apos;authentification recommandées
          </h4>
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
      )}

      {/* Info sécurité */}
      <div className="p-4 bg-white/5 border border-white/10 rounded-lg">
        <p className="text-white/50 text-sm">
          <strong className="text-white">💡 Conseil sécurité :</strong> Nous recommandons de configurer au moins deux méthodes d&apos;authentification. Si vous perdez accès à l&apos;une, vous pourrez toujours utiliser l&apos;autre.
        </p>
      </div>
    </div>
  )
}

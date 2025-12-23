'use client'

import { useState, useEffect } from 'react'
import { 
  Shield, 
  ShieldCheck, 
  ShieldOff,
  Smartphone,
  ExternalLink,
  Loader2,
  AlertCircle,
  Trash2,
  Key,
  CheckCircle
} from 'lucide-react'
import { createClient } from '@/lib/supabase'
import TwoFactorSetup from './TwoFactorSetup'

interface Factor {
  id: string
  friendly_name?: string | null
  factor_type: string
  status: string
  created_at: string
}

export default function SecuritySettings() {
  const [loading, setLoading] = useState(true)
  const [factors, setFactors] = useState<Factor[]>([])
  const [showSetup, setShowSetup] = useState(false)
  const [disabling, setDisabling] = useState(false)

  useEffect(() => {
    loadFactors()
  }, [])

  const loadFactors = async () => {
    setLoading(true)
    const supabase = createClient()
    
    const { data } = await supabase.auth.mfa.listFactors()
    
    if (data?.totp) {
      setFactors(data.totp.filter(f => f.status === 'verified'))
    }
    
    setLoading(false)
  }

  const disableMFA = async (factorId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir désactiver l\'authentification à deux facteurs ?')) {
      return
    }

    setDisabling(true)
    
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.mfa.unenroll({ factorId })
      
      if (error) throw error
      
      await loadFactors()
    } catch (err) {
      console.error('Erreur désactivation 2FA:', err)
      alert('Erreur lors de la désactivation')
    } finally {
      setDisabling(false)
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

  if (showSetup) {
    return (
      <div className="glass-card rounded-xl p-6">
        <TwoFactorSetup 
          onComplete={() => {
            setShowSetup(false)
            loadFactors()
          }}
          onSkip={() => setShowSetup(false)}
        />
      </div>
    )
  }

  const has2FA = factors.length > 0

  return (
    <div className="glass-card rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#C5A052]" />
          Sécurité du compte
        </h3>
      </div>

      {/* Statut 2FA */}
      <div className={`p-4 rounded-lg mb-6 ${has2FA ? 'bg-green-500/10 border border-green-500/30' : 'bg-yellow-500/10 border border-yellow-500/30'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {has2FA ? (
              <ShieldCheck className="w-8 h-8 text-green-400" />
            ) : (
              <ShieldOff className="w-8 h-8 text-yellow-400" />
            )}
            <div>
              <p className={`font-medium ${has2FA ? 'text-green-400' : 'text-yellow-400'}`}>
                {has2FA ? 'Authentification 2FA activée' : 'Authentification 2FA désactivée'}
              </p>
              <p className="text-white/50 text-sm">
                {has2FA 
                  ? 'Votre compte est protégé par la double authentification'
                  : 'Activez la 2FA pour sécuriser votre compte'}
              </p>
            </div>
          </div>
          
          {has2FA ? (
            <button
              onClick={() => disableMFA(factors[0].id)}
              disabled={disabling}
              className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors text-sm flex items-center gap-2"
            >
              {disabling ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Désactiver
                </>
              )}
            </button>
          ) : (
            <button
              onClick={() => setShowSetup(true)}
              className="px-4 py-2 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors text-sm flex items-center gap-2 font-medium"
            >
              <Key className="w-4 h-4" />
              Activer le 2FA
            </button>
          )}
        </div>
      </div>

      {/* Facteurs actifs */}
      {has2FA && (
        <div className="mb-6">
          <h4 className="text-white/70 text-sm mb-3">Méthodes configurées</h4>
          <div className="space-y-2">
            {factors.map(factor => (
              <div key={factor.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <Smartphone className="w-5 h-5 text-[#C5A052]" />
                  <div>
                    <p className="text-white text-sm">{factor.friendly_name || 'Application d\'authentification'}</p>
                    <p className="text-white/40 text-xs">
                      Ajouté le {new Date(factor.created_at).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </div>
                <CheckCircle className="w-5 h-5 text-green-400" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Aide - Apps d'authentification */}
      {!has2FA && (
        <div className="bg-white/5 rounded-lg p-4">
          <h4 className="text-white font-medium mb-3 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#C5A052]" />
            Applications recommandées
          </h4>
          <p className="text-white/50 text-sm mb-4">
            Téléchargez une de ces applications sur votre smartphone :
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
      )}
    </div>
  )
}


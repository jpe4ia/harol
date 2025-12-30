'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Shield, Loader2, AlertCircle, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase'

interface TwoFactorVerifyProps {
  factorId: string
  onSuccess: () => void
  onCancel: () => void
}

export default function TwoFactorVerify({ factorId, onSuccess, onCancel }: TwoFactorVerifyProps) {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const verifyCode = async () => {
    if (code.length !== 6) {
      setError('Le code doit contenir 6 chiffres')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const supabase = createClient()
      
      // Créer un challenge
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId
      })

      if (challengeError) throw challengeError

      // Vérifier le code
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code
      })

      if (verifyError) throw verifyError

      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Code invalide')
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && code.length === 6) {
      verifyCode()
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
              <Shield className="w-8 h-8 text-[#C5A052]" />
            </div>
            <h2 className="text-xl font-serif text-white mb-2">
              Vérification en deux étapes
            </h2>
            <p className="text-white/50 text-sm">
              Entrez le code à 6 chiffres de votre application d&apos;authentification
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
              value={code}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '')
                setCode(value)
                setError(null)
              }}
              onKeyPress={handleKeyPress}
              placeholder="000000"
              autoFocus
              className="w-full bg-white/5 border border-white/10 rounded-lg py-4 px-6 text-white text-center text-3xl tracking-[0.5em] font-mono placeholder:text-white/20 focus:outline-none focus:border-[#C5A052]/50"
            />
          </div>

          <button
            onClick={verifyCode}
            disabled={loading || code.length !== 6}
            className="w-full py-3 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Vérifier'
            )}
          </button>

          <p className="text-white/40 text-xs text-center mt-4">
            Ouvrez Google Authenticator ou votre application 2FA pour obtenir le code
          </p>
        </div>
      </div>
    </div>
  )
}







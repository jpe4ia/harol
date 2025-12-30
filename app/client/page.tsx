'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Eye, EyeOff, Lock, Mail, AlertCircle, Loader2, Fingerprint, Shield } from 'lucide-react'
import { createClient } from '@/lib/supabase'
import TwoFactorVerify from '@/components/TwoFactorVerify'
import PasskeyVerify from '@/components/PasskeyVerify'

export default function ClientLogin() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get('redirect') || '/portail'
  const reason = searchParams.get('reason')
  
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // État pour le 2FA
  const [show2FA, setShow2FA] = useState(false)
  const [showPasskeyVerify, setShowPasskeyVerify] = useState(false)
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null)
  const [pendingRedirect, setPendingRedirect] = useState<string | null>(null)
  const [hasTOTP, setHasTOTP] = useState(false)
  const [hasPasskeys, setHasPasskeys] = useState(false)
  const [show2FAChoice, setShow2FAChoice] = useState(false)
  
  // Messages d'état
  const errorParam = searchParams.get('error')
  const statusMessage = 
    reason === 'timeout' 
      ? 'Vous avez été déconnecté pour inactivité. Veuillez vous reconnecter.'
      : errorParam === 'archived'
      ? 'Votre compte a été archivé. Veuillez contacter l\'administrateur.'
      : errorParam === 'suspended'
      ? 'Votre compte est suspendu. Veuillez contacter l\'administrateur.'
      : null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      const supabase = createClient()
      
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (authError) {
        if (authError.message.includes('Invalid login credentials')) {
          setError('Email ou mot de passe incorrect')
        } else if (authError.message.includes('Email not confirmed')) {
          setError('Veuillez confirmer votre email avant de vous connecter')
        } else {
          setError(authError.message)
        }
        setIsLoading(false)
        return
      }

      if (data.user) {
        // Vérifier le rôle et le statut pour rediriger
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, status')
          .eq('id', data.user.id)
          .single()

        // Vérifier si l'utilisateur est archivé ou suspendu
        if (profile?.status === 'archived') {
          await supabase.auth.signOut()
          setError('Votre compte a été archivé. Veuillez contacter l\'administrateur.')
          setIsLoading(false)
          return
        }

        if (profile?.status === 'suspended') {
          await supabase.auth.signOut()
          setError('Votre compte est suspendu. Veuillez contacter l\'administrateur.')
          setIsLoading(false)
          return
        }

        const targetRedirect = profile?.role === 'super_admin' || profile?.role === 'admin' 
          ? '/admin' 
          : redirectTo
        setPendingRedirect(targetRedirect)

        // Vérifier les méthodes 2FA disponibles
        const { data: factorsData } = await supabase.auth.mfa.listFactors()
        const verifiedTOTP = factorsData?.totp?.filter(f => f.status === 'verified') || []
        
        // Vérifier les passkeys
        let passkeyCount = 0
        try {
          const passkeyResponse = await fetch('/api/auth/passkey')
          const passkeyData = await passkeyResponse.json()
          passkeyCount = passkeyData.passkeyCount || 0
        } catch {
          // Ignorer les erreurs
        }

        const hasTOTPFactors = verifiedTOTP.length > 0
        const hasPasskeyFactors = passkeyCount > 0

        setHasTOTP(hasTOTPFactors)
        setHasPasskeys(hasPasskeyFactors)

        if (hasTOTPFactors && hasPasskeyFactors) {
          // Les deux méthodes sont disponibles - laisser choisir
          // Mais prioriser le passkey sur mobile
          const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent)
          if (isMobile) {
            // Sur mobile, essayer d'abord le passkey
            setMfaFactorId(verifiedTOTP[0].id)
            setShowPasskeyVerify(true)
          } else {
            // Sur desktop, afficher le choix
            setMfaFactorId(verifiedTOTP[0].id)
            setShow2FAChoice(true)
          }
        } else if (hasPasskeyFactors) {
          // Seulement passkey
          setShowPasskeyVerify(true)
        } else if (hasTOTPFactors) {
          // Seulement TOTP
          setMfaFactorId(verifiedTOTP[0].id)
          setShow2FA(true)
        } else {
          // Pas de 2FA - rediriger directement
          router.push(targetRedirect)
        }
        
        setIsLoading(false)
      }
    } catch {
      setError('Une erreur est survenue. Veuillez réessayer.')
      setIsLoading(false)
    }
  }

  const handle2FASuccess = () => {
    if (pendingRedirect) {
      router.push(pendingRedirect)
    }
  }

  const handle2FACancel = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    setShow2FA(false)
    setShowPasskeyVerify(false)
    setShow2FAChoice(false)
    setMfaFactorId(null)
    setPendingRedirect(null)
  }

  const handlePasskeyFallbackToTOTP = () => {
    setShowPasskeyVerify(false)
    setShow2FA(true)
  }

  // Afficher l'écran de choix de méthode 2FA
  if (show2FAChoice) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <div className="w-full max-w-md">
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
                Choisissez votre méthode d&apos;authentification
              </p>
            </div>

            <div className="space-y-3">
              {/* Option Passkey */}
              <button
                onClick={() => {
                  setShow2FAChoice(false)
                  setShowPasskeyVerify(true)
                }}
                className="w-full p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/30 rounded-xl hover:border-blue-500/50 transition-all flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-lg bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                  <Fingerprint className="w-6 h-6 text-blue-400" />
                </div>
                <div className="text-left">
                  <p className="text-white font-medium">Biométrie</p>
                  <p className="text-white/50 text-sm">Face ID, Touch ID, empreinte</p>
                </div>
              </button>

              {/* Option TOTP */}
              <button
                onClick={() => {
                  setShow2FAChoice(false)
                  setShow2FA(true)
                }}
                className="w-full p-4 bg-white/5 border border-white/10 rounded-xl hover:border-white/20 transition-all flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-lg bg-[#C5A052]/20 flex items-center justify-center flex-shrink-0">
                  <Shield className="w-6 h-6 text-[#C5A052]" />
                </div>
                <div className="text-left">
                  <p className="text-white font-medium">Code à 6 chiffres</p>
                  <p className="text-white/50 text-sm">Google Authenticator, etc.</p>
                </div>
              </button>
            </div>

            <button
              onClick={handle2FACancel}
              className="w-full mt-4 py-2 text-white/50 hover:text-white transition-colors text-sm"
            >
              Annuler
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Afficher l'écran de vérification Passkey
  if (showPasskeyVerify) {
    return (
      <PasskeyVerify
        onSuccess={handle2FASuccess}
        onCancel={handle2FACancel}
        onFallbackToTOTP={hasTOTP ? handlePasskeyFallbackToTOTP : undefined}
      />
    )
  }

  // Afficher l'écran de vérification TOTP
  if (show2FA && mfaFactorId) {
    return (
      <TwoFactorVerify
        factorId={mfaFactorId}
        onSuccess={handle2FASuccess}
        onCancel={handle2FACancel}
      />
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col safe-top safe-bottom">
      {/* Background gradient mobile */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#0a0a0a] via-[#111] to-[#0a0a0a] pointer-events-none" />
      <div className="fixed inset-0 opacity-30 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#C5A052]/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-[#C5A052]/5 rounded-full blur-3xl" />
      </div>
      
      {/* Header */}
      <header className="relative z-10 p-4 sm:p-6">
        <Link 
          href="/"
          className="inline-flex items-center gap-2 text-white/60 hover:text-[#C5A052] transition-colors touch-target"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm font-medium">Retour</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-6 sm:py-12">
        <div className="w-full max-w-md mx-auto">
          {/* Logo */}
          <div className="text-center mb-8 sm:mb-10">
            <Image
              src="/logo.png"
              alt="HAROL"
              width={200}
              height={67}
              className="mx-auto mb-4 sm:mb-6 w-[160px] sm:w-[200px] h-auto"
              priority
            />
            <h1 className="text-xl sm:text-2xl font-light text-white mb-2">Portail Actionnaire</h1>
            <p className="text-white/50 text-xs sm:text-sm px-4">
              Connectez-vous pour accéder à votre espace
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            {/* Status Message */}
            {statusMessage && (
              <div className={`flex items-start gap-3 p-3 sm:p-4 rounded-xl ${
                errorParam === 'archived' || errorParam === 'suspended'
                  ? 'bg-red-500/10 border border-red-500/30'
                  : 'bg-yellow-500/10 border border-yellow-500/30'
              }`}>
                <AlertCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                  errorParam === 'archived' || errorParam === 'suspended'
                    ? 'text-red-400'
                    : 'text-yellow-400'
                }`} />
                <p className={`text-sm ${
                  errorParam === 'archived' || errorParam === 'suspended'
                    ? 'text-red-400'
                    : 'text-yellow-400'
                }`}>{statusMessage}</p>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-3 p-3 sm:p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            {/* Form Card */}
            <div className="glass-card rounded-2xl p-5 sm:p-6 space-y-4 sm:space-y-5">
              {/* Email Field */}
              <div className="space-y-2">
                <label htmlFor="email" className="block text-sm text-white/70 font-medium">
                  Adresse email
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="votre@email.com"
                    required
                    disabled={isLoading}
                    autoComplete="email"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 sm:py-3 pl-12 pr-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50 focus:ring-2 focus:ring-[#C5A052]/20 transition-all disabled:opacity-50 text-base"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <label htmlFor="password" className="block text-sm text-white/70 font-medium">
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    disabled={isLoading}
                    autoComplete="current-password"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 sm:py-3 pl-12 pr-12 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50 focus:ring-2 focus:ring-[#C5A052]/20 transition-all disabled:opacity-50 text-base"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-white/40 hover:text-white/70 hover:bg-white/10 rounded-lg transition-all disabled:opacity-50 touch-target"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-[#C5A052] to-[#E5C882] text-black font-semibold py-3.5 sm:py-3 rounded-xl hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-base mt-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Connexion...</span>
                  </>
                ) : (
                  'Se connecter'
                )}
              </button>
            </div>
          </form>

          {/* Footer */}
          <div className="mt-6 sm:mt-8 text-center">
            <p className="text-white/40 text-xs sm:text-sm">
              Pas encore actionnaire ?{' '}
              <Link href="/#contact" className="text-[#C5A052] hover:underline font-medium">
                Contactez-nous
              </Link>
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 p-4 sm:p-6 text-center safe-bottom">
        <p className="text-white/30 text-xs">
          © {new Date().getFullYear()} HAROL. Tous droits réservés.
        </p>
      </footer>
    </div>
  )
}

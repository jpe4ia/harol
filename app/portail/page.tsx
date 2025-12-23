'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { 
  LogOut, 
  TrendingUp, 
  Wallet, 
  PieChart, 
  Bell, 
  Calendar,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Shield,
  LayoutDashboard,
  Settings,
  FileText,
  Download,
  ExternalLink
} from 'lucide-react'
import { createClient, Profile, MonthlyPerformance, Payout, OnboardingWorkflow } from '@/lib/supabase'
import { useAutoLogout } from '@/hooks/useAutoLogout'
import KycOnboarding from '@/components/KycOnboarding'
import SecuritySettings from '@/components/SecuritySettings'
import InvestorQuestionnaire from '@/components/InvestorQuestionnaire'
import EliminatedScreen from '@/components/EliminatedScreen'
import ShareholderAgreement from '@/components/ShareholderAgreement'
import TraderDashboard from '@/components/TraderDashboard'
import { BarChart3 } from 'lucide-react'

type TabType = 'dashboard' | 'trading' | 'documents' | 'security'

export default function PortailActionnaire() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [performances, setPerformances] = useState<MonthlyPerformance[]>([])
  const [payouts, setPayouts] = useState<Payout[]>([])
  const [loading, setLoading] = useState(true)
  const [showKyc, setShowKyc] = useState(false)
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  
  // États du workflow onboarding
  const [workflow, setWorkflow] = useState<OnboardingWorkflow | null>(null)
  const [showQuestionnaire, setShowQuestionnaire] = useState(false)
  const [showPacte, setShowPacte] = useState(false)
  const [showEliminated, setShowEliminated] = useState(false)
  const [eliminationReasons, setEliminationReasons] = useState<string[]>([])
  
  // Documents KYC
  const [kycDocuments, setKycDocuments] = useState<Array<{
    id: string
    document_type: string
    file_name: string
    signedUrl: string | null
    status: string
    created_at: string
  }>>([])
  const [loadingDocs, setLoadingDocs] = useState(false)

  // Déconnexion automatique après 5 minutes d'inactivité
  useAutoLogout()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const supabase = createClient()
    
    // Vérifier la session
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/client')
      return
    }

    // Charger le profil
    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileData) {
      setProfile(profileData)
      
      // Rediriger les admins vers le panel admin
      if (profileData.role === 'super_admin' || profileData.role === 'admin') {
        router.push('/admin')
        return
      }

      // Charger le workflow onboarding
      const { data: workflowData } = await supabase
        .from('onboarding_workflow')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (workflowData) {
        setWorkflow(workflowData)

        // Vérifier si éliminé au questionnaire
        if (workflowData.step_questionnaire === 'eliminated') {
          // Charger les raisons d'élimination
          const { data: questionnaireData } = await supabase
            .from('questionnaire_responses')
            .select('elimination_reasons')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single()
          
          if (questionnaireData?.elimination_reasons) {
            setEliminationReasons(questionnaireData.elimination_reasons)
          }
          setShowEliminated(true)
          setLoading(false)
          return
        }

        // Étape 1: Questionnaire non complété
        if (workflowData.step_questionnaire === 'pending') {
          setShowQuestionnaire(true)
          setLoading(false)
          return
        }

        // Étape 2: Pacte non signé
        if (workflowData.step_pacte === 'pending') {
          setShowPacte(true)
          setLoading(false)
          return
        }

        // Étape 3: KYC non commencé
        if (workflowData.step_kyc === 'pending') {
          setShowKyc(true)
          setLoading(false)
          return
        }

        // Étape 3bis: KYC uploadé mais en attente de validation
        if (workflowData.step_kyc === 'uploaded') {
          // Documents uploadés, en attente de validation admin
          // L'écran d'attente sera affiché via le kyc_status du profil
          setLoading(false)
          return
        }

        // Étape 3ter: KYC rejeté - permettre de réuploader
        if (workflowData.step_kyc === 'rejected') {
          setShowKyc(true)
          setLoading(false)
          return
        }

        // Étape 4: Validation finale
        if (workflowData.step_final !== 'approved') {
          // En attente de validation admin (toutes les étapes complétées)
          setLoading(false)
          return
        }
      } else {
        // Pas de workflow existant - le créer et afficher le questionnaire
        const { error: createError } = await supabase
          .from('onboarding_workflow')
          .insert({
            user_id: user.id,
            step_questionnaire: 'pending',
            step_pacte: 'pending',
            step_kyc: 'pending',
            step_final: 'pending'
          })

        if (createError) {
          console.error('Error creating workflow:', createError)
        }

        setShowQuestionnaire(true)
        setLoading(false)
        return
      }

      // Si on arrive ici, l'accès est validé
    }

    // Charger les performances mensuelles
    const { data: perfData } = await supabase
      .from('monthly_performance')
      .select('*')
      .order('year', { ascending: false })
      .order('month', { ascending: false })
      .limit(12)

    if (perfData) setPerformances(perfData)

    // Charger les payouts de l'utilisateur
    const { data: payoutData } = await supabase
      .from('payouts')
      .select('*')
      .eq('actionnaire_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10)

    if (payoutData) setPayouts(payoutData)

    setLoading(false)
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  // Calculs pour le dashboard
  const totalInvested = profile?.investment_amount || 0
  const sharesPercentage = (profile?.shares_percentage || 0) * 100
  const totalReturns = payouts
    .filter(p => p.status === 'paid')
    .reduce((sum, p) => sum + p.amount, 0)
  const pendingPayouts = payouts
    .filter(p => p.status === 'pending' || p.status === 'approved')
    .reduce((sum, p) => sum + p.amount, 0)

  // Performance YTD
  const currentYear = new Date().getFullYear()
  const ytdPerformance = performances
    .filter(p => p.year === currentYear)
    .reduce((sum, p) => sum + (p.return_percentage || 0), 0)

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-[#C5A052] border-t-transparent rounded-full animate-spin" />
          <p className="text-white/50">Chargement...</p>
        </div>
      </div>
    )
  }

  // Afficher l'écran d'élimination
  if (showEliminated) {
    return <EliminatedScreen reasons={eliminationReasons} />
  }

  // Afficher le questionnaire investisseur
  if (showQuestionnaire && profile) {
    return (
      <InvestorQuestionnaire
        profile={profile}
        onComplete={() => {
          setShowQuestionnaire(false)
          setShowPacte(true) // Passer à l'étape Pacte
        }}
        onEliminated={(reasons) => {
          setEliminationReasons(reasons)
          setShowQuestionnaire(false)
          setShowEliminated(true)
        }}
      />
    )
  }

  // Afficher le pacte d'actionnaires
  if (showPacte && profile) {
    return (
      <ShareholderAgreement
        profile={profile}
        onComplete={() => {
          setShowPacte(false)
          setShowKyc(true) // Passer à l'étape KYC
        }}
      />
    )
  }

  // Afficher l'onboarding KYC si non complété
  if (showKyc && profile) {
    return (
      <KycOnboarding 
        profile={profile} 
        onComplete={() => {
          setShowKyc(false)
          loadData() // Recharger les données après complétion
        }} 
      />
    )
  }

  // Écran d'attente de validation - affiché quand le parcours est complet mais en attente de validation admin
  const isWaitingForValidation = profile && (
    // Soit le KYC du profil est en attente
    profile.kyc_status === 'documents_uploaded' || 
    profile.kyc_status === 'under_review' ||
    // Soit le workflow indique que tout est fait mais pas encore validé
    (workflow && 
     workflow.step_questionnaire === 'completed' && 
     workflow.step_pacte === 'completed' && 
     (workflow.step_kyc === 'uploaded' || workflow.step_kyc === 'validated') && 
     workflow.step_final !== 'approved')
  )

  if (isWaitingForValidation) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-3 sm:p-4 safe-top safe-bottom">
        <div className="w-full max-w-md text-center mobile-container">
          <div className="flex justify-end mb-4 sm:mb-8">
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-xs sm:text-sm touch-target"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden xs:inline">Déconnexion</span>
            </button>
          </div>
          
          <Image
            src="/logo.png"
            alt="HAROL"
            width={160}
            height={53}
            className="mx-auto mb-5 sm:mb-8 w-[140px] sm:w-[200px] h-auto"
          />
          
          <div className="glass-card rounded-2xl p-5 sm:p-8">
            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-6 rounded-full bg-[#C5A052]/20 flex items-center justify-center">
              <Clock className="w-8 h-8 sm:w-10 sm:h-10 text-[#C5A052]" />
            </div>
            
            <h1 className="text-xl sm:text-2xl font-serif text-white mb-3 sm:mb-4">
              Dossier en validation
            </h1>
            
            <p className="text-white/60 text-sm sm:text-base mb-5 sm:mb-6 px-2">
              Notre équipe examine votre dossier.
            </p>

            {/* Résumé du parcours complété */}
            <div className="bg-white/5 rounded-xl p-3 sm:p-4 text-left mb-4 sm:mb-6">
              <p className="text-white/40 text-xs sm:text-sm mb-2 sm:mb-3">Votre parcours :</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-green-500 flex items-center justify-center text-white text-xs flex-shrink-0">✓</span>
                  <span className="text-green-400 text-xs sm:text-sm">Questionnaire investisseur</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-green-500 flex items-center justify-center text-white text-xs flex-shrink-0">✓</span>
                  <span className="text-green-400 text-xs sm:text-sm">Pacte d&apos;actionnaires</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-green-500 flex items-center justify-center text-white text-xs flex-shrink-0">✓</span>
                  <span className="text-green-400 text-xs sm:text-sm">Documents KYC</span>
                </div>
                <div className="flex items-center gap-2 mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-white/10">
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#C5A052] flex items-center justify-center animate-pulse flex-shrink-0">
                    <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-black" />
                  </span>
                  <span className="text-[#C5A052] text-xs sm:text-sm font-medium">Validation en cours...</span>
                </div>
              </div>
            </div>
            
            <div className="bg-white/5 rounded-xl p-3 sm:p-4 text-left mb-4 sm:mb-6">
              <p className="text-white/40 text-xs sm:text-sm mb-2">Prochaines étapes :</p>
              <ul className="space-y-1.5 sm:space-y-2 text-white/70 text-xs sm:text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-[#C5A052]">1.</span>
                  Vérification (24-48h)
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#C5A052]">2.</span>
                  Validation finale
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#C5A052]">3.</span>
                  Email de confirmation
                </li>
              </ul>
            </div>
            
            <p className="text-white/40 text-[10px] sm:text-xs">
              Vous recevrez un email dès validation.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // Écran de KYC rejeté
  if (profile && profile.kyc_status === 'rejected') {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="flex justify-end mb-8">
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-sm"
            >
              <LogOut className="w-4 h-4" />
              Se déconnecter
            </button>
          </div>
          
          <Image
            src="/logo.png"
            alt="HAROL"
            width={200}
            height={67}
            className="mx-auto mb-8"
          />
          
          <div className="glass-card rounded-xl p-8">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center">
              <Shield className="w-10 h-10 text-red-400" />
            </div>
            
            <h1 className="text-2xl font-serif text-white mb-4">
              Dossier non validé
            </h1>
            
            <p className="text-white/60 mb-6">
              Votre dossier de conformité n&apos;a pas pu être validé. Veuillez contacter notre équipe pour plus d&apos;informations.
            </p>
            
            <a 
              href="mailto:j.petin@harol.org"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors font-medium"
            >
              Contacter le support
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] safe-top safe-bottom">
      {/* Header - Mobile optimized */}
      <header className="sticky top-0 z-50 bg-[#0a0a0a]/95 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4">
          <div className="flex items-center justify-between">
            <Link href="/">
              <Image
                src="/logo.png"
                alt="HAROL"
                width={120}
                height={40}
                className="h-10 sm:h-14 md:h-20 w-auto"
              />
            </Link>
            
            <div className="flex items-center gap-2 sm:gap-4">
              <button className="relative p-2 text-white/50 hover:text-white transition-colors touch-target">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 sm:w-2 sm:h-2 bg-[#C5A052] rounded-full" />
              </button>
              
              <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-4 border-l border-white/10">
                <div className="text-right hidden md:block">
                  <p className="text-sm text-white">{profile?.full_name || 'Actionnaire'}</p>
                  <p className="text-xs text-white/50">{profile?.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 text-white/50 hover:text-red-400 transition-colors"
                  title="Déconnexion"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs Navigation */}
      <div className="border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <nav className="flex gap-1">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-3 text-sm transition-colors border-b-2 -mb-px ${
                activeTab === 'dashboard'
                  ? 'text-[#C5A052] border-[#C5A052]'
                  : 'text-white/50 border-transparent hover:text-white hover:border-white/20'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </button>
            {/* Onglet Trading pour les traders */}
            {profile?.role === 'trader' && (
              <button
                onClick={() => setActiveTab('trading')}
                className={`flex items-center gap-2 px-4 py-3 text-sm transition-colors border-b-2 -mb-px ${
                  activeTab === 'trading'
                    ? 'text-[#C5A052] border-[#C5A052]'
                    : 'text-white/50 border-transparent hover:text-white hover:border-white/20'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                Trading
              </button>
            )}
            <button
              onClick={async () => {
                setActiveTab('documents')
                // Charger les documents KYC
                if (kycDocuments.length === 0 && profile) {
                  setLoadingDocs(true)
                  try {
                    const res = await fetch(`/api/documents/kyc?userId=${profile.id}`)
                    const data = await res.json()
                    if (data.success) {
                      setKycDocuments(data.documents)
                    }
                  } catch (e) {
                    console.error('Error loading KYC docs:', e)
                  }
                  setLoadingDocs(false)
                }
              }}
              className={`flex items-center gap-2 px-4 py-3 text-sm transition-colors border-b-2 -mb-px ${
                activeTab === 'documents'
                  ? 'text-[#C5A052] border-[#C5A052]'
                  : 'text-white/50 border-transparent hover:text-white hover:border-white/20'
              }`}
            >
              <FileText className="w-4 h-4" />
              Mes Documents
            </button>
            <button
              onClick={() => setActiveTab('security')}
              className={`flex items-center gap-2 px-4 py-3 text-sm transition-colors border-b-2 -mb-px ${
                activeTab === 'security'
                  ? 'text-[#C5A052] border-[#C5A052]'
                  : 'text-white/50 border-transparent hover:text-white hover:border-white/20'
              }`}
            >
              <Shield className="w-4 h-4" />
              Sécurité
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Tab: Documents */}
        {activeTab === 'documents' && (
          <div>
            <div className="mb-8">
              <h1 className="text-2xl md:text-3xl font-light text-white mb-2">
                Mes Documents
              </h1>
              <p className="text-white/50">
                Retrouvez tous vos documents signés et validés
              </p>
            </div>
            
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {/* Questionnaire Investisseur */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-6 hover:border-[#C5A052]/30 transition-colors">
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-[#C5A052]/20 flex items-center justify-center">
                    <FileText className="w-6 h-6 text-[#C5A052]" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white font-semibold">Questionnaire Investisseur</h3>
                    <p className="text-white/50 text-sm">Formulaire de connaissance client</p>
                  </div>
                </div>
                <p className="text-white/40 text-xs mb-4">
                  Document signé électroniquement lors de votre inscription. 
                  Contient vos réponses au questionnaire d&apos;éligibilité.
                </p>
                <div className="flex gap-2">
                  <a
                    href={`/api/documents/generate-pdf?type=questionnaire&userId=${profile?.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[#C5A052]/20 text-[#C5A052] rounded-lg hover:bg-[#C5A052]/30 transition-colors text-sm"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Visualiser
                  </a>
                  <button
                    onClick={() => {
                      const link = document.createElement('a')
                      link.href = `/api/documents/generate-pdf?type=questionnaire&userId=${profile?.id}`
                      link.target = '_blank'
                      link.click()
                      setTimeout(() => window.print(), 1000)
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-white/10 text-white/70 rounded-lg hover:bg-white/20 transition-colors text-sm"
                    title="Ouvrir et imprimer en PDF"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Pacte d'Actionnaires */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-6 hover:border-[#C5A052]/30 transition-colors">
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-green-500/20 flex items-center justify-center">
                    <FileText className="w-6 h-6 text-green-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white font-semibold">Pacte d&apos;Actionnaires</h3>
                    <p className="text-white/50 text-sm">Contrat d&apos;engagement</p>
                  </div>
                </div>
                <p className="text-white/40 text-xs mb-4">
                  Pacte signé définissant vos droits et obligations en tant qu&apos;actionnaire HAROL. 
                  Document contractuel à valeur juridique.
                </p>
                <div className="flex gap-2">
                  <a
                    href={`/api/documents/generate-pdf?type=pacte&userId=${profile?.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors text-sm"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Visualiser
                  </a>
                  <button
                    onClick={() => {
                      const link = document.createElement('a')
                      link.href = `/api/documents/generate-pdf?type=pacte&userId=${profile?.id}`
                      link.target = '_blank'
                      link.click()
                      setTimeout(() => window.print(), 1000)
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-white/10 text-white/70 rounded-lg hover:bg-white/20 transition-colors text-sm"
                    title="Ouvrir et imprimer en PDF"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Attestation KYC */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-6 hover:border-[#C5A052]/30 transition-colors">
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center">
                    <Shield className="w-6 h-6 text-purple-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white font-semibold">Attestation KYC</h3>
                    <p className="text-white/50 text-sm">Certificat de conformité</p>
                  </div>
                </div>
                <p className="text-white/40 text-xs mb-4">
                  Attestation sur l&apos;honneur certifiant l&apos;exactitude des informations fournies 
                  et récapitulatif des documents de conformité.
                </p>
                <div className="flex gap-2">
                  <a
                    href={`/api/documents/generate-pdf?type=kyc&userId=${profile?.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-purple-500/20 text-purple-400 rounded-lg hover:bg-purple-500/30 transition-colors text-sm"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Visualiser
                  </a>
                  <button
                    onClick={() => {
                      const link = document.createElement('a')
                      link.href = `/api/documents/generate-pdf?type=kyc&userId=${profile?.id}`
                      link.target = '_blank'
                      link.click()
                      setTimeout(() => window.print(), 1000)
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-white/10 text-white/70 rounded-lg hover:bg-white/20 transition-colors text-sm"
                    title="Ouvrir et imprimer en PDF"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Documents KYC uploadés */}
            <div className="mt-6">
              <h2 className="text-lg font-semibold text-white mb-4">Pièces justificatives</h2>
              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                {loadingDocs ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="w-6 h-6 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : kycDocuments.length > 0 ? (
                  <div className="space-y-2">
                    {kycDocuments.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                        <div className="flex items-center gap-3">
                          <FileText className="w-4 h-4 text-blue-400" />
                          <div>
                            <p className="text-white text-sm">
                              {doc.document_type === 'identity_card' ? 'Pièce d\'identité' :
                               doc.document_type === 'proof_of_address' ? 'Justificatif de domicile' :
                               doc.document_type === 'rib' ? 'RIB' : doc.document_type}
                            </p>
                            <p className="text-white/40 text-xs">{doc.file_name}</p>
                          </div>
                        </div>
                        {doc.signedUrl && (
                          <a
                            href={doc.signedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors"
                            title="Télécharger"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-white/40 text-xs mb-4">
                    Vos documents d&apos;identité, justificatif de domicile et RIB sont archivés de manière sécurisée. 
                    Contactez-nous pour toute modification.
                  </p>
                )}
                
                <div className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 text-blue-400 rounded-lg text-sm mt-4">
                  <Shield className="w-4 h-4" />
                  Documents sécurisés
                </div>
              </div>
            </div>

            {/* Info supplémentaire */}
            <div className="mt-8 p-4 bg-white/5 border border-white/10 rounded-lg">
              <p className="text-white/50 text-sm">
                <strong className="text-white">💡 Astuce :</strong> Pour sauvegarder un document en PDF, 
                cliquez sur &quot;Visualiser&quot; puis utilisez <kbd className="px-2 py-0.5 bg-white/10 rounded text-xs">Ctrl+P</kbd> (ou <kbd className="px-2 py-0.5 bg-white/10 rounded text-xs">Cmd+P</kbd> sur Mac) 
                et sélectionnez &quot;Enregistrer en PDF&quot;.
              </p>
            </div>
          </div>
        )}

        {/* Tab: Trading (pour les traders) */}
        {activeTab === 'trading' && profile?.role === 'trader' && (
          <TraderDashboard profile={profile} />
        )}

        {/* Tab: Security */}
        {activeTab === 'security' && (
          <div>
            <div className="mb-8">
              <h1 className="text-2xl md:text-3xl font-light text-white mb-2">
                Paramètres de sécurité
              </h1>
              <p className="text-white/50">
                Protégez votre compte avec l&apos;authentification à deux facteurs
              </p>
            </div>
            <div className="max-w-2xl">
              <SecuritySettings />
            </div>
          </div>
        )}

        {/* Tab: Dashboard */}
        {activeTab === 'dashboard' && (
          <>
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-light text-white mb-2">
            Bienvenue, <span className="text-[#C5A052]">{profile?.full_name?.split(' ')[0] || 'Actionnaire'}</span>
          </h1>
          <p className="text-white/50">
            Voici un aperçu de votre investissement chez HAROL
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Investissement */}
          <div className="glass-card rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-[#C5A052]/10 rounded-lg">
                <Wallet className="w-5 h-5 text-[#C5A052]" />
              </div>
              <span className="text-xs text-white/40">Capital investi</span>
            </div>
            <p className="text-2xl font-semibold text-white">
              {totalInvested.toLocaleString('fr-FR')} €
            </p>
            <p className="text-sm text-white/50 mt-1">
              {sharesPercentage.toFixed(2)}% des parts
            </p>
          </div>

          {/* Performance YTD */}
          <div className="glass-card rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <TrendingUp className="w-5 h-5 text-green-400" />
              </div>
              <span className="text-xs text-white/40">Performance YTD</span>
            </div>
            <div className="flex items-baseline gap-2">
              <p className={`text-2xl font-semibold ${ytdPerformance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {ytdPerformance >= 0 ? '+' : ''}{ytdPerformance.toFixed(2)}%
              </p>
              {ytdPerformance >= 0 ? (
                <ArrowUpRight className="w-4 h-4 text-green-400" />
              ) : (
                <ArrowDownRight className="w-4 h-4 text-red-400" />
              )}
            </div>
            <p className="text-sm text-white/50 mt-1">
              Depuis janvier {currentYear}
            </p>
          </div>

          {/* Revenus perçus */}
          <div className="glass-card rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <PieChart className="w-5 h-5 text-blue-400" />
              </div>
              <span className="text-xs text-white/40">Revenus perçus</span>
            </div>
            <p className="text-2xl font-semibold text-white">
              {totalReturns.toLocaleString('fr-FR')} €
            </p>
            <p className="text-sm text-white/50 mt-1">
              Total des distributions
            </p>
          </div>

          {/* En attente */}
          <div className="glass-card rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-yellow-500/10 rounded-lg">
                <Clock className="w-5 h-5 text-yellow-400" />
              </div>
              <span className="text-xs text-white/40">En attente</span>
            </div>
            <p className="text-2xl font-semibold text-white">
              {pendingPayouts.toLocaleString('fr-FR')} €
            </p>
            <p className="text-sm text-white/50 mt-1">
              Distribution à venir
            </p>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Performance Chart */}
          <div className="lg:col-span-2 glass-card rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white">Performance Mensuelle</h2>
              <select className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-[#C5A052]/50">
                <option value="2024">2024</option>
                <option value="2025">2025</option>
              </select>
            </div>
            
            {performances.length > 0 ? (
              <div className="h-64 flex items-end gap-2">
                {performances.slice(0, 12).reverse().map((perf, index) => {
                  const maxReturn = Math.max(...performances.map(p => Math.abs(p.return_percentage || 0)), 10)
                  const height = Math.abs(perf.return_percentage || 0) / maxReturn * 100
                  const isPositive = (perf.return_percentage || 0) >= 0
                  
                  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc']
                  
                  return (
                    <div key={index} className="flex-1 flex flex-col items-center gap-2">
                      <div className="w-full h-48 flex items-end justify-center">
                        <div 
                          className={`w-full max-w-8 rounded-t transition-all duration-500 ${
                            isPositive ? 'bg-green-500/80' : 'bg-red-500/80'
                          }`}
                          style={{ height: `${Math.max(height, 5)}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-white/40">{months[perf.month - 1]}</span>
                      <span className={`text-xs ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                        {isPositive ? '+' : ''}{(perf.return_percentage || 0).toFixed(1)}%
                      </span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-white/40">
                <div className="text-center">
                  <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p>Données de performance à venir</p>
                </div>
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="glass-card rounded-xl p-6">
            <h2 className="text-lg font-semibold text-white mb-6">Activité Récente</h2>
            
            {payouts.length > 0 ? (
              <div className="space-y-4">
                {payouts.slice(0, 5).map((payout) => (
                  <div key={payout.id} className="flex items-center gap-4 p-3 bg-white/5 rounded-lg">
                    <div className={`p-2 rounded-lg ${
                      payout.status === 'paid' ? 'bg-green-500/10' :
                      payout.status === 'approved' ? 'bg-blue-500/10' :
                      payout.status === 'pending' ? 'bg-yellow-500/10' :
                      'bg-red-500/10'
                    }`}>
                      <Wallet className={`w-4 h-4 ${
                        payout.status === 'paid' ? 'text-green-400' :
                        payout.status === 'approved' ? 'text-blue-400' :
                        payout.status === 'pending' ? 'text-yellow-400' :
                        'text-red-400'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">
                        {payout.payout_type === 'dividend' ? 'Dividende' :
                         payout.payout_type === 'withdrawal' ? 'Retrait' : 'Bonus'}
                      </p>
                      <p className="text-xs text-white/40">
                        {new Date(payout.created_at).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-white">
                        {payout.amount.toLocaleString('fr-FR')} €
                      </p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                        payout.status === 'paid' ? 'bg-green-500/20 text-green-400' :
                        payout.status === 'approved' ? 'bg-blue-500/20 text-blue-400' :
                        payout.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-red-500/20 text-red-400'
                      }`}>
                        {payout.status === 'paid' ? 'Payé' :
                         payout.status === 'approved' ? 'Approuvé' :
                         payout.status === 'pending' ? 'En attente' : 'Annulé'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-white/40">
                <div className="text-center">
                  <Calendar className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p>Aucune activité pour le moment</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info Section */}
        <div className="mt-8 glass-card rounded-xl p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-[#C5A052]/10 rounded-lg">
              <Shield className="w-6 h-6 text-[#C5A052]" />
            </div>
            <div className="flex-1">
              <h3 className="text-white font-semibold mb-2">Informations sur votre investissement</h3>
              <p className="text-white/50 text-sm leading-relaxed">
                Votre capital est géré par notre équipe de traders professionnels utilisant des stratégies 
                quantitatives sur les marchés futures. Les distributions sont effectuées trimestriellement 
                en fonction des performances réalisées. Pour toute question, n&apos;hésitez pas à contacter 
                notre équipe.
              </p>
            </div>
            <Link 
              href="/#contact"
              className="flex items-center gap-2 text-[#C5A052] text-sm hover:underline whitespace-nowrap"
            >
              Nous contacter
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
          </>
        )}
      </main>
    </div>
  )
}


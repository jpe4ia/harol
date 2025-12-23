'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { 
  ChevronRight, 
  ChevronLeft, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  Shield,
  FileText,
  User,
  Wallet,
  TrendingUp,
  Bot,
  Scale,
  LogOut,
  Loader2
} from 'lucide-react'
import { createClient, Profile } from '@/lib/supabase'

interface InvestorQuestionnaireProps {
  profile: Profile
  onComplete: () => void
  onEliminated: (reasons: string[]) => void
}

// Types pour les réponses
interface QuestionnaireData {
  // Section 1 - Identification & Risques
  has_read_risks: boolean
  
  // Section 2 - Situation financière
  annual_income: string
  financial_patrimony: string
  patrimony_share: string
  funds_not_essential: boolean
  
  // Section 3 - Expérience
  investment_experience: string[]
  investment_seniority: string
  experienced_30_loss: boolean | null
  
  // Section 4 - Compréhension risques
  understands_leverage: boolean
  understands_scalping_losses: boolean
  understands_drawdowns: boolean
  understands_rapid_loss: boolean
  understands_past_performance: boolean
  futures_risk_answer: string
  
  // Section 5 - Trading algo
  accepts_algo_trading: boolean
  accepts_spread_strategies: boolean
  understands_technical_risks: boolean
  
  // Section 6 - Décharge
  accepts_no_capital_guarantee: boolean
  accepts_no_performance_promise: boolean
  accepts_potential_total_loss: boolean
  accepts_obligation_moyens: boolean
  accepts_no_financial_advice: boolean
  accepts_irrevocably: boolean
  
  // Section 7 - Statut
  understands_shareholder_status: boolean
  understands_prop_trading: boolean
  
  // Section 9 - AML
  funds_lawful_origin: boolean
  
  // Section 8 - Signature
  signature_name: string
  signature_confirmed: boolean
}

const initialData: QuestionnaireData = {
  has_read_risks: false,
  annual_income: '',
  financial_patrimony: '',
  patrimony_share: '',
  funds_not_essential: false,
  investment_experience: [],
  investment_seniority: '',
  experienced_30_loss: null,
  understands_leverage: false,
  understands_scalping_losses: false,
  understands_drawdowns: false,
  understands_rapid_loss: false,
  understands_past_performance: false,
  futures_risk_answer: '',
  accepts_algo_trading: false,
  accepts_spread_strategies: false,
  understands_technical_risks: false,
  accepts_no_capital_guarantee: false,
  accepts_no_performance_promise: false,
  accepts_potential_total_loss: false,
  accepts_obligation_moyens: false,
  accepts_no_financial_advice: false,
  accepts_irrevocably: false,
  understands_shareholder_status: false,
  understands_prop_trading: false,
  funds_lawful_origin: false,
  signature_name: '',
  signature_confirmed: false
}

export default function InvestorQuestionnaire({ profile, onComplete, onEliminated }: InvestorQuestionnaireProps) {
  const router = useRouter()
  const [currentSection, setCurrentSection] = useState(1)
  const [data, setData] = useState<QuestionnaireData>(initialData)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const totalSections = 8

  const sections = [
    { id: 1, title: 'Identification', icon: User },
    { id: 2, title: 'Situation Financière', icon: Wallet },
    { id: 3, title: 'Expérience Marchés', icon: TrendingUp },
    { id: 4, title: 'Compréhension Risques', icon: AlertTriangle },
    { id: 5, title: 'Trading Algorithmique', icon: Bot },
    { id: 6, title: 'Décharge & Garanties', icon: Scale },
    { id: 7, title: 'Statut Investisseur', icon: Shield },
    { id: 8, title: 'Signature', icon: FileText },
  ]

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  // Vérifier les critères d'élimination
  const checkEliminationCriteria = (): string[] => {
    const reasons: string[] = []

    // 0. Lecture des risques
    if (!data.has_read_risks) {
      reasons.push('Non-lecture des avertissements sur les risques')
    }

    // 1. Dépendance financière
    if (!data.funds_not_essential) {
      reasons.push('Les fonds sont nécessaires aux besoins courants')
    }

    // 2. Part excessive du patrimoine
    if (data.patrimony_share === '>50%') {
      reasons.push('Part du patrimoine investie supérieure à 50%')
    }

    // 3. Compréhension risque Futures
    if (data.futures_risk_answer === 'dont_know') {
      reasons.push('Incompréhension des risques liés aux Futures')
    }

    // 4. Acceptation perte en capital
    if (!data.accepts_potential_total_loss) {
      reasons.push('Non-acceptation du risque de perte en capital')
    }

    // 5. Absence de garantie
    if (!data.accepts_no_capital_guarantee || !data.accepts_no_performance_promise) {
      reasons.push('Non-acceptation de l\'absence de garantie')
    }

    // 6. Trading algorithmique
    if (!data.accepts_algo_trading) {
      reasons.push('Non-acceptation du trading algorithmique')
    }

    // 7. Statut juridique
    if (!data.understands_shareholder_status) {
      reasons.push('Incompréhension du statut d\'actionnaire')
    }

    // 8. Conseil financier
    if (!data.accepts_no_financial_advice) {
      reasons.push('Non-acceptation de l\'absence de conseil financier personnalisé')
    }

    // 9. Origine des fonds
    if (!data.funds_lawful_origin) {
      reasons.push('Origine des fonds non confirmée comme licite')
    }

    // 10. Validation finale
    if (!data.signature_confirmed) {
      reasons.push('Validation finale non confirmée')
    }

    return reasons
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    setError(null)

    const eliminationReasons = checkEliminationCriteria()
    const isEligible = eliminationReasons.length === 0
    const hasWarning = data.patrimony_share === '25-50%'

    try {
      const supabase = createClient()

      // Créer ou récupérer le workflow
      let { data: workflow } = await supabase
        .from('onboarding_workflow')
        .select('id')
        .eq('user_id', profile.id)
        .single()

      if (!workflow) {
        const { data: newWorkflow, error: workflowError } = await supabase
          .from('onboarding_workflow')
          .insert({ user_id: profile.id })
          .select('id')
          .single()

        if (workflowError) throw workflowError
        workflow = newWorkflow
      }

      // Enregistrer les réponses
      const { error: responseError } = await supabase
        .from('questionnaire_responses')
        .insert({
          user_id: profile.id,
          workflow_id: workflow.id,
          questionnaire_version: '1.0',
          identity_confirmed: true,
          has_read_risks: data.has_read_risks,
          annual_income: data.annual_income,
          financial_patrimony: data.financial_patrimony,
          patrimony_share: data.patrimony_share,
          funds_not_essential: data.funds_not_essential,
          investment_experience: data.investment_experience,
          investment_seniority: data.investment_seniority,
          experienced_30_loss: data.experienced_30_loss,
          understands_leverage: data.understands_leverage,
          understands_scalping_losses: data.understands_scalping_losses,
          understands_drawdowns: data.understands_drawdowns,
          understands_rapid_loss: data.understands_rapid_loss,
          understands_past_performance: data.understands_past_performance,
          futures_risk_answer: data.futures_risk_answer,
          accepts_algo_trading: data.accepts_algo_trading,
          accepts_spread_strategies: data.accepts_spread_strategies,
          understands_technical_risks: data.understands_technical_risks,
          accepts_no_capital_guarantee: data.accepts_no_capital_guarantee,
          accepts_no_performance_promise: data.accepts_no_performance_promise,
          accepts_potential_total_loss: data.accepts_potential_total_loss,
          accepts_obligation_moyens: data.accepts_obligation_moyens,
          accepts_no_financial_advice: data.accepts_no_financial_advice,
          accepts_irrevocably: data.accepts_irrevocably,
          understands_shareholder_status: data.understands_shareholder_status,
          understands_prop_trading: data.understands_prop_trading,
          funds_lawful_origin: data.funds_lawful_origin,
          signature_name: data.signature_name,
          signature_date: new Date().toISOString().split('T')[0],
          signature_confirmed: data.signature_confirmed,
          ip_address: null, // Sera rempli côté serveur si besoin
          user_agent: navigator.userAgent,
          is_eligible: isEligible,
          elimination_reasons: eliminationReasons,
          has_warning: hasWarning
        })

      if (responseError) throw responseError

      // Mettre à jour le workflow
      const { error: updateError } = await supabase
        .from('onboarding_workflow')
        .update({
          step_questionnaire: isEligible ? 'completed' : 'eliminated',
          questionnaire_completed_at: new Date().toISOString(),
          rejection_reason: isEligible ? null : eliminationReasons.join('; '),
          rejection_step: isEligible ? null : 'questionnaire',
          updated_at: new Date().toISOString()
        })
        .eq('id', workflow.id)

      if (updateError) throw updateError

      // Logger l'action
      await supabase
        .from('workflow_audit_log')
        .insert({
          workflow_id: workflow.id,
          user_id: profile.id,
          action: isEligible ? 'questionnaire_submitted' : 'questionnaire_eliminated',
          step: 'questionnaire',
          details: {
            is_eligible: isEligible,
            elimination_reasons: eliminationReasons,
            has_warning: hasWarning,
            version: '1.0'
          }
        })

      if (isEligible) {
        onComplete()
      } else {
        onEliminated(eliminationReasons)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l\'enregistrement')
    } finally {
      setSubmitting(false)
    }
  }

  const canProceed = (): boolean => {
    switch (currentSection) {
      case 1:
        return data.has_read_risks // L'utilisateur doit confirmer avoir lu les risques
      case 2:
        return data.annual_income !== '' && data.financial_patrimony !== '' && data.patrimony_share !== ''
      case 3:
        return data.investment_seniority !== ''
      case 4:
        return data.futures_risk_answer !== ''
      case 5:
        return true
      case 6:
        return true
      case 7:
        return true
      case 8:
        return data.signature_name.trim() !== '' && data.signature_confirmed
      default:
        return false
    }
  }

  const renderSection = () => {
    switch (currentSection) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-green-400 font-medium">Identité vérifiée</p>
                <p className="text-white/60 text-sm mt-1">
                  Vos informations d&apos;identification ont été enregistrées lors de votre inscription.
                </p>
              </div>
            </div>

            <div className="bg-white/5 rounded-lg p-4 space-y-3">
              <div className="flex justify-between">
                <span className="text-white/50">Nom complet</span>
                <span className="text-white">{profile.full_name || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Email</span>
                <span className="text-white">{profile.email}</span>
              </div>
            </div>

            {/* Avertissement sur les risques - OBLIGATOIRE */}
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-5">
              <div className="flex items-start gap-3 mb-4">
                <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0" />
                <div>
                  <h4 className="text-red-400 font-semibold">Avertissement sur les Risques</h4>
                  <p className="text-white/60 text-sm mt-1">
                    Avant de poursuivre, vous devez lire et comprendre l&apos;avertissement complet sur les risques liés à notre activité.
                  </p>
                </div>
              </div>
              <Link 
                href="/risques" 
                target="_blank"
                className="inline-flex items-center gap-2 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors text-sm mb-4"
              >
                <FileText className="w-4 h-4" />
                Lire l&apos;avertissement sur les risques →
              </Link>
              <label className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
                data.has_read_risks 
                  ? 'bg-green-500/20 border border-green-500/50' 
                  : 'bg-white/5 border border-white/10 hover:border-white/30'
              }`}>
                <input
                  type="checkbox"
                  checked={data.has_read_risks}
                  onChange={(e) => setData({ ...data, has_read_risks: e.target.checked })}
                  className="mt-0.5 w-5 h-5 rounded border-white/30 bg-white/10 text-green-500 focus:ring-green-500"
                />
                <span className="text-white/80 text-sm">
                  <strong className="text-white">J&apos;ai lu et compris les risques</strong> liés à l&apos;activité de HAROL, notamment le risque élevé de perte en capital, l&apos;absence de garantie et l&apos;utilisation du trading algorithmique.
                  <span className="text-red-400 ml-1">* (obligatoire)</span>
                </span>
              </label>
            </div>

            <div className="bg-[#C5A052]/10 border border-[#C5A052]/30 rounded-lg p-4">
              <p className="text-[#C5A052] text-sm">
                <strong>Documents requis :</strong> Pièce d&apos;identité, justificatif de domicile et RIB seront demandés à l&apos;étape KYC.
              </p>
            </div>
          </div>
        )

      case 2:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-white mb-3">Revenus annuels nets :</label>
              <div className="grid grid-cols-2 gap-3">
                {['<30k', '30-60k', '60-100k', '>100k'].map((value) => (
                  <button
                    key={value}
                    onClick={() => setData({ ...data, annual_income: value })}
                    className={`p-3 rounded-lg border transition-colors ${
                      data.annual_income === value
                        ? 'bg-[#C5A052]/20 border-[#C5A052] text-[#C5A052]'
                        : 'bg-white/5 border-white/10 text-white/70 hover:border-white/30'
                    }`}
                  >
                    {value === '<30k' ? '< 30 k€' :
                     value === '30-60k' ? '30 – 60 k€' :
                     value === '60-100k' ? '60 – 100 k€' : '> 100 k€'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white mb-3">Patrimoine financier estimé :</label>
              <div className="grid grid-cols-2 gap-3">
                {['<50k', '50-150k', '150-500k', '>500k'].map((value) => (
                  <button
                    key={value}
                    onClick={() => setData({ ...data, financial_patrimony: value })}
                    className={`p-3 rounded-lg border transition-colors ${
                      data.financial_patrimony === value
                        ? 'bg-[#C5A052]/20 border-[#C5A052] text-[#C5A052]'
                        : 'bg-white/5 border-white/10 text-white/70 hover:border-white/30'
                    }`}
                  >
                    {value === '<50k' ? '< 50 k€' :
                     value === '50-150k' ? '50 – 150 k€' :
                     value === '150-500k' ? '150 – 500 k€' : '> 500 k€'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white mb-3">Part du patrimoine investie chez HAROL :</label>
              <div className="grid grid-cols-2 gap-3">
                {['<10%', '10-25%', '25-50%', '>50%'].map((value) => (
                  <button
                    key={value}
                    onClick={() => setData({ ...data, patrimony_share: value })}
                    className={`p-3 rounded-lg border transition-colors ${
                      data.patrimony_share === value
                        ? value === '>50%' 
                          ? 'bg-red-500/20 border-red-500 text-red-400'
                          : value === '25-50%'
                          ? 'bg-yellow-500/20 border-yellow-500 text-yellow-400'
                          : 'bg-[#C5A052]/20 border-[#C5A052] text-[#C5A052]'
                        : 'bg-white/5 border-white/10 text-white/70 hover:border-white/30'
                    }`}
                  >
                    {value}
                    {value === '>50%' && <span className="block text-xs mt-1">⚠️ Éliminatoire</span>}
                  </button>
                ))}
              </div>
            </div>

            <label className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
              data.funds_not_essential 
                ? 'bg-[#C5A052]/20 border border-[#C5A052]' 
                : 'bg-white/5 border border-white/10 hover:border-white/30'
            }`}>
              <input
                type="checkbox"
                checked={data.funds_not_essential}
                onChange={(e) => setData({ ...data, funds_not_essential: e.target.checked })}
                className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-[#C5A052] focus:ring-[#C5A052]"
              />
              <span className="text-white/80 text-sm">
                Je confirme que les fonds investis ne sont pas nécessaires à mes besoins courants, familiaux ou professionnels.
                <span className="text-red-400 ml-1">*</span>
              </span>
            </label>
          </div>
        )

      case 3:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-white mb-3">Avez-vous déjà investi sur :</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'actions', label: 'Actions' },
                  { value: 'etf', label: 'ETF' },
                  { value: 'options', label: 'Options' },
                  { value: 'futures', label: 'Futures' },
                  { value: 'crypto', label: 'Crypto-actifs' },
                  { value: 'aucun', label: 'Aucun' }
                ].map((item) => (
                  <button
                    key={item.value}
                    onClick={() => {
                      if (item.value === 'aucun') {
                        setData({ ...data, investment_experience: ['aucun'] })
                      } else {
                        const newExp = data.investment_experience.includes(item.value)
                          ? data.investment_experience.filter(e => e !== item.value)
                          : [...data.investment_experience.filter(e => e !== 'aucun'), item.value]
                        setData({ ...data, investment_experience: newExp })
                      }
                    }}
                    className={`p-3 rounded-lg border transition-colors ${
                      data.investment_experience.includes(item.value)
                        ? 'bg-[#C5A052]/20 border-[#C5A052] text-[#C5A052]'
                        : 'bg-white/5 border-white/10 text-white/70 hover:border-white/30'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white mb-3">Ancienneté d&apos;investissement :</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: '<1an', label: 'Moins de 1 an' },
                  { value: '1-3ans', label: '1 à 3 ans' },
                  { value: '3-5ans', label: '3 à 5 ans' },
                  { value: '>5ans', label: 'Plus de 5 ans' }
                ].map((item) => (
                  <button
                    key={item.value}
                    onClick={() => setData({ ...data, investment_seniority: item.value })}
                    className={`p-3 rounded-lg border transition-colors ${
                      data.investment_seniority === item.value
                        ? 'bg-[#C5A052]/20 border-[#C5A052] text-[#C5A052]'
                        : 'bg-white/5 border-white/10 text-white/70 hover:border-white/30'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white mb-3">Avez-vous déjà subi une perte supérieure à 30% sur un investissement ?</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setData({ ...data, experienced_30_loss: true })}
                  className={`p-3 rounded-lg border transition-colors ${
                    data.experienced_30_loss === true
                      ? 'bg-[#C5A052]/20 border-[#C5A052] text-[#C5A052]'
                      : 'bg-white/5 border-white/10 text-white/70 hover:border-white/30'
                  }`}
                >
                  Oui
                </button>
                <button
                  onClick={() => setData({ ...data, experienced_30_loss: false })}
                  className={`p-3 rounded-lg border transition-colors ${
                    data.experienced_30_loss === false
                      ? 'bg-[#C5A052]/20 border-[#C5A052] text-[#C5A052]'
                      : 'bg-white/5 border-white/10 text-white/70 hover:border-white/30'
                  }`}
                >
                  Non
                </button>
              </div>
            </div>
          </div>
        )

      case 4:
        return (
          <div className="space-y-6">
            <p className="text-white/60 text-sm">
              Veuillez confirmer votre compréhension des risques liés aux Futures US et au trading :
            </p>

            {[
              { key: 'understands_leverage', text: 'Je comprends que les contrats Futures US (NQ, MNQ, spread) sont des instruments à effet de levier élevé' },
              { key: 'understands_scalping_losses', text: 'Je comprends que le scalping contrarien peut entraîner des séries de pertes consécutives' },
              { key: 'understands_drawdowns', text: 'Je comprends que des drawdowns rapides et significatifs peuvent survenir' },
              { key: 'understands_rapid_loss', text: 'Je comprends qu\'une perte importante peut se produire en quelques jours' },
              { key: 'understands_past_performance', text: 'Je comprends que les performances passées ne préjugent pas des performances futures' },
            ].map((item) => (
              <label
                key={item.key}
                className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
                  data[item.key as keyof QuestionnaireData]
                    ? 'bg-[#C5A052]/20 border border-[#C5A052]'
                    : 'bg-white/5 border border-white/10 hover:border-white/30'
                }`}
              >
                <input
                  type="checkbox"
                  checked={data[item.key as keyof QuestionnaireData] as boolean}
                  onChange={(e) => setData({ ...data, [item.key]: e.target.checked })}
                  className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-[#C5A052] focus:ring-[#C5A052]"
                />
                <span className="text-white/80 text-sm">{item.text}</span>
              </label>
            ))}

            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mt-6">
              <p className="text-red-400 font-medium mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Question éliminatoire
              </p>
              <p className="text-white mb-4">
                Que se passe-t-il si le marché évolue brutalement contre une position sur Futures ?
              </p>
              <div className="space-y-2">
                {[
                  { value: 'loss_important', label: 'La perte peut être très importante et rapide', ok: true },
                  { value: 'capital_reduced', label: 'Le capital peut être fortement réduit', ok: true },
                  { value: 'dont_know', label: 'Je ne sais pas', ok: false },
                ].map((item) => (
                  <button
                    key={item.value}
                    onClick={() => setData({ ...data, futures_risk_answer: item.value })}
                    className={`w-full p-3 rounded-lg border text-left transition-colors ${
                      data.futures_risk_answer === item.value
                        ? item.ok
                          ? 'bg-green-500/20 border-green-500 text-green-400'
                          : 'bg-red-500/20 border-red-500 text-red-400'
                        : 'bg-white/5 border-white/10 text-white/70 hover:border-white/30'
                    }`}
                  >
                    {item.label}
                    {!item.ok && <span className="text-xs ml-2">(❌ Éliminatoire)</span>}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )

      case 5:
        return (
          <div className="space-y-6">
            <p className="text-white/60 text-sm">
              HAROL utilise des algorithmes de trading automatisés. Veuillez confirmer votre acceptation :
            </p>

            <label className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
              data.accepts_algo_trading
                ? 'bg-[#C5A052]/20 border border-[#C5A052]'
                : 'bg-white/5 border border-white/10 hover:border-white/30'
            }`}>
              <input
                type="checkbox"
                checked={data.accepts_algo_trading}
                onChange={(e) => setData({ ...data, accepts_algo_trading: e.target.checked })}
                className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-[#C5A052] focus:ring-[#C5A052]"
              />
              <div>
                <span className="text-white/80 text-sm">
                  J&apos;accepte que des algorithmes de trading (bots scalpeurs, spread, actions) interviennent sans validation humaine trade par trade
                </span>
                <span className="text-red-400 text-xs block mt-1">* Question éliminatoire</span>
              </div>
            </label>

            <label className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
              data.accepts_spread_strategies
                ? 'bg-[#C5A052]/20 border border-[#C5A052]'
                : 'bg-white/5 border border-white/10 hover:border-white/30'
            }`}>
              <input
                type="checkbox"
                checked={data.accepts_spread_strategies}
                onChange={(e) => setData({ ...data, accepts_spread_strategies: e.target.checked })}
                className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-[#C5A052] focus:ring-[#C5A052]"
              />
              <span className="text-white/80 text-sm">
                J&apos;accepte l&apos;utilisation de stratégies de spread sur Futures US
              </span>
            </label>

            <label className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
              data.understands_technical_risks
                ? 'bg-[#C5A052]/20 border border-[#C5A052]'
                : 'bg-white/5 border border-white/10 hover:border-white/30'
            }`}>
              <input
                type="checkbox"
                checked={data.understands_technical_risks}
                onChange={(e) => setData({ ...data, understands_technical_risks: e.target.checked })}
                className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-[#C5A052] focus:ring-[#C5A052]"
              />
              <span className="text-white/80 text-sm">
                Je comprends que des risques techniques (latence, bug, slippage, interruption) peuvent entraîner des pertes
              </span>
            </label>
          </div>
        )

      case 6:
        return (
          <div className="space-y-4">
            <p className="text-white/60 text-sm mb-4">
              Je reconnais expressément que :
            </p>

            {[
              { key: 'accepts_no_capital_guarantee', text: 'Aucun capital n\'est garanti', eliminatoire: true },
              { key: 'accepts_no_performance_promise', text: 'Aucun objectif ou niveau de performance n\'est promis', eliminatoire: true },
              { key: 'accepts_potential_total_loss', text: 'Je peux perdre tout ou partie des fonds investis', eliminatoire: true },
              { key: 'accepts_obligation_moyens', text: 'HAROL exerce une obligation de moyens et non de résultat', eliminatoire: false },
              { key: 'accepts_no_financial_advice', text: 'Il ne s\'agit pas d\'un conseil financier personnalisé', eliminatoire: true },
              { key: 'accepts_irrevocably', text: 'J\'accepte sans réserve et de manière irrévocable', eliminatoire: false },
            ].map((item) => (
              <label
                key={item.key}
                className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
                  data[item.key as keyof QuestionnaireData]
                    ? 'bg-[#C5A052]/20 border border-[#C5A052]'
                    : 'bg-white/5 border border-white/10 hover:border-white/30'
                }`}
              >
                <input
                  type="checkbox"
                  checked={data[item.key as keyof QuestionnaireData] as boolean}
                  onChange={(e) => setData({ ...data, [item.key]: e.target.checked })}
                  className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-[#C5A052] focus:ring-[#C5A052]"
                />
                <div className="flex-1">
                  <span className="text-white/80 text-sm">{item.text}</span>
                  {item.eliminatoire && (
                    <span className="text-red-400 text-xs block mt-1">* Obligatoire</span>
                  )}
                </div>
              </label>
            ))}
          </div>
        )

      case 7:
        return (
          <div className="space-y-6">
            <label className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
              data.understands_shareholder_status
                ? 'bg-[#C5A052]/20 border border-[#C5A052]'
                : 'bg-white/5 border border-white/10 hover:border-white/30'
            }`}>
              <input
                type="checkbox"
                checked={data.understands_shareholder_status}
                onChange={(e) => setData({ ...data, understands_shareholder_status: e.target.checked })}
                className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-[#C5A052] focus:ring-[#C5A052]"
              />
              <div>
                <span className="text-white/80 text-sm">
                  Je comprends que mon intervention se fait en tant qu&apos;actionnaire et non client
                </span>
                <span className="text-red-400 text-xs block mt-1">* Question éliminatoire</span>
              </div>
            </label>

            <label className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
              data.understands_prop_trading
                ? 'bg-[#C5A052]/20 border border-[#C5A052]'
                : 'bg-white/5 border border-white/10 hover:border-white/30'
            }`}>
              <input
                type="checkbox"
                checked={data.understands_prop_trading}
                onChange={(e) => setData({ ...data, understands_prop_trading: e.target.checked })}
                className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-[#C5A052] focus:ring-[#C5A052]"
              />
              <span className="text-white/80 text-sm">
                Je comprends que HAROL exerce une activité de trading pour compte propre
              </span>
            </label>

            <div className="border-t border-white/10 pt-6">
              <p className="text-white mb-4">Origine des fonds (AML)</p>
              <label className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
                data.funds_lawful_origin
                  ? 'bg-[#C5A052]/20 border border-[#C5A052]'
                  : 'bg-white/5 border border-white/10 hover:border-white/30'
              }`}>
                <input
                  type="checkbox"
                  checked={data.funds_lawful_origin}
                  onChange={(e) => setData({ ...data, funds_lawful_origin: e.target.checked })}
                  className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-[#C5A052] focus:ring-[#C5A052]"
                />
                <div>
                  <span className="text-white/80 text-sm">
                    Les fonds investis proviennent d&apos;une origine licite, identifiable et déclarée
                  </span>
                  <span className="text-red-400 text-xs block mt-1">* Question éliminatoire</span>
                </div>
              </label>
            </div>
          </div>
        )

      case 8:
        return (
          <div className="space-y-6">
            <div className="bg-[#C5A052]/10 border border-[#C5A052]/30 rounded-lg p-6">
              <h3 className="text-[#C5A052] font-semibold mb-4">Signature Électronique</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-white/70 text-sm mb-2">Nom / Prénom :</label>
                  <input
                    type="text"
                    value={data.signature_name}
                    onChange={(e) => setData({ ...data, signature_name: e.target.value })}
                    placeholder={profile.full_name || 'Votre nom complet'}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                  />
                </div>

                <div>
                  <label className="block text-white/70 text-sm mb-2">Date :</label>
                  <input
                    type="text"
                    value={new Date().toLocaleDateString('fr-FR')}
                    disabled
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white/50"
                  />
                </div>
              </div>
            </div>

            <label className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
              data.signature_confirmed
                ? 'bg-green-500/20 border border-green-500'
                : 'bg-white/5 border border-white/10 hover:border-white/30'
            }`}>
              <input
                type="checkbox"
                checked={data.signature_confirmed}
                onChange={(e) => setData({ ...data, signature_confirmed: e.target.checked })}
                className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-green-500 focus:ring-green-500"
              />
              <div>
                <span className="text-white text-sm font-medium">
                  Je confirme avoir lu, compris et accepté l&apos;intégralité du présent formulaire.
                </span>
                <span className="text-red-400 text-xs block mt-1">* Validation obligatoire</span>
              </div>
            </label>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-center gap-3">
                <XCircle className="w-5 h-5 text-red-400" />
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            <p className="text-white/40 text-xs text-center">
              Version du formulaire : 1.0 • Horodatage et IP enregistrés
            </p>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-4 sm:py-8 px-3 sm:px-4 safe-top safe-bottom">
      <div className="max-w-2xl mx-auto mobile-container">
        {/* Header */}
        <div className="flex justify-between items-center mb-4 sm:mb-8">
          <Image
            src="/logo.png"
            alt="HAROL"
            width={140}
            height={47}
            className="h-10 sm:h-12 w-auto"
          />
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-xs sm:text-sm touch-target"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden xs:inline">Se déconnecter</span>
          </button>
        </div>

        {/* Progress */}
        <div className="mb-4 sm:mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-white/50 text-xs sm:text-sm">Étape {currentSection}/{totalSections}</span>
            <span className="text-[#C5A052] text-xs sm:text-sm font-medium">
              {sections[currentSection - 1].title}
            </span>
          </div>
          <div className="h-1.5 sm:h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#C5A052] to-[#E5C882] transition-all duration-300"
              style={{ width: `${(currentSection / totalSections) * 100}%` }}
            />
          </div>
          {/* Mini steps indicators */}
          <div className="flex justify-between mt-2 px-1">
            {sections.map((s, i) => (
              <div
                key={s.id}
                className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full transition-colors ${
                  i + 1 <= currentSection ? 'bg-[#C5A052]' : 'bg-white/20'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Section Title */}
        <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {(() => {
              const Icon = sections[currentSection - 1].icon
              return <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-[#C5A052] flex-shrink-0" />
            })()}
            <h2 className="text-base sm:text-xl font-serif text-white leading-tight">
              {sections[currentSection - 1].title}
            </h2>
          </div>
        </div>

        {/* Section Content */}
        <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6 overflow-x-hidden">
          {renderSection()}
        </div>

        {/* Navigation - Fixed on mobile */}
        <div className="sticky bottom-0 left-0 right-0 bg-[#0a0a0a]/95 backdrop-blur-sm pt-3 pb-4 sm:relative sm:bg-transparent sm:backdrop-blur-none sm:pt-0 sm:pb-0 -mx-3 px-3 sm:mx-0 sm:px-0 border-t border-white/5 sm:border-0">
          <div className="flex justify-between gap-3 sm:gap-4">
            <button
              onClick={() => setCurrentSection(Math.max(1, currentSection - 1))}
              disabled={currentSection === 1}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-3 sm:py-3 bg-white/5 text-white/70 rounded-xl sm:rounded-lg hover:bg-white/10 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed text-sm sm:text-base"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Précédent</span>
            </button>

            {currentSection < totalSections ? (
              <button
                onClick={() => setCurrentSection(currentSection + 1)}
                disabled={!canProceed()}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-3 sm:py-3 bg-[#C5A052] text-black rounded-xl sm:rounded-lg hover:bg-[#C5A052]/90 active:scale-[0.98] transition-all disabled:opacity-30 disabled:cursor-not-allowed font-medium text-sm sm:text-base"
              >
                Suivant
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={!canProceed() || submitting}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-3 sm:py-3 bg-green-500 text-white rounded-xl sm:rounded-lg hover:bg-green-600 active:scale-[0.98] transition-all disabled:opacity-30 disabled:cursor-not-allowed font-medium text-sm sm:text-base"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                    <span className="hidden sm:inline">Envoi...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                    Valider
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-white/30 text-[10px] sm:text-xs mt-6 sm:mt-8 px-2">
          HAROL – Formulaire Investisseur v1.0
        </p>
      </div>
    </div>
  )
}


'use client'

import { useState, useRef, useEffect } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { 
  FileText, 
  CheckCircle, 
  ChevronDown,
  ChevronUp,
  LogOut,
  Loader2,
  AlertCircle,
  Scale,
  Shield,
  Users,
  Lock,
  FileSignature,
  ExternalLink,
  ShieldCheck
} from 'lucide-react'
import { createClient, Profile } from '@/lib/supabase'

interface ShareholderAgreementProps {
  profile: Profile
  onComplete: () => void
}

export default function ShareholderAgreement({ profile, onComplete }: ShareholderAgreementProps) {
  const router = useRouter()
  const [hasScrolledToEnd, setHasScrolledToEnd] = useState(false)
  const [expandedArticles, setExpandedArticles] = useState<number[]>([])
  const [confirmations, setConfirmations] = useState({
    article_2: false,
    article_3: false,
    article_5: false,
    article_6: false,
    article_7: false,
    article_8: false,
    article_9: false,
  })
  const [signatureName, setSignatureName] = useState(profile.full_name || '')
  const [signatureLocation, setSignatureLocation] = useState('')
  const [acceptsFull, setAcceptsFull] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // États Yousign
  const [yousignEnabled, setYousignEnabled] = useState(false)
  const [yousignLoading, setYousignLoading] = useState(true)
  const [yousignUrl, setYousignUrl] = useState<string | null>(null)
  const [yousignPending, setYousignPending] = useState(false)
  
  const documentRef = useRef<HTMLDivElement>(null)

  // Vérifier si Yousign est activé
  useEffect(() => {
    const checkYousign = async () => {
      try {
        const response = await fetch('/api/yousign')
        const data = await response.json()
        setYousignEnabled(data.enabled && data.configured)
      } catch (err) {
        console.error('Error checking Yousign:', err)
        setYousignEnabled(false)
      } finally {
        setYousignLoading(false)
      }
    }
    checkYousign()
  }, [])

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement
    const isAtBottom = target.scrollHeight - target.scrollTop <= target.clientHeight + 50
    if (isAtBottom) {
      setHasScrolledToEnd(true)
    }
  }

  const toggleArticle = (articleNum: number) => {
    setExpandedArticles(prev => 
      prev.includes(articleNum) 
        ? prev.filter(n => n !== articleNum)
        : [...prev, articleNum]
    )
  }

  const allConfirmed = Object.values(confirmations).every(v => v)
  const canSign = hasScrolledToEnd && allConfirmed && signatureName.trim() !== '' && signatureLocation.trim() !== '' && acceptsFull

  // Signature via Yousign (avancée)
  const handleYousignSubmit = async () => {
    if (!allConfirmed || !acceptsFull) return

    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/yousign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pacteData: {
            confirmations,
            signatureName,
            signatureLocation
          }
        })
      })

      const data = await response.json()

      if (data.fallback) {
        // Yousign non disponible, basculer sur signature simple
        setYousignEnabled(false)
        setError('Signature électronique avancée non disponible. Veuillez utiliser la signature simple.')
        return
      }

      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors de la création de la signature')
      }

      if (data.signerUrl) {
        setYousignUrl(data.signerUrl)
        setYousignPending(true)
      } else {
        throw new Error('URL de signature non reçue')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la signature Yousign')
    } finally {
      setSubmitting(false)
    }
  }

  // Signature simple (locale)
  const handleSubmit = async () => {
    if (!canSign) return

    setSubmitting(true)
    setError(null)

    try {
      const supabase = createClient()

      // Récupérer le workflow
      const { data: workflow } = await supabase
        .from('onboarding_workflow')
        .select('id')
        .eq('user_id', profile.id)
        .single()

      if (!workflow) throw new Error('Workflow non trouvé')

      // Récupérer le questionnaire
      const { data: questionnaire } = await supabase
        .from('questionnaire_responses')
        .select('id')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      // Enregistrer la signature du pacte
      const { error: signError } = await supabase
        .from('pacte_signatures')
        .insert({
          user_id: profile.id,
          workflow_id: workflow.id,
          pacte_version: '1.0',
          signatory_name: signatureName.trim(),
          signature_location: signatureLocation.trim(),
          signature_date: new Date().toISOString().split('T')[0],
          confirms_article_2: confirmations.article_2,
          confirms_article_3: confirmations.article_3,
          confirms_article_5: confirmations.article_5,
          confirms_article_6: confirmations.article_6,
          confirms_article_7: confirmations.article_7,
          confirms_article_8: confirmations.article_8,
          confirms_article_9: confirmations.article_9,
          accepts_full_agreement: acceptsFull,
          questionnaire_id: questionnaire?.id || null,
          user_agent: navigator.userAgent
        })

      if (signError) throw signError

      // Mettre à jour le workflow
      const { error: updateError } = await supabase
        .from('onboarding_workflow')
        .update({
          step_pacte: 'completed',
          pacte_signed_at: new Date().toISOString(),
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
          action: 'pacte_signed',
          step: 'pacte',
          details: {
            version: '1.0',
            signatory_name: signatureName,
            location: signatureLocation,
            signature_type: 'simple'
          }
        })

      onComplete()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la signature')
    } finally {
      setSubmitting(false)
    }
  }

  // Articles du pacte
  const articles = [
    {
      num: 1,
      title: "OBJET DU PACTE",
      content: `Le présent pacte a pour objet de définir les règles essentielles régissant :
• la détention du capital,
• la gouvernance,
• la cessibilité des actions,
• la protection du fondateur,
dans le cadre de l'activité de trading pour compte propre exercée par la Société.`,
      requiresConfirm: false
    },
    {
      num: 2,
      title: "STATUT DES ACTIONNAIRES",
      content: `2.1 Les Actionnaires reconnaissent expressément :
• ne pas être clients de la Société,
• ne bénéficier d'aucune garantie en capital ou de performance,
• ne pas recevoir de conseil financier personnalisé.

2.2 Les Actionnaires interviennent exclusivement en qualité d'associés.`,
      requiresConfirm: true,
      confirmKey: 'article_2' as const,
      icon: Users
    },
    {
      num: 3,
      title: "GOUVERNANCE",
      content: `3.1 Pouvoirs du Président
Le Président dispose des pleins pouvoirs pour :
• définir et exécuter la stratégie de trading,
• utiliser des algorithmes et systèmes automatisés,
• gérer librement les risques,
• engager la Société.

3.2 Absence de droit d'ingérence
Les Actionnaires s'interdisent toute intervention dans :
• les décisions de trading,
• les choix techniques ou stratégiques,
• l'utilisation des capitaux.`,
      requiresConfirm: true,
      confirmKey: 'article_3' as const,
      icon: Shield
    },
    {
      num: 4,
      title: "INFORMATION DES ACTIONNAIRES",
      content: `4.1 Les Actionnaires bénéficient uniquement :
• des documents légaux obligatoires,
• d'une information globale et non individualisée.

4.2 Aucune obligation de reporting détaillé, journalier ou en temps réel n'est due.`,
      requiresConfirm: false
    },
    {
      num: 5,
      title: "RISQUE ET RESPONSABILITÉ",
      content: `5.1 Les Actionnaires reconnaissent que :
• l'activité comporte un risque élevé de perte en capital,
• des pertes rapides et significatives peuvent survenir.

5.2 Renonciation à recours
Les Actionnaires renoncent irrévocablement à toute action contre :
• la Société,
• le Président,
• les dirigeants,
au titre des pertes subies, sauf faute lourde ou fraude avérée.`,
      requiresConfirm: true,
      confirmKey: 'article_5' as const,
      icon: AlertCircle,
      highlight: true
    },
    {
      num: 6,
      title: "CESSIBILITÉ DES ACTIONS",
      content: `6.1 Toute cession d'actions à un tiers est soumise à l'agrément du Président.

6.2 Le Président peut refuser l'agrément sans obligation de motivation.`,
      requiresConfirm: true,
      confirmKey: 'article_6' as const,
      icon: FileText
    },
    {
      num: 7,
      title: "SORTIE DES ACTIONNAIRES",
      content: `7.1 Les Actionnaires reconnaissent :
• l'absence de liquidité garantie,
• l'absence de droit automatique de sortie.

7.2 Toute sortie anticipée est soumise :
• à l'accord du Président,
• aux conditions de marché et de trésorerie.`,
      requiresConfirm: true,
      confirmKey: 'article_7' as const,
      icon: LogOut
    },
    {
      num: 8,
      title: "NON-CONTESTATION",
      content: `Les Actionnaires s'engagent à ne pas contester :
• la stratégie de trading,
• la volatilité des résultats,
• les décisions du Président,
dès lors qu'elles s'inscrivent dans l'objet social.`,
      requiresConfirm: true,
      confirmKey: 'article_8' as const,
      icon: Scale
    },
    {
      num: 9,
      title: "CONFIDENTIALITÉ",
      content: `Les Actionnaires s'engagent à une stricte confidentialité concernant :
• les stratégies,
• les algorithmes,
• les performances,
• les informations internes.`,
      requiresConfirm: true,
      confirmKey: 'article_9' as const,
      icon: Lock
    },
    {
      num: 10,
      title: "DURÉE",
      content: `Le présent pacte est conclu pour une durée indéterminée.
Il s'applique tant que l'Actionnaire détient des actions de la Société.`,
      requiresConfirm: false
    },
    {
      num: 11,
      title: "DROIT APPLICABLE",
      content: `Le présent pacte est soumis au droit français.
Tout litige relève de la compétence exclusive des tribunaux compétents.`,
      requiresConfirm: false
    }
  ]

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <Image
            src="/logo.png"
            alt="HAROL"
            width={160}
            height={53}
            className="h-12 w-auto"
          />
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            Se déconnecter
          </button>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-white/50 text-sm">Étape 2/3 – Pacte d&apos;Actionnaires</span>
            <span className="text-[#C5A052] text-sm font-medium">
              {Object.values(confirmations).filter(v => v).length}/7 articles confirmés
            </span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#C5A052] to-[#E5C882] transition-all duration-300"
              style={{ width: `${(Object.values(confirmations).filter(v => v).length / 7) * 100}%` }}
            />
          </div>
        </div>

        {/* Document Header */}
        <div className="glass-card rounded-xl p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <FileSignature className="w-8 h-8 text-[#C5A052]" />
            <div>
              <h1 className="text-2xl font-serif text-white">Pacte d&apos;Actionnaires</h1>
              <p className="text-white/50 text-sm">HAROL – Version 1.0</p>
            </div>
          </div>
          
          <div className="bg-[#C5A052]/10 border border-[#C5A052]/30 rounded-lg p-4">
            <p className="text-[#C5A052] text-sm">
              <strong>Important :</strong> Lisez attentivement l&apos;intégralité du pacte et confirmez chaque article marqué d&apos;une case à cocher avant de signer.
            </p>
          </div>
        </div>

        {/* Document Content */}
        <div 
          ref={documentRef}
          onScroll={handleScroll}
          className="glass-card rounded-xl p-6 mb-6 max-h-[60vh] overflow-y-auto"
        >
          {/* En-tête du pacte */}
          <div className="mb-8 pb-6 border-b border-white/10">
            <h2 className="text-lg text-white font-medium mb-4">Entre les soussignés</h2>
            
            <div className="space-y-4 text-white/70 text-sm">
              <div>
                <p className="font-medium text-white">La Société</p>
                <p>HAROL, société par actions simplifiée (SAS),</p>
                <p>immatriculée au RCS.</p>
              </div>
              
              <div>
                <p className="font-medium text-white">Le Fondateur</p>
                <p>M. Jérémy Petin, actionnaire fondateur et Président.</p>
              </div>
              
              <div>
                <p className="font-medium text-white">Les Actionnaires investisseurs</p>
                <p>Toute personne physique ou morale détenant des actions de la Société (ci-après les « Actionnaires »).</p>
              </div>
            </div>
          </div>

          {/* Articles */}
          {articles.map((article) => (
            <div 
              key={article.num}
              className={`mb-4 rounded-lg overflow-hidden ${
                article.highlight 
                  ? 'border border-red-500/30 bg-red-500/5' 
                  : 'border border-white/10'
              }`}
            >
              <button
                onClick={() => toggleArticle(article.num)}
                className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {article.requiresConfirm && article.icon && (
                    <article.icon className={`w-5 h-5 ${article.highlight ? 'text-red-400' : 'text-[#C5A052]'}`} />
                  )}
                  <span className={`font-medium ${article.highlight ? 'text-red-400' : 'text-white'}`}>
                    ARTICLE {article.num} – {article.title}
                  </span>
                  {article.requiresConfirm && (
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      confirmations[article.confirmKey!]
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {confirmations[article.confirmKey!] ? '✓ Confirmé' : 'À confirmer'}
                    </span>
                  )}
                </div>
                {expandedArticles.includes(article.num) 
                  ? <ChevronUp className="w-5 h-5 text-white/50" />
                  : <ChevronDown className="w-5 h-5 text-white/50" />
                }
              </button>

              {expandedArticles.includes(article.num) && (
                <div className="px-4 pb-4">
                  <div className="text-white/70 text-sm whitespace-pre-line mb-4">
                    {article.content}
                  </div>

                  {article.requiresConfirm && (
                    <label className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                      confirmations[article.confirmKey!]
                        ? 'bg-green-500/20 border border-green-500/30'
                        : 'bg-white/5 border border-white/10 hover:border-white/30'
                    }`}>
                      <input
                        type="checkbox"
                        checked={confirmations[article.confirmKey!]}
                        onChange={(e) => setConfirmations({
                          ...confirmations,
                          [article.confirmKey!]: e.target.checked
                        })}
                        className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-green-500 focus:ring-green-500"
                      />
                      <span className="text-white text-sm">
                        Je reconnais avoir lu et compris l&apos;article {article.num} et j&apos;en accepte les termes.
                      </span>
                    </label>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Indication de fin de document */}
          <div className="mt-8 pt-6 border-t border-white/10 text-center">
            <p className="text-white/40 text-sm">— Fin du document —</p>
          </div>
        </div>

        {/* Scroll indicator */}
        {!hasScrolledToEnd && (
          <div className="text-center mb-4">
            <p className="text-yellow-400 text-sm flex items-center justify-center gap-2">
              <ChevronDown className="w-4 h-4 animate-bounce" />
              Faites défiler pour lire l&apos;intégralité du pacte
            </p>
          </div>
        )}

        {/* Signature Section */}
        <div className="glass-card rounded-xl p-6 mb-6">
          <h3 className="text-lg font-medium text-white mb-6 flex items-center gap-2">
            <FileSignature className="w-5 h-5 text-[#C5A052]" />
            Signature Électronique
          </h3>

          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-white/70 text-sm mb-2">Nom complet *</label>
              <input
                type="text"
                value={signatureName}
                onChange={(e) => setSignatureName(e.target.value)}
                placeholder="Prénom NOM"
                className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
              />
            </div>
            <div>
              <label className="block text-white/70 text-sm mb-2">Lieu de signature *</label>
              <input
                type="text"
                value={signatureLocation}
                onChange={(e) => setSignatureLocation(e.target.value)}
                placeholder="Ville"
                className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
              />
            </div>
          </div>

          <div className="bg-white/5 rounded-lg p-4 mb-6">
            <div className="flex justify-between text-sm">
              <span className="text-white/50">Date de signature</span>
              <span className="text-white">{new Date().toLocaleDateString('fr-FR', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}</span>
            </div>
          </div>

          <label className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors ${
            acceptsFull
              ? 'bg-green-500/20 border border-green-500'
              : 'bg-white/5 border border-white/10 hover:border-white/30'
          }`}>
            <input
              type="checkbox"
              checked={acceptsFull}
              onChange={(e) => setAcceptsFull(e.target.checked)}
              disabled={!allConfirmed}
              className="mt-1 w-5 h-5 rounded border-white/30 bg-white/10 text-green-500 focus:ring-green-500 disabled:opacity-50"
            />
            <div>
              <span className="text-white font-medium">
                Je confirme avoir lu, compris et accepté l&apos;intégralité du Pacte d&apos;Actionnaires HAROL.
              </span>
              <p className="text-white/50 text-sm mt-1">
                En signant, je m&apos;engage contractuellement aux conditions décrites ci-dessus.
              </p>
            </div>
          </label>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* Yousign Pending - Redirection vers Yousign */}
        {yousignPending && yousignUrl && (
          <div className="glass-card rounded-xl p-6 mb-6 border border-green-500/30 bg-green-500/5">
            <div className="flex items-center gap-3 mb-4">
              <ShieldCheck className="w-8 h-8 text-green-400" />
              <div>
                <h3 className="text-lg font-medium text-white">Signature électronique prête</h3>
                <p className="text-white/50 text-sm">Un email vous a été envoyé. Vous pouvez aussi cliquer ci-dessous.</p>
              </div>
            </div>
            <a
              href={yousignUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-5 h-5" />
              Signer maintenant via Yousign
            </a>
            <p className="text-white/40 text-xs text-center mt-4">
              La signature Yousign est une signature électronique avancée conforme au règlement eIDAS.
            </p>
          </div>
        )}

        {/* Boutons de signature */}
        {!yousignPending && (
          <>
            {/* Yousign activé - Double choix */}
            {!yousignLoading && yousignEnabled && (
              <div className="space-y-4">
                {/* Option Yousign (recommandée) */}
                <button
                  onClick={handleYousignSubmit}
                  disabled={!allConfirmed || !acceptsFull || submitting}
                  className="w-full py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Préparation de la signature...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-5 h-5" />
                      Signer avec Yousign (Recommandé)
                    </>
                  )}
                </button>
                <p className="text-green-400/70 text-xs text-center">
                  ✓ Signature électronique avancée • Conforme eIDAS • Valeur juridique renforcée
                </p>

                <div className="flex items-center gap-4 my-4">
                  <div className="flex-1 h-px bg-white/10"></div>
                  <span className="text-white/30 text-xs">ou</span>
                  <div className="flex-1 h-px bg-white/10"></div>
                </div>

                {/* Option signature simple */}
                <button
                  onClick={handleSubmit}
                  disabled={!canSign || submitting}
                  className="w-full py-3 bg-white/10 text-white/70 rounded-lg hover:bg-white/20 transition-colors font-medium disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                >
                  <FileSignature className="w-4 h-4" />
                  Signature simple (sans Yousign)
                </button>
                <p className="text-white/30 text-xs text-center">
                  Signature électronique simple avec horodatage
                </p>
              </div>
            )}

            {/* Yousign désactivé - Signature simple uniquement */}
            {!yousignLoading && !yousignEnabled && (
              <button
                onClick={handleSubmit}
                disabled={!canSign || submitting}
                className="w-full py-4 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors font-medium disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Signature en cours...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    Signer le Pacte d&apos;Actionnaires
                  </>
                )}
              </button>
            )}

            {/* Loading Yousign check */}
            {yousignLoading && (
              <button
                disabled
                className="w-full py-4 bg-white/10 text-white/50 rounded-lg font-medium flex items-center justify-center gap-2"
              >
                <Loader2 className="w-5 h-5 animate-spin" />
                Vérification des options de signature...
              </button>
            )}
          </>
        )}

        {!canSign && !yousignPending && (
          <p className="text-white/40 text-xs text-center mt-4">
            {!hasScrolledToEnd 
              ? 'Veuillez lire l\'intégralité du document'
              : !allConfirmed
              ? 'Veuillez confirmer tous les articles obligatoires'
              : 'Veuillez remplir tous les champs de signature'
            }
          </p>
        )}

        {/* Footer */}
        <p className="text-center text-white/30 text-xs mt-8">
          HAROL – Pacte d&apos;Actionnaires v1.0 • Signature horodatée et archivée
        </p>
      </div>
    </div>
  )
}



'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { 
  ArrowLeft, 
  Send, 
  CheckCircle, 
  User, 
  Mail, 
  Phone, 
  MapPin,
  TrendingUp,
  Clock,
  Monitor,
  FileText,
  Linkedin,
  AlertCircle,
  Target,
  Award,
  Briefcase
} from 'lucide-react'

const MARKETS = [
  'Futures US (ES, NQ, MNQ)',
  'Forex',
  'Actions US',
  'Actions EU',
  'Crypto',
  'Options',
  'Indices',
  'Matières premières'
]

const STRATEGIES = [
  'Scalping',
  'Day Trading',
  'Swing Trading',
  'Trading algorithmique',
  'Arbitrage',
  'Market Making',
  'Trend Following',
  'Mean Reversion'
]

export default function RecrutePage() {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    city: '',
    country: 'France',
    trading_experience_years: 0,
    markets_traded: [] as string[],
    strategies_used: [] as string[],
    average_monthly_return: '',
    max_drawdown_experienced: '',
    capital_available: '',
    available_hours_per_day: 8,
    has_own_setup: false,
    motivation: '',
    linkedin_url: ''
  })
  
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleMarketToggle = (market: string) => {
    setFormData(prev => ({
      ...prev,
      markets_traded: prev.markets_traded.includes(market)
        ? prev.markets_traded.filter(m => m !== market)
        : [...prev.markets_traded, market]
    }))
  }

  const handleStrategyToggle = (strategy: string) => {
    setFormData(prev => ({
      ...prev,
      strategies_used: prev.strategies_used.includes(strategy)
        ? prev.strategies_used.filter(s => s !== strategy)
        : [...prev.strategies_used, strategy]
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/candidature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          ip_address: null // Sera rempli côté serveur
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Erreur lors de l\'envoi')
      }

      setSubmitted(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h1 className="text-2xl font-semibold text-white mb-4">Candidature envoyée !</h1>
          <p className="text-white/60 mb-8">
            Merci pour votre intérêt pour HAROL. Notre équipe examinera votre candidature 
            et vous contactera dans les plus brefs délais.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#C5A052] text-black rounded-lg font-semibold hover:bg-[#C5A052]/90 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à l'accueil
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <header className="border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/">
            <Image
              src="/logo.png"
              alt="HAROL"
              width={160}
              height={50}
              className="h-10 md:h-12 w-auto"
            />
          </Link>
          <Link 
            href="/"
            className="flex items-center gap-2 text-white/60 hover:text-white transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-12 md:py-20 border-b border-white/5">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#C5A052]/10 rounded-full mb-6">
            <Briefcase className="w-4 h-4 text-[#C5A052]" />
            <span className="text-[#C5A052] text-sm font-medium">Rejoignez notre équipe</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-light text-white mb-6">
            HAROL <span className="text-[#C5A052]">Recrute</span>
          </h1>
          <p className="text-lg md:text-xl text-white/60 max-w-2xl mx-auto">
            Vous êtes trader expérimenté et souhaitez rejoindre une équipe de trading 
            propriétaire performante ? HAROL recherche des talents pour renforcer son équipe.
          </p>
        </div>
      </section>

      {/* Avantages */}
      <section className="py-12 border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-xl md:text-2xl text-white text-center mb-8">Pourquoi rejoindre HAROL ?</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="glass-card rounded-xl p-6 text-center">
              <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-[#C5A052]/20 flex items-center justify-center">
                <Target className="w-6 h-6 text-[#C5A052]" />
              </div>
              <h3 className="text-white font-semibold mb-2">Capital alloué</h3>
              <p className="text-white/50 text-sm">
                Tradez avec le capital de HAROL sans risquer vos fonds personnels
              </p>
            </div>
            <div className="glass-card rounded-xl p-6 text-center">
              <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-green-500/20 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">Partage de profits</h3>
              <p className="text-white/50 text-sm">
                Rémunération attractive basée sur vos performances de trading
              </p>
            </div>
            <div className="glass-card rounded-xl p-6 text-center">
              <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-blue-500/20 flex items-center justify-center">
                <Award className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">Environnement pro</h3>
              <p className="text-white/50 text-sm">
                Accès aux outils, formation continue et support technique
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Formulaire */}
      <section className="py-12 md:py-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-xl md:text-2xl text-white text-center mb-2">Postulez maintenant</h2>
          <p className="text-white/50 text-center mb-8">Remplissez le formulaire ci-dessous pour soumettre votre candidature</p>

          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Informations personnelles */}
            <div className="glass-card rounded-xl p-6">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-[#C5A052]" />
                Informations personnelles
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-white/70 mb-1">Nom complet *</label>
                  <input
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                    placeholder="Jean Dupont"
                  />
                </div>
                <div>
                  <label className="block text-sm text-white/70 mb-1">Email *</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 pl-10 pr-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                      placeholder="jean@exemple.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-white/70 mb-1">Téléphone</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 pl-10 pr-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                      placeholder="+33 6 12 34 56 78"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-white/70 mb-1">Ville</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 pl-10 pr-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                      placeholder="Paris"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Expérience trading */}
            <div className="glass-card rounded-xl p-6">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#C5A052]" />
                Expérience de trading
              </h3>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm text-white/70 mb-1">Années d'expérience en trading *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="50"
                    value={formData.trading_experience_years}
                    onChange={(e) => setFormData({ ...formData, trading_experience_years: parseInt(e.target.value) || 0 })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                  />
                </div>

                <div>
                  <label className="block text-sm text-white/70 mb-3">Marchés tradés *</label>
                  <div className="flex flex-wrap gap-2">
                    {MARKETS.map(market => (
                      <button
                        key={market}
                        type="button"
                        onClick={() => handleMarketToggle(market)}
                        className={`px-3 py-2 rounded-lg text-sm transition-all ${
                          formData.markets_traded.includes(market)
                            ? 'bg-[#C5A052] text-black font-medium'
                            : 'bg-white/5 text-white/60 hover:bg-white/10'
                        }`}
                      >
                        {market}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-white/70 mb-3">Stratégies utilisées *</label>
                  <div className="flex flex-wrap gap-2">
                    {STRATEGIES.map(strategy => (
                      <button
                        key={strategy}
                        type="button"
                        onClick={() => handleStrategyToggle(strategy)}
                        className={`px-3 py-2 rounded-lg text-sm transition-all ${
                          formData.strategies_used.includes(strategy)
                            ? 'bg-[#C5A052] text-black font-medium'
                            : 'bg-white/5 text-white/60 hover:bg-white/10'
                        }`}
                      >
                        {strategy}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-white/70 mb-1">Rendement mensuel moyen</label>
                    <input
                      type="text"
                      value={formData.average_monthly_return}
                      onChange={(e) => setFormData({ ...formData, average_monthly_return: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                      placeholder="Ex: 5-10%"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-white/70 mb-1">Drawdown max expérimenté</label>
                    <input
                      type="text"
                      value={formData.max_drawdown_experienced}
                      onChange={(e) => setFormData({ ...formData, max_drawdown_experienced: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                      placeholder="Ex: 15%"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Disponibilité */}
            <div className="glass-card rounded-xl p-6">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#C5A052]" />
                Disponibilité & Setup
              </h3>
              
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-white/70 mb-1">Capital disponible</label>
                    <select
                      value={formData.capital_available}
                      onChange={(e) => setFormData({ ...formData, capital_available: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-[#C5A052]/50"
                    >
                      <option value="">Sélectionner...</option>
                      <option value="< 10k€">&lt; 10 000 €</option>
                      <option value="10k-50k€">10 000 € - 50 000 €</option>
                      <option value="50k-100k€">50 000 € - 100 000 €</option>
                      <option value="> 100k€">&gt; 100 000 €</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-white/70 mb-1">Heures disponibles / jour</label>
                    <input
                      type="number"
                      min="1"
                      max="24"
                      value={formData.available_hours_per_day}
                      onChange={(e) => setFormData({ ...formData, available_hours_per_day: parseInt(e.target.value) || 8 })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-3 p-4 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors">
                  <input
                    type="checkbox"
                    checked={formData.has_own_setup}
                    onChange={(e) => setFormData({ ...formData, has_own_setup: e.target.checked })}
                    className="w-5 h-5 rounded border-white/20 bg-white/5 text-[#C5A052] focus:ring-[#C5A052]"
                  />
                  <div className="flex items-center gap-2">
                    <Monitor className="w-5 h-5 text-white/50" />
                    <span className="text-white">Je dispose de mon propre setup de trading</span>
                  </div>
                </label>
              </div>
            </div>

            {/* Motivation */}
            <div className="glass-card rounded-xl p-6">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#C5A052]" />
                Motivation
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-white/70 mb-1">Pourquoi souhaitez-vous rejoindre HAROL ? *</label>
                  <textarea
                    required
                    rows={5}
                    value={formData.motivation}
                    onChange={(e) => setFormData({ ...formData, motivation: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50 resize-none"
                    placeholder="Décrivez votre parcours, vos motivations et ce que vous pouvez apporter à HAROL..."
                  />
                </div>

                <div>
                  <label className="block text-sm text-white/70 mb-1">Profil LinkedIn (optionnel)</label>
                  <div className="relative">
                    <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
                    <input
                      type="url"
                      value={formData.linkedin_url}
                      onChange={(e) => setFormData({ ...formData, linkedin_url: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 pl-10 pr-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                      placeholder="https://linkedin.com/in/..."
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting || formData.markets_traded.length === 0 || formData.strategies_used.length === 0}
              className="w-full py-4 bg-[#C5A052] text-black font-semibold rounded-lg hover:bg-[#C5A052]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  Envoi en cours...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Envoyer ma candidature
                </>
              )}
            </button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-white/5">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-white/40 text-sm">
            © {new Date().getFullYear()} HAROL – Trading pour compte propre – Aucun conseil en investissement
          </p>
        </div>
      </footer>
    </div>
  )
}






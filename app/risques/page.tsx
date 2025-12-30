'use client'

import Link from 'next/link'
import Image from 'next/image'
import { AlertTriangle, TrendingDown, Bot, Banknote, ShieldX, Info } from 'lucide-react'

export default function RisquesPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/">
            <Image
              src="/logo.png"
              alt="HAROL"
              width={180}
              height={60}
              className="h-12 w-auto"
            />
          </Link>
          <Link 
            href="/"
            className="text-white/70 hover:text-white text-sm transition-colors"
          >
            ← Retour au site
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-red-900/10 to-transparent" />
        <div className="max-w-4xl mx-auto px-6 relative">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-red-500/20 rounded-xl">
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
            <div>
              <p className="text-red-400/80 text-sm font-medium tracking-wider">DOCUMENT OBLIGATOIRE</p>
              <h1 className="text-4xl md:text-5xl font-light text-white">
                Avertissement sur les Risques
              </h1>
            </div>
          </div>
          <p className="text-white/60 text-lg max-w-2xl">
            Ce document présente les risques inhérents à l&apos;activité de trading sur Futures US. 
            Il est impératif de le lire et de le comprendre avant toute prise de participation.
          </p>
          <p className="text-white/40 text-sm mt-4">Version 1.0 – Décembre 2025</p>
        </div>
      </section>

      {/* Content */}
      <section className="py-12">
        <div className="max-w-4xl mx-auto px-6 space-y-12">
          {/* Section 1 - Risque de perte */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-red-500/20 rounded-xl flex-shrink-0">
                <TrendingDown className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-white mb-2">Risque de Perte en Capital</h2>
                <p className="text-white/60">Risque élevé et potentiellement total</p>
              </div>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                Les marchés financiers, et en particulier les <strong className="text-white">contrats Futures</strong>, 
                présentent un <strong className="text-red-400">risque élevé de perte en capital</strong>.
              </p>
              <p>
                L&apos;utilisation de l&apos;effet de levier peut <strong className="text-white">amplifier les gains comme les pertes</strong>. 
                Une perte significative peut survenir sur une période très courte.
              </p>
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 mt-6">
                <ul className="space-y-3">
                  <li className="flex items-start gap-3">
                    <ShieldX className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <span><strong className="text-red-400">Aucun capital n&apos;est garanti.</strong></span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldX className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <span><strong className="text-red-400">Aucune performance minimale ou cible n&apos;est promise.</strong></span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldX className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <span><strong className="text-red-400">Les performances passées ne préjugent pas des performances futures.</strong></span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Section 2 - Trading algorithmique */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-orange-500/20 rounded-xl flex-shrink-0">
                <Bot className="w-6 h-6 text-orange-400" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-white mb-2">Trading Algorithmique & Automatisation</h2>
                <p className="text-white/60">Risques techniques spécifiques</p>
              </div>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                HAROL utilise des <strong className="text-white">systèmes de trading automatisés (algorithmes)</strong> 
                pouvant intervenir sans validation humaine pour chaque opération.
              </p>
              <p>
                Ces systèmes peuvent être exposés à des <strong className="text-white">risques techniques</strong> :
              </p>
              <ul className="list-disc pl-6 space-y-2 text-white/60">
                <li>Latence dans l&apos;exécution des ordres</li>
                <li>Interruption de service (pannes, déconnexions)</li>
                <li>Bugs logiciels imprévus</li>
                <li>Slippage (différence entre le prix prévu et le prix d&apos;exécution)</li>
              </ul>
              <p className="text-orange-400/80">
                Ces risques techniques sont susceptibles d&apos;entraîner des pertes financières significatives.
              </p>
            </div>
          </div>

          {/* Section 3 - Absence de conseil */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-blue-500/20 rounded-xl flex-shrink-0">
                <Info className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-white mb-2">Absence de Conseil Financier</h2>
                <p className="text-white/60">Information à caractère général uniquement</p>
              </div>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                Les informations publiées sur le site <strong className="text-white">harol.org</strong> ont un 
                caractère <strong className="text-white">strictement informatif</strong>.
              </p>
              <p>Elles ne constituent ni :</p>
              <ul className="list-disc pl-6 space-y-2 text-white/60">
                <li>Un conseil en investissement</li>
                <li>Une recommandation personnalisée</li>
                <li>Une incitation à investir</li>
              </ul>
              <p>
                Chaque actionnaire agit de <strong className="text-white">manière autonome</strong>, 
                sur la base de sa propre analyse et compréhension des risques.
              </p>
            </div>
          </div>

          {/* Section 4 - Statut des investisseurs */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-purple-500/20 rounded-xl flex-shrink-0">
                <Banknote className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-white mb-2">Statut des Investisseurs</h2>
                <p className="text-white/60">Actionnaires, pas clients</p>
              </div>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                Les personnes associées à HAROL interviennent en tant qu&apos;<strong className="text-white">actionnaires</strong> 
                et non en tant que clients, déposants ou bénéficiaires d&apos;un service financier réglementé.
              </p>
              <p>En conséquence :</p>
              <ul className="list-disc pl-6 space-y-2 text-white/60">
                <li>HAROL n&apos;est soumis à <strong className="text-white">aucune obligation de résultat</strong></li>
                <li>HAROL est tenu uniquement à une <strong className="text-white">obligation de moyens</strong> dans le cadre de son objet social</li>
                <li>HAROL n&apos;exerce aucune activité de gestion pour compte de tiers</li>
                <li>HAROL n&apos;exerce aucun service de conseil en investissement</li>
                <li>HAROL n&apos;effectue aucune réception ou transmission d&apos;ordres pour le compte de clients</li>
              </ul>
            </div>
          </div>

          {/* Section 5 - Limitation de responsabilité */}
          <div className="glass-card rounded-2xl p-8 border border-yellow-500/20">
            <h2 className="text-2xl font-semibold text-white mb-6">Limitation de Responsabilité</h2>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                Dans les limites prévues par la loi, <strong className="text-white">HAROL, ses dirigeants et représentants</strong> 
                ne sauraient être tenus responsables des pertes financières subies par les actionnaires du fait :
              </p>
              <ul className="list-disc pl-6 space-y-2 text-white/60">
                <li>Des conditions de marché</li>
                <li>Des décisions de trading</li>
                <li>De la volatilité ou des risques inhérents aux instruments utilisés</li>
              </ul>
            </div>
          </div>

          {/* CTA */}
          <div className="bg-[#C5A052]/10 border border-[#C5A052]/30 rounded-2xl p-8 text-center">
            <h3 className="text-xl font-semibold text-white mb-4">
              Compris et accepté ?
            </h3>
            <p className="text-white/60 mb-6 max-w-md mx-auto">
              En accédant au portail actionnaire, vous confirmez avoir lu et compris l&apos;intégralité 
              des risques décrits sur cette page.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link 
                href="/client"
                className="px-8 py-3 bg-[#C5A052] text-black font-semibold rounded-lg hover:bg-[#C5A052]/90 transition-colors"
              >
                Accéder au Portail
              </Link>
              <Link 
                href="/"
                className="px-8 py-3 bg-white/5 text-white rounded-lg hover:bg-white/10 transition-colors"
              >
                Retour à l&apos;accueil
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer simplifié */}
      <footer className="py-8 border-t border-white/5">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <p className="text-white/30 text-sm">
            © {new Date().getFullYear()} HAROL. Tous droits réservés. | HAROL SASU - 989 053 418 R.C.S. Grasse
          </p>
        </div>
      </footer>
    </div>
  )
}







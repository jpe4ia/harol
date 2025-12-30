'use client'

import Link from 'next/link'
import Image from 'next/image'
import { FileText, Building2, Shield, Scale, Lock, Globe } from 'lucide-react'

export default function MentionsLegalesPage() {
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
        <div className="absolute inset-0 bg-gradient-to-b from-[#C5A052]/5 to-transparent" />
        <div className="max-w-4xl mx-auto px-6 relative">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-[#C5A052]/20 rounded-xl">
              <FileText className="w-8 h-8 text-[#C5A052]" />
            </div>
            <div>
              <p className="text-[#C5A052]/80 text-sm font-medium tracking-wider">INFORMATIONS LÉGALES</p>
              <h1 className="text-4xl md:text-5xl font-light text-white">
                Mentions Légales
              </h1>
            </div>
          </div>
          <p className="text-white/60 text-lg">
            Conformément à la loi n°2004-575 du 21 juin 2004 pour la confiance dans l&apos;économie numérique.
          </p>
          <p className="text-white/40 text-sm mt-4">Version 1.0 – Décembre 2025</p>
        </div>
      </section>

      {/* Content */}
      <section className="py-12">
        <div className="max-w-4xl mx-auto px-6 space-y-10">
          {/* Éditeur */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-blue-500/20 rounded-xl flex-shrink-0">
                <Building2 className="w-6 h-6 text-blue-400" />
              </div>
              <h2 className="text-2xl font-semibold text-white">1. Éditeur du Site</h2>
            </div>
            <div className="space-y-3 text-white/70">
              <p><strong className="text-white">Raison sociale :</strong> HAROL SASU</p>
              <p><strong className="text-white">Forme juridique :</strong> Société par Actions Simplifiée Unipersonnelle</p>
              <p><strong className="text-white">RCS :</strong> 989 053 418 R.C.S. Grasse</p>
              <p><strong className="text-white">Siège social :</strong> [Adresse du siège social]</p>
              <p><strong className="text-white">Président :</strong> M. Jérémy Petin</p>
              <p><strong className="text-white">Contact :</strong> j.petin@harol.org</p>
            </div>
          </div>

          {/* Présentation générale */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-[#C5A052]/20 rounded-xl flex-shrink-0">
                <Shield className="w-6 h-6 text-[#C5A052]" />
              </div>
              <h2 className="text-2xl font-semibold text-white">2. Présentation de l&apos;Activité</h2>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                HAROL est une société exerçant une activité de <strong className="text-white">trading pour compte propre</strong> 
                sur instruments financiers, notamment sur les marchés de Futures US.
              </p>
              <div className="bg-white/5 rounded-xl p-6 space-y-3">
                <p className="text-white font-medium">HAROL n&apos;exerce :</p>
                <ul className="list-disc pl-6 space-y-2 text-white/60">
                  <li>Aucune activité de gestion pour compte de tiers</li>
                  <li>Aucun service de conseil en investissement</li>
                  <li>Aucune réception ou transmission d&apos;ordres pour le compte de clients</li>
                </ul>
              </div>
              <p>
                Les personnes participant au capital de HAROL le font <strong className="text-white">exclusivement en qualité d&apos;actionnaires</strong>.
              </p>
            </div>
          </div>

          {/* Absence de garantie */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-red-500/20 rounded-xl flex-shrink-0">
                <Scale className="w-6 h-6 text-red-400" />
              </div>
              <h2 className="text-2xl font-semibold text-white">3. Absence de Garantie</h2>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                HAROL attire l&apos;attention des actionnaires et visiteurs sur les points suivants :
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong className="text-red-400">Aucun capital n&apos;est garanti</strong></li>
                <li><strong className="text-red-400">Aucune performance minimale ou cible n&apos;est promise</strong></li>
                <li>Les performances passées ne préjugent pas des performances futures</li>
                <li>L&apos;effet de levier peut amplifier les gains comme les pertes</li>
                <li>Une perte significative peut survenir sur une période très courte</li>
              </ul>
              <p className="mt-4">
                <Link href="/risques" className="text-[#C5A052] hover:underline">
                  → Consulter l&apos;avertissement complet sur les risques
                </Link>
              </p>
            </div>
          </div>

          {/* Absence de conseil */}
          <div className="glass-card rounded-2xl p-8">
            <h2 className="text-2xl font-semibold text-white mb-6">4. Absence de Conseil Financier</h2>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                Les informations publiées sur le site harol.org ont un caractère <strong className="text-white">strictement informatif</strong>.
              </p>
              <p>Elles ne constituent ni :</p>
              <ul className="list-disc pl-6 space-y-2 text-white/60">
                <li>Un conseil en investissement</li>
                <li>Une recommandation personnalisée</li>
                <li>Une incitation à investir</li>
              </ul>
              <p>
                Chaque actionnaire agit de manière autonome, sur la base de sa propre analyse et compréhension des risques.
              </p>
            </div>
          </div>

          {/* Accès restreint */}
          <div className="glass-card rounded-2xl p-8">
            <h2 className="text-2xl font-semibold text-white mb-6">5. Accès Restreint & Suitability</h2>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>L&apos;accès au portail actionnaire est conditionné à :</p>
              <ul className="list-disc pl-6 space-y-2 text-white/60">
                <li>La validation d&apos;un questionnaire de connaissance et de compréhension des risques</li>
                <li>La fourniture des documents d&apos;identification requis (KYC)</li>
                <li>L&apos;acceptation expresse des risques</li>
                <li>La signature du pacte d&apos;actionnaires</li>
              </ul>
              <p className="text-[#C5A052]">
                HAROL se réserve le droit de refuser toute demande d&apos;accès sans obligation de motivation.
              </p>
            </div>
          </div>

          {/* Limitation de responsabilité */}
          <div className="glass-card rounded-2xl p-8">
            <h2 className="text-2xl font-semibold text-white mb-6">6. Limitation de Responsabilité</h2>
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

          {/* Confidentialité & propriété intellectuelle */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-purple-500/20 rounded-xl flex-shrink-0">
                <Lock className="w-6 h-6 text-purple-400" />
              </div>
              <h2 className="text-2xl font-semibold text-white">7. Confidentialité & Propriété Intellectuelle</h2>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                Les stratégies, algorithmes, outils, contenus et données présentés sur le site harol.org sont 
                <strong className="text-white"> strictement confidentiels et protégés</strong>.
              </p>
              <p className="text-red-400">
                Toute reproduction, diffusion ou utilisation non autorisée est interdite.
              </p>
            </div>
          </div>

          {/* Juridiction */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-green-500/20 rounded-xl flex-shrink-0">
                <Globe className="w-6 h-6 text-green-400" />
              </div>
              <h2 className="text-2xl font-semibold text-white">8. Juridiction & Droit Applicable</h2>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                Le site harol.org est soumis au <strong className="text-white">droit français</strong>.
              </p>
              <p>
                Tout litige relève de la <strong className="text-white">compétence exclusive des tribunaux 
                du ressort du siège social de la société</strong> (Grasse).
              </p>
            </div>
          </div>

          {/* Hébergement */}
          <div className="glass-card rounded-2xl p-8">
            <h2 className="text-2xl font-semibold text-white mb-6">9. Hébergement</h2>
            <div className="space-y-3 text-white/70">
              <p><strong className="text-white">Hébergeur :</strong> Vercel Inc.</p>
              <p><strong className="text-white">Adresse :</strong> 340 S Lemon Ave #4133, Walnut, CA 91789, USA</p>
              <p><strong className="text-white">Site web :</strong> <a href="https://vercel.com" target="_blank" rel="noopener noreferrer" className="text-[#C5A052] hover:underline">vercel.com</a></p>
            </div>
          </div>

          {/* Retour */}
          <div className="text-center pt-8">
            <Link 
              href="/"
              className="inline-flex items-center gap-2 px-8 py-3 bg-[#C5A052]/10 border border-[#C5A052]/30 text-[#C5A052] rounded-lg hover:bg-[#C5A052]/20 transition-colors"
            >
              ← Retour à l&apos;accueil
            </Link>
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







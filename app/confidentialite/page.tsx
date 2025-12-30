'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Shield, Database, Lock, Eye, UserCheck, Mail } from 'lucide-react'

export default function ConfidentialitePage() {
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
        <div className="absolute inset-0 bg-gradient-to-b from-purple-900/10 to-transparent" />
        <div className="max-w-4xl mx-auto px-6 relative">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <Shield className="w-8 h-8 text-purple-400" />
            </div>
            <div>
              <p className="text-purple-400/80 text-sm font-medium tracking-wider">RGPD</p>
              <h1 className="text-4xl md:text-5xl font-light text-white">
                Politique de Confidentialité
              </h1>
            </div>
          </div>
          <p className="text-white/60 text-lg">
            Protection de vos données personnelles conformément au Règlement Général sur la Protection des Données.
          </p>
          <p className="text-white/40 text-sm mt-4">Version 1.0 – Décembre 2025</p>
        </div>
      </section>

      {/* Content */}
      <section className="py-12">
        <div className="max-w-4xl mx-auto px-6 space-y-10">
          {/* Responsable */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-blue-500/20 rounded-xl flex-shrink-0">
                <UserCheck className="w-6 h-6 text-blue-400" />
              </div>
              <h2 className="text-2xl font-semibold text-white">1. Responsable du Traitement</h2>
            </div>
            <div className="space-y-3 text-white/70">
              <p><strong className="text-white">Responsable :</strong> HAROL SASU</p>
              <p><strong className="text-white">Contact DPO :</strong> j.petin@harol.org</p>
              <p><strong className="text-white">Adresse :</strong> [Adresse du siège social]</p>
            </div>
          </div>

          {/* Données collectées */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-[#C5A052]/20 rounded-xl flex-shrink-0">
                <Database className="w-6 h-6 text-[#C5A052]" />
              </div>
              <h2 className="text-2xl font-semibold text-white">2. Données Collectées</h2>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>Dans le cadre du portail actionnaire, nous collectons :</p>
              
              <div className="bg-white/5 rounded-xl p-6">
                <h3 className="text-white font-medium mb-3">Données d&apos;identification :</h3>
                <ul className="list-disc pl-6 space-y-1 text-white/60">
                  <li>Nom, prénom</li>
                  <li>Adresse email</li>
                  <li>Numéro de téléphone</li>
                  <li>Adresse postale</li>
                  <li>Date de naissance</li>
                  <li>Nationalité</li>
                </ul>
              </div>

              <div className="bg-white/5 rounded-xl p-6">
                <h3 className="text-white font-medium mb-3">Documents KYC :</h3>
                <ul className="list-disc pl-6 space-y-1 text-white/60">
                  <li>Pièce d&apos;identité (CNI, passeport)</li>
                  <li>Justificatif de domicile</li>
                  <li>RIB</li>
                </ul>
              </div>

              <div className="bg-white/5 rounded-xl p-6">
                <h3 className="text-white font-medium mb-3">Données techniques :</h3>
                <ul className="list-disc pl-6 space-y-1 text-white/60">
                  <li>Adresse IP (pour les signatures électroniques)</li>
                  <li>Horodatage des connexions</li>
                  <li>Logs d&apos;activité du portail</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Finalités */}
          <div className="glass-card rounded-2xl p-8">
            <h2 className="text-2xl font-semibold text-white mb-6">3. Finalités du Traitement</h2>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>Vos données sont traitées pour :</p>
              <ul className="list-disc pl-6 space-y-2 text-white/60">
                <li>La gestion de votre compte actionnaire</li>
                <li>La vérification de votre identité (KYC)</li>
                <li>Le respect des obligations légales (lutte anti-blanchiment)</li>
                <li>L&apos;envoi de communications relatives à votre investissement</li>
                <li>La signature électronique des documents contractuels</li>
                <li>La sécurisation de l&apos;accès au portail (2FA)</li>
              </ul>
            </div>
          </div>

          {/* Base légale */}
          <div className="glass-card rounded-2xl p-8">
            <h2 className="text-2xl font-semibold text-white mb-6">4. Base Légale</h2>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>Le traitement de vos données repose sur :</p>
              <ul className="list-disc pl-6 space-y-2 text-white/60">
                <li><strong className="text-white">L&apos;exécution du contrat</strong> (pacte d&apos;actionnaires)</li>
                <li><strong className="text-white">Le respect d&apos;obligations légales</strong> (KYC, lutte anti-blanchiment)</li>
                <li><strong className="text-white">Votre consentement</strong> (pour certaines communications)</li>
                <li><strong className="text-white">L&apos;intérêt légitime</strong> (sécurité du système)</li>
              </ul>
            </div>
          </div>

          {/* Conservation */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-green-500/20 rounded-xl flex-shrink-0">
                <Lock className="w-6 h-6 text-green-400" />
              </div>
              <h2 className="text-2xl font-semibold text-white">5. Durée de Conservation</h2>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>Vos données sont conservées :</p>
              <ul className="list-disc pl-6 space-y-2 text-white/60">
                <li><strong className="text-white">Données d&apos;identification :</strong> pendant toute la durée de votre participation + 5 ans</li>
                <li><strong className="text-white">Documents KYC :</strong> 5 ans après la fin de la relation</li>
                <li><strong className="text-white">Logs de connexion :</strong> 1 an</li>
                <li><strong className="text-white">Documents contractuels :</strong> 10 ans (archivage légal)</li>
              </ul>
            </div>
          </div>

          {/* Droits */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-purple-500/20 rounded-xl flex-shrink-0">
                <Eye className="w-6 h-6 text-purple-400" />
              </div>
              <h2 className="text-2xl font-semibold text-white">6. Vos Droits</h2>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>Conformément au RGPD, vous disposez des droits suivants :</p>
              <ul className="list-disc pl-6 space-y-2 text-white/60">
                <li><strong className="text-white">Droit d&apos;accès :</strong> obtenir une copie de vos données</li>
                <li><strong className="text-white">Droit de rectification :</strong> corriger des données inexactes</li>
                <li><strong className="text-white">Droit à l&apos;effacement :</strong> demander la suppression (sous conditions légales)</li>
                <li><strong className="text-white">Droit à la portabilité :</strong> recevoir vos données dans un format structuré</li>
                <li><strong className="text-white">Droit d&apos;opposition :</strong> vous opposer à certains traitements</li>
                <li><strong className="text-white">Droit de limitation :</strong> limiter le traitement de vos données</li>
              </ul>
              <p className="mt-4">
                Pour exercer ces droits, contactez-nous à : <a href="mailto:j.petin@harol.org" className="text-[#C5A052] hover:underline">j.petin@harol.org</a>
              </p>
            </div>
          </div>

          {/* Sécurité */}
          <div className="glass-card rounded-2xl p-8">
            <h2 className="text-2xl font-semibold text-white mb-6">7. Sécurité</h2>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>Nous mettons en œuvre les mesures suivantes :</p>
              <ul className="list-disc pl-6 space-y-2 text-white/60">
                <li>Chiffrement des données en transit (HTTPS/TLS)</li>
                <li>Authentification à deux facteurs (2FA)</li>
                <li>Stockage sécurisé des documents (Supabase)</li>
                <li>Contrôle d&apos;accès strict (Row Level Security)</li>
                <li>Déconnexion automatique après inactivité</li>
                <li>Journalisation des accès</li>
              </ul>
            </div>
          </div>

          {/* Contact */}
          <div className="glass-card rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-[#C5A052]/20 rounded-xl flex-shrink-0">
                <Mail className="w-6 h-6 text-[#C5A052]" />
              </div>
              <h2 className="text-2xl font-semibold text-white">8. Contact & Réclamation</h2>
            </div>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                Pour toute question concernant vos données personnelles :
              </p>
              <p>
                <strong className="text-white">Email :</strong> <a href="mailto:j.petin@harol.org" className="text-[#C5A052] hover:underline">j.petin@harol.org</a>
              </p>
              <p>
                Vous disposez également du droit d&apos;introduire une réclamation auprès de la <strong className="text-white">CNIL</strong> 
                (Commission Nationale de l&apos;Informatique et des Libertés) : <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer" className="text-[#C5A052] hover:underline">www.cnil.fr</a>
              </p>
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







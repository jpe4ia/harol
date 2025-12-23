'use client'

import Image from 'next/image'
import Link from 'next/link'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="relative bg-black border-t border-[#C5A052]/10">
      {/* Disclaimer obligatoire */}
      <div className="border-b border-white/5 py-4">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-white/40 text-xs text-center leading-relaxed">
            <strong className="text-[#C5A052]/70">Trading pour compte propre – Futures US</strong> – 
            Risque élevé de perte en capital – Aucun capital garanti – Aucun conseil en investissement – Actionnaires uniquement.
          </p>
        </div>
      </div>

      <div className="py-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8">
            {/* Logo et présentation */}
            <div className="md:col-span-2">
              <Link href="/" className="flex items-center mb-4">
                <Image
                  src="/logo.png"
                  alt="HAROL"
                  width={160}
                  height={70}
                  className="object-contain h-14 md:h-16 w-auto"
                />
              </Link>
              <p className="text-white/40 text-sm leading-relaxed max-w-md">
                HAROL est une société exerçant une activité de trading pour compte propre sur instruments financiers, 
                notamment sur les marchés de Futures US. Les personnes participant au capital le font exclusivement en qualité d&apos;actionnaires.
              </p>
            </div>

            {/* Liens rapides */}
            <div>
              <h4 className="text-white font-semibold mb-4 text-sm tracking-wider">INFORMATIONS</h4>
              <ul className="space-y-2">
                <li>
                  <Link href="/risques" className="text-white/40 hover:text-[#C5A052] text-sm transition-colors">
                    Avertissement sur les risques
                  </Link>
                </li>
                <li>
                  <Link href="/mentions-legales" className="text-white/40 hover:text-[#C5A052] text-sm transition-colors">
                    Mentions légales
                  </Link>
                </li>
                <li>
                  <Link href="/confidentialite" className="text-white/40 hover:text-[#C5A052] text-sm transition-colors">
                    Politique de confidentialité
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h4 className="text-white font-semibold mb-4 text-sm tracking-wider">CONTACT</h4>
              <ul className="space-y-2">
                <li>
                  <a href="mailto:j.petin@harol.org" className="text-white/40 hover:text-[#C5A052] text-sm transition-colors">
                    j.petin@harol.org
                  </a>
                </li>
                <li>
                  <Link href="/client" className="text-white/40 hover:text-[#C5A052] text-sm transition-colors">
                    Portail Actionnaire
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Copyright et version */}
          <div className="mt-10 pt-6 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-white/30 text-xs">
              © {currentYear} HAROL. Tous droits réservés. HAROL SASU - 989 053 418 R.C.S. Grasse
            </p>
            <p className="text-white/20 text-xs">
              Disclaimer v1.0 – 12/2025
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}

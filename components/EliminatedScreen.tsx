'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { XCircle, LogOut, Mail } from 'lucide-react'
import { createClient } from '@/lib/supabase'

interface EliminatedScreenProps {
  reasons: string[]
}

export default function EliminatedScreen({ reasons }: EliminatedScreenProps) {
  const router = useRouter()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="flex justify-end mb-8">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            Se déconnecter
          </button>
        </div>

        <div className="text-center mb-8">
          <Image
            src="/logo.png"
            alt="HAROL"
            width={180}
            height={60}
            className="mx-auto"
          />
        </div>

        <div className="glass-card rounded-xl p-8">
          <div className="text-center mb-6">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center">
              <XCircle className="w-10 h-10 text-red-400" />
            </div>
            
            <h1 className="text-2xl font-serif text-white mb-3">
              Profil non éligible
            </h1>
            
            <p className="text-white/60">
              Nous ne sommes malheureusement pas en mesure de donner suite à votre demande d&apos;investissement.
            </p>
          </div>

          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6">
            <p className="text-red-400 text-sm font-medium mb-3">
              Critères non satisfaits :
            </p>
            <ul className="space-y-2">
              {reasons.map((reason, index) => (
                <li key={index} className="text-white/70 text-sm flex items-start gap-2">
                  <span className="text-red-400">•</span>
                  {reason}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white/5 rounded-lg p-4 mb-6">
            <p className="text-white/50 text-sm">
              En cas de refus, HAROL se réserve le droit de ne pas motiver davantage sa décision. 
              Cette décision est définitive et sans recours.
            </p>
          </div>

          <div className="text-center">
            <p className="text-white/40 text-sm mb-4">
              Si vous pensez qu&apos;il s&apos;agit d&apos;une erreur :
            </p>
            <a
              href="mailto:j.petin@harol.org"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
            >
              <Mail className="w-4 h-4" />
              Contacter HAROL
            </a>
          </div>
        </div>

        <p className="text-center text-white/30 text-xs mt-8">
          © {new Date().getFullYear()} HAROL. Tous droits réservés.
        </p>
      </div>
    </div>
  )
}







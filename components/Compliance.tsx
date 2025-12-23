'use client'

import { useEffect, useRef, useState } from 'react'
import { ShieldCheck, Building2, Eye, Ban } from 'lucide-react'

const compliance = [
  {
    icon: ShieldCheck,
    title: 'Contrôles Internes des Risques',
    description: "Mise en œuvre de contrôles internes rigoureux pour la gestion proactive des risques inhérents à nos stratégies de trading. Surveillance continue des positions et des expositions.",
  },
  {
    icon: Building2,
    title: 'Gouvernance des Activités de Trading',
    description: "Un cadre de gouvernance solide assure une prise de décision responsable et le respect des politiques internes, encadrant toutes nos opérations de trading.",
  },
  {
    icon: Eye,
    title: 'Transparence et Intégrité',
    description: "Nous opérons avec la plus grande transparence envers nos actionnaires. Notre activité de trading pour compte propre est menée avec rigueur et éthique professionnelle.",
  },
]

export default function Compliance() {
  const [isVisible, setIsVisible] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold: 0.2 }
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <section ref={sectionRef} id="conformite" className="relative py-32 bg-[#0a0a0a]">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className={`text-center mb-20 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl font-light mb-6">
            <span className="text-white">Conformité et </span>
            <span className="text-gold-gradient italic">Rigueur</span>
          </h2>
          <div className="section-divider mx-auto mb-8" />
          <p className="text-white/50 text-lg max-w-2xl mx-auto">
            Un engagement fort envers la transparence et le respect des normes les plus strictes 
            dans notre activité de trading pour compte propre.
          </p>
        </div>

        {/* Compliance Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          {compliance.map((item, index) => (
            <div
              key={item.title}
              className={`relative group transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
              style={{ transitionDelay: `${index * 150}ms` }}
            >
              {/* Card */}
              <div className="h-full bg-gradient-to-br from-[#C5A052]/10 to-transparent rounded-xl p-8 border border-[#C5A052]/20 hover:border-[#C5A052]/40 transition-all duration-300">
                {/* Number badge */}
                <div className="absolute -top-4 -right-4 w-12 h-12 bg-[#C5A052] rounded-full flex items-center justify-center">
                  <span className="text-black font-bold">{String(index + 1).padStart(2, '0')}</span>
                </div>

                {/* Icon */}
                <div className="w-14 h-14 rounded-lg bg-[#C5A052]/20 flex items-center justify-center mb-6">
                  <item.icon className="w-7 h-7 text-[#C5A052]" />
                </div>
                
                {/* Content */}
                <h3 className="font-serif text-xl text-white mb-4 font-light">
                  {item.title}
                </h3>
                <p className="text-white/50 leading-relaxed text-sm">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* No Crypto Badge */}
        <div 
          className={`flex justify-center transition-all duration-1000 delay-500 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          <div className="glass-card rounded-full px-10 py-5 inline-flex items-center gap-5">
            <div className="w-14 h-14 bg-[#C5A052]/20 rounded-full flex items-center justify-center">
              <Ban className="w-7 h-7 text-[#C5A052]" />
            </div>
            <div>
              <div className="text-xs text-white/40 uppercase tracking-wider">Information importante</div>
              <div className="font-serif text-lg text-white font-light">
                Nous ne tradons pas les cryptomonnaies
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

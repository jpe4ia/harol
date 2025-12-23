'use client'

import { useEffect, useRef, useState } from 'react'
import { Brain, LineChart, ShieldCheck } from 'lucide-react'

const approaches = [
  {
    icon: Brain,
    title: 'Stratégies Quantitatives Avancées',
    description: "Nos modèles propriétaires exploitent des algorithmes sophistiqués pour identifier des opportunités de trading sur les marchés mondiaux, basés sur l'analyse de données massives et des patterns complexes.",
  },
  {
    icon: LineChart,
    title: 'Analyse Technique et Fondamentale',
    description: "Nous combinons une analyse technique approfondie des graphiques et des indicateurs avec une évaluation fondamentale rigoureuse pour une prise de décision éclairée et une compréhension holistique du marché.",
  },
  {
    icon: ShieldCheck,
    title: 'Gestion des Risques Stricte',
    description: "HAROL applique des protocoles de gestion des risques extrêmement rigoureux pour protéger le capital. Nous définissons des limites strictes de perte et de taille de position, assurant une approche disciplinée et la préservation de vos investissements.",
  },
]

export default function Approach() {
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
    <section ref={sectionRef} id="approche" className="relative py-32 bg-[#0a0a0a]">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className={`text-center mb-20 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl font-light mb-6">
            <span className="text-white">Notre Approche de </span>
            <span className="text-gold-gradient italic">Trading</span>
          </h2>
          <div className="section-divider mx-auto" />
        </div>

        {/* Approaches */}
        <div className="space-y-8">
          {approaches.map((approach, index) => (
            <div
              key={approach.title}
              className={`glass-card rounded-xl p-8 md:p-10 transition-all duration-700 hover:border-[#C5A052]/30 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
              style={{ transitionDelay: `${index * 200}ms` }}
            >
              <div className="flex flex-col md:flex-row items-start gap-8">
                {/* Number & Icon */}
                <div className="flex items-center gap-6">
                  <span className="text-6xl font-serif text-[#C5A052]/20 font-light">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="w-16 h-16 rounded-full bg-[#C5A052]/10 flex items-center justify-center">
                    <approach.icon className="w-8 h-8 text-[#C5A052]" />
                  </div>
                </div>
                
                {/* Content */}
                <div className="flex-1">
                  <h3 className="font-serif text-2xl md:text-3xl text-white mb-4 font-light">
                    {approach.title}
                  </h3>
                  <p className="text-white/50 leading-relaxed text-lg">
                    {approach.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

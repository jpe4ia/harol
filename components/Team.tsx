'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Lightbulb, BarChart2, Monitor } from 'lucide-react'

const expertise = [
  {
    icon: Lightbulb,
    title: 'Développement de Stratégies Propriétaires',
    description: "Notre équipe excelle dans la conception et l'optimisation de modèles de trading quantitatifs et de stratégies propriétaires, exploitant des algorithmes avancés pour identifier des opportunités uniques.",
  },
  {
    icon: BarChart2,
    title: "Maîtrise de l'Analyse de Marché",
    description: "Avec une expertise approfondie en analyse technique et fondamentale, nos traders décryptent les dynamiques du marché pour anticiper les mouvements et adapter nos positions avec agilité et précision.",
  },
  {
    icon: Monitor,
    title: 'Technologie de Trading Avancée',
    description: "Nous utilisons des plateformes de trading de pointe et une infrastructure technologique robuste, garantissant une exécution rapide et efficace de nos stratégies.",
  },
]

export default function Team() {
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
    <section ref={sectionRef} id="equipe" className="relative py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <Image
          src="/team-bg.jpg"
          alt="Team Background"
          fill
          className="object-cover"
          quality={85}
        />
        <div className="absolute inset-0 bg-black/90" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className={`text-center mb-20 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl font-light mb-6">
            <span className="text-white">Notre Équipe </span>
            <span className="text-gold-gradient italic">d&apos;Experts</span>
          </h2>
          <div className="section-divider mx-auto mb-8" />
          <p className="text-white/50 text-lg max-w-2xl mx-auto">
            Des professionnels passionnés par les marchés financiers et l&apos;innovation technologique.
          </p>
        </div>

        {/* Expertise Grid */}
        <div className="grid md:grid-cols-3 gap-8">
          {expertise.map((item, index) => (
            <div
              key={item.title}
              className={`glass-card rounded-xl p-10 text-center transition-all duration-700 hover:border-[#C5A052]/30 hover:transform hover:-translate-y-2 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
              style={{ transitionDelay: `${index * 150}ms` }}
            >
              {/* Icon */}
              <div className="relative w-24 h-24 mx-auto mb-8">
                <div className="absolute inset-0 bg-gradient-to-br from-[#C5A052]/20 to-transparent rounded-2xl rotate-6" />
                <div className="absolute inset-0 bg-[#0a0a0a] rounded-2xl flex items-center justify-center border border-[#C5A052]/20">
                  <item.icon className="w-10 h-10 text-[#C5A052]" />
                </div>
              </div>
              
              {/* Content */}
              <h3 className="font-serif text-xl text-white mb-4 font-light">
                {item.title}
              </h3>
              <p className="text-white/50 leading-relaxed text-sm">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

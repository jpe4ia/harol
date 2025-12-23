'use client'

import { useEffect, useRef, useState } from 'react'
import { Award, Shield, Target } from 'lucide-react'

const values = [
  {
    icon: Award,
    title: 'Excellence',
    description: 'Performance optimale et rigoureuse dans nos stratégies de trading.',
  },
  {
    icon: Shield,
    title: 'Intégrité',
    description: 'Rigueur éthique et conformité dans toutes nos opérations financières.',
  },
  {
    icon: Target,
    title: 'Performance',
    description: "Recherche constante de l'excellence et de l'optimisation des rendements.",
  },
]

export default function Values() {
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
    <section ref={sectionRef} id="valeurs" className="relative py-32 bg-[#0a0a0a]">
      {/* Background texture */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #C5A052 1px, transparent 0)`,
          backgroundSize: '40px 40px',
        }} />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className={`text-center mb-20 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl font-light mb-6">
            <span className="text-gold-gradient italic">Notre Vision</span>
            <span className="text-white"> et Nos Valeurs</span>
          </h2>
          <div className="section-divider mx-auto mb-8" />
          <p className="text-white/50 text-lg max-w-2xl mx-auto leading-relaxed">
            Notre mission chez HAROL est de négocier exclusivement avec notre propre 
            capital sur les marchés financiers.
          </p>
        </div>

        {/* Values Grid */}
        <div className="grid md:grid-cols-3 gap-8">
          {values.map((value, index) => (
            <div
              key={value.title}
              className={`glass-card rounded-lg p-10 text-center transition-all duration-700 hover:transform hover:-translate-y-2 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
              style={{ transitionDelay: `${index * 150}ms` }}
            >
              {/* Icon */}
              <div className="w-20 h-20 mx-auto mb-8 relative">
                <div className="absolute inset-0 bg-[#C5A052]/10 rounded-full" />
                <div className="absolute inset-2 bg-[#C5A052]/20 rounded-full flex items-center justify-center">
                  <value.icon className="w-8 h-8 text-[#C5A052]" />
                </div>
              </div>
              
              {/* Content */}
              <h3 className="font-serif text-2xl text-white mb-4 font-light">
                {value.title}
              </h3>
              <p className="text-white/50 leading-relaxed">
                {value.description}
              </p>
            </div>
          ))}
        </div>

        {/* Mission Statement */}
        <div 
          className={`mt-20 glass-card rounded-lg p-10 md:p-14 text-center transition-all duration-1000 delay-500 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          <p className="text-lg md:text-xl text-white/70 leading-relaxed max-w-4xl mx-auto italic font-serif">
            &ldquo;Notre objectif est d&apos;atteindre une <span className="text-[#C5A052]">performance optimale</span> grâce 
            à une gestion rigoureuse des risques, à l&apos;innovation stratégique et à 
            l&apos;<span className="text-[#C5A052]">excellence opérationnelle</span>.&rdquo;
          </p>
        </div>
      </div>
    </section>
  )
}

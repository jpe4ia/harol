'use client'

import { useState, useEffect, useRef } from 'react'
import { ChevronDown } from 'lucide-react'

const faqs = [
  {
    question: 'Comment puis-je investir dans HAROL ?',
    answer: "La seule manière d'investir dans HAROL est de devenir actionnaire de l'entreprise. En tant que firme de trading propriétaire, nous opérons exclusivement avec nos propres capitaux et ne gérons pas de fonds tiers. Les investisseurs intéressés peuvent donc acquérir des actions de la société pour participer à notre croissance.",
  },
  {
    question: "Qu'est-ce que le trading propriétaire ?",
    answer: "Le trading propriétaire consiste pour une firme à négocier directement des instruments financiers en utilisant son propre capital. L'objectif est de générer des bénéfices directement à partir des mouvements du marché, plutôt que de percevoir des commissions sur les transactions des clients.",
  },
  {
    question: 'Quels sont les avantages de devenir actionnaire ?',
    answer: "Devenir actionnaire de HAROL vous permet de participer directement aux performances financières d'une firme de trading propriétaire. Vous bénéficiez potentiellement des profits générés par nos stratégies de trading sophistiquées, et vous faites partie d'une entreprise innovante dans un secteur dynamique, sans les complexités de la gestion directe de fonds d'investissement.",
  },
]

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)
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
    <section ref={sectionRef} id="faq" className="relative py-32 bg-black">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `linear-gradient(#C5A052 1px, transparent 1px), linear-gradient(90deg, #C5A052 1px, transparent 1px)`,
          backgroundSize: '50px 50px',
        }} />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-6">
        {/* Section Header */}
        <div className={`text-center mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl font-light mb-6">
            <span className="text-white">Questions </span>
            <span className="text-gold-gradient italic">Fréquentes</span>
          </h2>
          <div className="section-divider mx-auto" />
        </div>

        {/* FAQ Items */}
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className={`glass-card rounded-xl overflow-hidden transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              } ${openIndex === index ? 'border-[#C5A052]/30' : ''}`}
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="w-full p-6 md:p-8 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
              >
                <span className="font-serif text-lg md:text-xl text-white font-light pr-4">
                  {faq.question}
                </span>
                <div
                  className={`flex-shrink-0 w-10 h-10 rounded-full border border-[#C5A052]/30 flex items-center justify-center transition-all duration-300 ${
                    openIndex === index ? 'bg-[#C5A052] rotate-180' : ''
                  }`}
                >
                  <ChevronDown className={`w-5 h-5 ${openIndex === index ? 'text-black' : 'text-[#C5A052]'}`} />
                </div>
              </button>
              
              <div
                className={`overflow-hidden transition-all duration-300 ${
                  openIndex === index ? 'max-h-96' : 'max-h-0'
                }`}
              >
                <div className="px-6 md:px-8 pb-6 md:pb-8">
                  <div className="pt-2 border-t border-white/10">
                    <p className="text-white/60 leading-relaxed pt-4">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

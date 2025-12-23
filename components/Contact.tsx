'use client'

import { useEffect, useRef, useState } from 'react'
import { Phone, Mail, Clock, MapPin, ArrowUpRight } from 'lucide-react'

export default function Contact() {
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
    <section ref={sectionRef} id="contact" className="relative py-32 bg-[#0a0a0a]">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className={`text-center mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl font-light mb-6">
            <span className="text-white">Nos </span>
            <span className="text-gold-gradient italic">Coordonnées</span>
          </h2>
          <div className="section-divider mx-auto mb-8" />
          <p className="text-white/50 text-lg max-w-3xl mx-auto">
            HAROL est une firme de trading propriétaire qui négocie exclusivement avec ses propres capitaux. 
            La seule possibilité d&apos;investir est de devenir actionnaire de HAROL.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Contact Info */}
          <div className={`transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-8'}`}>
            <h3 className="font-serif text-2xl text-white mb-8 font-light">
              Contact pour les demandes générales et les partenariats
            </h3>
            
            {/* Contact Cards */}
            <div className="space-y-4">
              <a
                href="tel:0643856935"
                className="group flex items-center gap-5 glass-card rounded-xl p-5 hover:border-[#C5A052]/30 transition-all duration-300"
              >
                <div className="w-14 h-14 rounded-xl bg-[#C5A052]/10 flex items-center justify-center group-hover:bg-[#C5A052]/20 transition-colors">
                  <Phone className="w-6 h-6 text-[#C5A052]" />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-white/40 uppercase tracking-wider">Téléphone</div>
                  <div className="text-white font-light text-lg">06 43 85 69 35</div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-white/20 group-hover:text-[#C5A052] transition-colors" />
              </a>
              
              <a
                href="mailto:j.petin@harol.org"
                className="group flex items-center gap-5 glass-card rounded-xl p-5 hover:border-[#C5A052]/30 transition-all duration-300"
              >
                <div className="w-14 h-14 rounded-xl bg-[#C5A052]/10 flex items-center justify-center group-hover:bg-[#C5A052]/20 transition-colors">
                  <Mail className="w-6 h-6 text-[#C5A052]" />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-white/40 uppercase tracking-wider">Email</div>
                  <div className="text-white font-light text-lg">j.petin@harol.org</div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-white/20 group-hover:text-[#C5A052] transition-colors" />
              </a>
              
              <div className="flex items-center gap-5 glass-card rounded-xl p-5">
                <div className="w-14 h-14 rounded-xl bg-[#C5A052]/10 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-[#C5A052]" />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-white/40 uppercase tracking-wider">Horaires</div>
                  <div className="text-white font-light text-lg">Lundi au Vendredi, 9h-18h</div>
                </div>
              </div>
            </div>
          </div>

          {/* Address Card */}
          <div className={`transition-all duration-1000 delay-400 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-8'}`}>
            <div className="h-full bg-gradient-to-br from-[#C5A052]/20 via-[#C5A052]/5 to-transparent rounded-2xl p-8 border border-[#C5A052]/20">
              <div className="flex items-start gap-5 mb-8">
                <div className="w-14 h-14 rounded-xl bg-[#C5A052]/20 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-6 h-6 text-[#C5A052]" />
                </div>
                <div>
                  <div className="text-xs text-white/40 uppercase tracking-wider mb-2">Adresse</div>
                  <div className="font-serif text-3xl text-[#C5A052] font-light">HAROL</div>
                  <div className="text-white/60 mt-3 leading-relaxed">
                    1639 avenue Emile Hugues<br />
                    06 140 Vence, France
                  </div>
                </div>
              </div>
              
              {/* Map Placeholder */}
              <div className="relative h-48 rounded-xl bg-black/50 overflow-hidden mb-6 border border-[#C5A052]/10">
                <div className="absolute inset-0 opacity-20" style={{
                  backgroundImage: `radial-gradient(circle at 1px 1px, #C5A052 1px, transparent 0)`,
                  backgroundSize: '20px 20px',
                }} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="w-8 h-8 text-[#C5A052] mx-auto mb-2 animate-bounce" />
                    <p className="text-white/50 text-sm">Vence, Côte d&apos;Azur</p>
                  </div>
                </div>
              </div>
              
              {/* Company info */}
              <div className="pt-6 border-t border-[#C5A052]/20 text-center">
                <p className="text-white/40 text-sm">
                  HAROL SASU - 989 053 418 R.C.S. Grasse
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

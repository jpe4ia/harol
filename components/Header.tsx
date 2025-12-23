'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Menu, X, User, Briefcase } from 'lucide-react'

const navigation = [
  { name: 'Accueil', href: '#hero' },
  { name: 'Valeurs', href: '#valeurs' },
  { name: 'Performance', href: '#performance' },
  { name: 'Approche', href: '#approche' },
  { name: 'Conformité', href: '#conformite' },
  { name: 'FAQ', href: '#faq' },
  { name: 'Contact', href: '#contact' },
  { name: 'Recrute', href: '/recrute', isExternal: true },
]

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 100)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled 
          ? 'bg-black/95 backdrop-blur-md py-2 shadow-lg shadow-black/20' 
          : 'bg-transparent py-3'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        {/* Logo avec espacement - 20% plus grand */}
        <a href="#hero" className="flex items-center mr-[37px]">
          <Image
            src="/logo.png"
            alt="HAROL"
            width={216}
            height={96}
            className={`object-contain transition-all duration-300 ${isScrolled ? 'h-16 w-auto' : 'h-20 md:h-24 w-auto'}`}
          />
        </a>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-6 xl:gap-8">
          {navigation.map((item) => (
            item.isExternal ? (
              <Link
                key={item.name}
                href={item.href}
                className="text-xs font-medium tracking-wider uppercase text-[#C5A052] hover:text-[#C5A052]/80 transition-colors duration-300 flex items-center gap-1"
              >
                <Briefcase className="w-3.5 h-3.5" />
                {item.name}
              </Link>
            ) : (
              <a
                key={item.name}
                href={item.href}
                className="text-xs font-medium tracking-wider uppercase text-white/60 hover:text-[#C5A052] transition-colors duration-300"
              >
                {item.name}
              </a>
            )
          ))}
        </div>

        {/* CTA Buttons - décalés vers la droite */}
        <div className="hidden md:flex items-center gap-3 ml-10">
          {/* Portail Actionnaire */}
          <Link
            href="/client"
            className="flex items-center gap-2 text-xs font-medium tracking-wider uppercase text-white/70 hover:text-[#C5A052] transition-colors duration-300 border border-white/20 hover:border-[#C5A052]/50 rounded-sm py-3 px-5"
          >
            <User className="w-4 h-4" />
            Portail Actionnaire
          </Link>
          
          {/* Devenir Actionnaire */}
          <a
            href="#contact"
            className="btn-gold text-xs rounded-sm py-3 px-6"
          >
            Devenir Actionnaire
          </a>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="lg:hidden p-2 text-[#C5A052]"
        >
          {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </nav>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-black/98 backdrop-blur-md border-t border-[#C5A052]/10">
          <div className="p-6 space-y-4">
            {navigation.map((item) => (
              item.isExternal ? (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-[#C5A052] hover:text-[#C5A052]/80 transition-colors py-3 border-b border-[#C5A052]/20 text-sm tracking-wider uppercase"
                >
                  <Briefcase className="w-4 h-4" />
                  HAROL {item.name}
                </Link>
              ) : (
                <a
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block text-white/70 hover:text-[#C5A052] transition-colors py-3 border-b border-white/5 text-sm tracking-wider uppercase"
                >
                  {item.name}
                </a>
              )
            ))}
            <div className="flex flex-col gap-3 pt-4">
              <Link
                href="/client"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 w-full text-center border border-white/20 text-white/70 py-3 rounded-sm text-sm tracking-wider uppercase"
              >
                <User className="w-4 h-4" />
                Portail Actionnaire
              </Link>
              <a
                href="#contact"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block w-full text-center btn-gold rounded-sm text-sm"
              >
                Devenir Actionnaire
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

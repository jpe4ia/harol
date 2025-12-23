'use client'

import Header from '@/components/Header'
import Hero from '@/components/Hero'
import Values from '@/components/Values'
import Performance from '@/components/Performance'
import TrackRecord from '@/components/TrackRecord'
import Approach from '@/components/Approach'
import Team from '@/components/Team'
import Compliance from '@/components/Compliance'
import FAQ from '@/components/FAQ'
import Contact from '@/components/Contact'
import Footer from '@/components/Footer'

export default function Home() {
  return (
    <main className="overflow-hidden">
      <Header />
      <Hero />
      <Values />
      <Performance />
      <TrackRecord />
      <Approach />
      <Team />
      <Compliance />
      <FAQ />
      <Contact />
      <Footer />
    </main>
  )
}

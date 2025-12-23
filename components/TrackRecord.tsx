'use client'

import { useEffect, useRef, useState } from 'react'
import { BarChart3, Activity, PieChart } from 'lucide-react'

// Barres animées pour le reporting mensuel
function MonthlyBars() {
  const [data, setData] = useState<{height: number, positive: boolean}[]>([])
  
  useEffect(() => {
    const generate = () => {
      const newData = []
      for (let i = 0; i < 12; i++) {
        const positive = Math.random() > 0.2
        newData.push({
          height: 30 + Math.random() * 60,
          positive
        })
      }
      setData(newData)
    }
    generate()
    const interval = setInterval(generate, 4000)
    return () => clearInterval(interval)
  }, [])

  const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

  return (
    <div className="h-full flex flex-col justify-end">
      <div className="flex-1 flex items-end justify-between gap-2 px-1">
        {data.map((bar, i) => (
          <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
            <div 
              className={`w-full min-w-[12px] rounded-t-sm transition-all duration-700 ${
                bar.positive 
                  ? 'bg-gradient-to-t from-green-600 to-green-400 shadow-lg shadow-green-500/20' 
                  : 'bg-gradient-to-t from-red-600 to-red-400 shadow-lg shadow-red-500/20'
              }`}
              style={{ height: `${bar.height}%`, minHeight: '20px' }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between px-1 mt-3 border-t border-white/10 pt-2">
        {months.map((m, i) => (
          <span key={i} className="text-[10px] text-white/50 flex-1 text-center font-medium">{m}</span>
        ))}
      </div>
    </div>
  )
}

// Ligne animée évolution capital - TENDANCE ASCENDANTE
function CapitalLine() {
  const [path, setPath] = useState('')
  const [areaPath, setAreaPath] = useState('')
  
  useEffect(() => {
    const generate = () => {
      const points: {x: number, y: number}[] = []
      let y = 75 + Math.random() * 10
      const trend = -2.5
      
      for (let x = 0; x <= 100; x += 5) {
        const noise = (Math.random() - 0.5) * 12
        y = Math.max(10, Math.min(90, y + trend + noise))
        points.push({ x, y })
      }
      
      if (points[points.length - 1].y > points[0].y - 20) {
        points[points.length - 1].y = points[0].y - 30 - Math.random() * 15
      }
      
      const linePath = points.map((p, i) => 
        i === 0 ? `M${p.x},${p.y}` : `L${p.x},${p.y}`
      ).join(' ')
      
      const area = linePath + ` L100,100 L0,100 Z`
      
      setPath(linePath)
      setAreaPath(area)
    }
    generate()
    const interval = setInterval(generate, 3500)
    return () => clearInterval(interval)
  }, [])

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C5A052" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#C5A052" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#C5A052" stopOpacity="0.5" />
          <stop offset="50%" stopColor="#C5A052" stopOpacity="1" />
          <stop offset="100%" stopColor="#22c55e" stopOpacity="1" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <path d={areaPath} fill="url(#areaGrad)" className="transition-all duration-1000" />
      <path d={path} fill="none" stroke="url(#lineGrad)" strokeWidth="2" strokeLinecap="round" filter="url(#glow)" className="transition-all duration-1000" />
    </svg>
  )
}

// Donut chart animé
function AllocationChart() {
  const [segments, setSegments] = useState<{value: number, color: string}[]>([])
  
  useEffect(() => {
    const generate = () => {
      const colors = ['#C5A052', '#22c55e', '#3b82f6', '#64748b']
      const values = [35 + Math.random() * 15, 20 + Math.random() * 10, 15 + Math.random() * 10]
      values.push(100 - values.reduce((a, b) => a + b, 0))
      setSegments(values.map((v, i) => ({ value: v, color: colors[i] })))
    }
    generate()
    const interval = setInterval(generate, 5000)
    return () => clearInterval(interval)
  }, [])

  const radius = 40
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg viewBox="0 0 100 100" className="w-32 h-32">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#1a1a1a" strokeWidth="10" />
        {segments.map((seg, i) => {
          const strokeDasharray = `${(seg.value / 100) * circumference} ${circumference}`
          const strokeDashoffset = -offset
          offset += (seg.value / 100) * circumference
          return (
            <circle key={i} cx="50" cy="50" r={radius} fill="none" stroke={seg.color} strokeWidth="10"
              strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 50 50)" className="transition-all duration-1000" />
          )
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-white/40 text-[10px]">Allocation</span>
      </div>
      <div className="absolute bottom-0 left-0 right-0 flex justify-center gap-3 text-[8px]">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#C5A052]" /><span className="text-white/40">Futures</span></span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" /><span className="text-white/40">Actions</span></span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /><span className="text-white/40">Cash</span></span>
      </div>
    </div>
  )
}

export default function TrackRecord() {
  const [isVisible, setIsVisible] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setIsVisible(true) }, { threshold: 0.2 })
    if (sectionRef.current) observer.observe(sectionRef.current)
    return () => observer.disconnect()
  }, [])

  return (
    <section ref={sectionRef} id="trackrecord" className="relative py-32 bg-black">
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{ backgroundImage: `radial-gradient(circle at 1px 1px, #C5A052 1px, transparent 0)`, backgroundSize: '40px 40px' }} />
      </div>
      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <div className={`text-center mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl font-light mb-6">
            <span className="text-white">Suivi </span><span className="text-gold-gradient italic">Actionnaire</span>
          </h2>
          <div className="section-divider mx-auto mb-8" />
          <p className="text-white/50 text-lg max-w-2xl mx-auto">Nos actionnaires bénéficient d&apos;un reporting régulier et d&apos;outils de suivi dédiés.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <div className={`glass-card rounded-xl p-6 transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#C5A052]/20 flex items-center justify-center"><BarChart3 className="w-5 h-5 text-[#C5A052]" /></div>
              <h3 className="text-white font-light">Reporting Mensuel</h3>
            </div>
            <div className="h-48"><MonthlyBars /></div>
            <p className="text-white/40 text-xs mt-2 text-center">Suivi détaillé des opérations</p>
          </div>
          <div className={`glass-card rounded-xl p-6 transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#C5A052]/20 flex items-center justify-center"><Activity className="w-5 h-5 text-[#C5A052]" /></div>
              <h3 className="text-white font-light">Évolution Capital</h3>
            </div>
            <div className="h-48"><CapitalLine /></div>
            <p className="text-white/40 text-xs mt-2 text-center">Visualisation en temps réel</p>
          </div>
          <div className={`glass-card rounded-xl p-6 transition-all duration-1000 delay-400 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#C5A052]/20 flex items-center justify-center"><PieChart className="w-5 h-5 text-[#C5A052]" /></div>
              <h3 className="text-white font-light">Répartition</h3>
            </div>
            <div className="h-48"><AllocationChart /></div>
            <p className="text-white/40 text-xs mt-2 text-center">Diversification du portefeuille</p>
          </div>
        </div>
        <p className={`text-center text-white/30 text-xs mt-12 max-w-xl mx-auto transition-all duration-1000 delay-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
          Les visualisations ci-dessus sont purement illustratives. Les actionnaires reçoivent un accès à leur espace personnel avec les données réelles.
        </p>
      </div>
    </section>
  )
}

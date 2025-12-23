'use client'

import { useEffect, useRef, useState } from 'react'
import { TrendingUp } from 'lucide-react'

// Fond animé Ichimoku
function IchimokuBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    const resize = () => {
      canvas.width = canvas.offsetWidth * 2
      canvas.height = canvas.offsetHeight * 2
      ctx.scale(2, 2)
    }
    resize()
    window.addEventListener('resize', resize)
    
    // Générer les données de prix
    let prices: number[] = []
    let basePrice = 21500
    for (let i = 0; i < 200; i++) {
      basePrice += (Math.random() - 0.48) * 15
      prices.push(basePrice)
    }
    
    // Calculer Ichimoku
    const tenkanPeriod = 9
    const kijunPeriod = 26
    const senkouBPeriod = 52
    
    const calcMidpoint = (data: number[], period: number, index: number) => {
      const slice = data.slice(Math.max(0, index - period + 1), index + 1)
      return (Math.max(...slice) + Math.min(...slice)) / 2
    }
    
    let offset = 0
    let animationId: number
    
    const draw = () => {
      const w = canvas.offsetWidth
      const h = canvas.offsetHeight
      
      ctx.clearRect(0, 0, w, h)
      
      // Décalage pour animation
      offset += 0.3
      if (offset >= 1) {
        offset = 0
        prices.shift()
        const lastPrice = prices[prices.length - 1]
        prices.push(lastPrice + (Math.random() - 0.48) * 15)
      }
      
      const visiblePrices = prices.slice(-100)
      const minPrice = Math.min(...visiblePrices) - 20
      const maxPrice = Math.max(...visiblePrices) + 20
      const priceRange = maxPrice - minPrice
      
      const toY = (price: number) => h - ((price - minPrice) / priceRange) * h * 0.9 - h * 0.05
      const toX = (i: number) => (i / 100) * w - offset * (w / 100)
      
      // Calculer les lignes Ichimoku
      const tenkan: number[] = []
      const kijun: number[] = []
      const senkouA: number[] = []
      const senkouB: number[] = []
      
      for (let i = 0; i < visiblePrices.length; i++) {
        const fullIndex = prices.length - 100 + i
        tenkan.push(calcMidpoint(prices, tenkanPeriod, fullIndex))
        kijun.push(calcMidpoint(prices, kijunPeriod, fullIndex))
        senkouA.push((tenkan[i] + kijun[i]) / 2)
        senkouB.push(calcMidpoint(prices, senkouBPeriod, fullIndex))
      }
      
      // Dessiner le nuage (Kumo)
      ctx.beginPath()
      for (let i = 0; i < visiblePrices.length; i++) {
        const x = toX(i)
        const y = toY(senkouA[i])
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      for (let i = visiblePrices.length - 1; i >= 0; i--) {
        const x = toX(i)
        const y = toY(senkouB[i])
        ctx.lineTo(x, y)
      }
      ctx.closePath()
      
      // Couleur du nuage selon tendance
      const gradient = ctx.createLinearGradient(0, 0, 0, h)
      if (senkouA[senkouA.length - 1] > senkouB[senkouB.length - 1]) {
        gradient.addColorStop(0, 'rgba(34, 197, 94, 0.15)')
        gradient.addColorStop(1, 'rgba(34, 197, 94, 0.02)')
      } else {
        gradient.addColorStop(0, 'rgba(239, 68, 68, 0.15)')
        gradient.addColorStop(1, 'rgba(239, 68, 68, 0.02)')
      }
      ctx.fillStyle = gradient
      ctx.fill()
      
      // Tenkan-sen (rouge)
      ctx.beginPath()
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)'
      ctx.lineWidth = 1.5
      for (let i = 0; i < tenkan.length; i++) {
        const x = toX(i)
        const y = toY(tenkan[i])
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      
      // Kijun-sen (bleu)
      ctx.beginPath()
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.7)'
      ctx.lineWidth = 1.5
      for (let i = 0; i < kijun.length; i++) {
        const x = toX(i)
        const y = toY(kijun[i])
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      
      // Senkou Span A (vert)
      ctx.beginPath()
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.5)'
      ctx.lineWidth = 1
      for (let i = 0; i < senkouA.length; i++) {
        const x = toX(i)
        const y = toY(senkouA[i])
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      
      // Senkou Span B (rouge foncé)
      ctx.beginPath()
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.5)'
      ctx.lineWidth = 1
      for (let i = 0; i < senkouB.length; i++) {
        const x = toX(i)
        const y = toY(senkouB[i])
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      
      // Bougies japonaises
      const candleWidth = w / 100 * 0.6
      for (let i = Math.max(0, visiblePrices.length - 60); i < visiblePrices.length; i++) {
        const open = i > 0 ? visiblePrices[i - 1] : visiblePrices[i]
        const close = visiblePrices[i]
        const high = Math.max(open, close) + Math.random() * 5
        const low = Math.min(open, close) - Math.random() * 5
        
        const x = toX(i)
        const isGreen = close >= open
        
        // Mèche
        ctx.beginPath()
        ctx.strokeStyle = isGreen ? 'rgba(34, 197, 94, 0.8)' : 'rgba(239, 68, 68, 0.8)'
        ctx.lineWidth = 1
        ctx.moveTo(x, toY(high))
        ctx.lineTo(x, toY(low))
        ctx.stroke()
        
        // Corps
        ctx.fillStyle = isGreen ? 'rgba(34, 197, 94, 0.9)' : 'rgba(239, 68, 68, 0.9)'
        const bodyTop = toY(Math.max(open, close))
        const bodyHeight = Math.abs(toY(open) - toY(close)) || 2
        ctx.fillRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight)
      }
      
      // Prix actuel
      const currentPrice = visiblePrices[visiblePrices.length - 1]
      ctx.fillStyle = '#C5A052'
      ctx.font = 'bold 14px monospace'
      ctx.fillText(currentPrice.toFixed(2), w - 70, toY(currentPrice) + 4)
      
      animationId = requestAnimationFrame(draw)
    }
    
    draw()
    
    return () => {
      window.removeEventListener('resize', resize)
      cancelAnimationFrame(animationId)
    }
  }, [])

  return (
    <canvas 
      ref={canvasRef} 
      className="absolute inset-0 w-full h-full"
      style={{ opacity: 0.6 }}
    />
  )
}

// Animation décorative de graphique - FLUIDE
function AnimatedChart() {
  const [isVisible, setIsVisible] = useState(false)
  
  useEffect(() => {
    setIsVisible(true)
  }, [])

  return (
    <div className="relative h-64 md:h-72">
      {/* Grid lines */}
      <div className="absolute inset-0">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="absolute w-full border-t border-[#C5A052]/10"
            style={{ top: `${i * 25}%` }}
          />
        ))}
      </div>
      
      {/* Chart SVG - Animation unique au chargement */}
      <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 800 300">
        <defs>
          <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C5A052" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#C5A052" stopOpacity="0" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        {/* Area fill */}
        <path
          d="M0,250 C80,245 120,230 200,220 C280,210 320,180 400,160 C480,140 520,120 600,90 C680,60 720,50 800,40 L800,300 L0,300 Z"
          fill="url(#goldGradient)"
          className={`transition-opacity duration-1000 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
        />
        
        {/* Main line */}
        <path
          d="M0,250 C80,245 120,230 200,220 C280,210 320,180 400,160 C480,140 520,120 600,90 C680,60 720,50 800,40"
          stroke="#C5A052"
          strokeWidth="3"
          fill="none"
          filter="url(#glow)"
          strokeLinecap="round"
          style={{
            strokeDasharray: 1200,
            strokeDashoffset: isVisible ? 0 : 1200,
            transition: 'stroke-dashoffset 2.5s ease-out'
          }}
        />
        
        {/* Static dots */}
        {isVisible && (
          <>
            <circle cx="200" cy="220" r="4" fill="#0a0a0a" stroke="#C5A052" strokeWidth="2" />
            <circle cx="400" cy="160" r="4" fill="#0a0a0a" stroke="#C5A052" strokeWidth="2" />
            <circle cx="600" cy="90" r="4" fill="#0a0a0a" stroke="#C5A052" strokeWidth="2" />
            <circle cx="800" cy="40" r="6" fill="#C5A052" />
          </>
        )}
      </svg>
    </div>
  )
}

// Bookmap animé (heatmap du carnet d'ordres)
function Bookmap() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isActive, setIsActive] = useState(false)
  
  useEffect(() => {
    setIsActive(true)
    const canvas = canvasRef.current
    if (!canvas) return
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    // Configuration
    const pricelevels = 40 // Niveaux de prix visibles
    const historyLength = 80 // Colonnes d'historique
    
    // Données initiales
    let orderData: number[][] = []
    let currentPrice = 20
    
    // Initialiser les données
    for (let t = 0; t < historyLength; t++) {
      const column: number[] = []
      for (let p = 0; p < pricelevels; p++) {
        // Plus de volume près du prix actuel
        const distFromMid = Math.abs(p - pricelevels / 2)
        const baseVolume = Math.max(0, 100 - distFromMid * 4)
        const randomVolume = Math.random() * 50
        column.push(baseVolume + randomVolume)
      }
      orderData.push(column)
    }
    
    let animationId: number
    let frame = 0
    
    const draw = () => {
      const w = canvas.width
      const h = canvas.height
      
      ctx.fillStyle = '#0a0a0a'
      ctx.fillRect(0, 0, w, h)
      
      frame++
      
      // Ajouter nouvelle colonne toutes les X frames
      if (frame % 3 === 0) {
        orderData.shift()
        
        // Nouvelle colonne avec variation
        const column: number[] = []
        currentPrice += (Math.random() - 0.5) * 0.5
        const priceIndex = Math.floor(pricelevels / 2 + currentPrice)
        
        for (let p = 0; p < pricelevels; p++) {
          const distFromPrice = Math.abs(p - priceIndex)
          let volume = Math.max(0, 120 - distFromPrice * 5) * Math.random()
          
          // Ajouter des "icebergs" aléatoires (gros ordres)
          if (Math.random() > 0.97) {
            volume += 150 + Math.random() * 100
          }
          
          column.push(volume)
        }
        orderData.push(column)
      }
      
      const cellW = w / historyLength
      const cellH = h / pricelevels
      
      // Dessiner la heatmap
      for (let t = 0; t < orderData.length; t++) {
        for (let p = 0; p < pricelevels; p++) {
          const volume = orderData[t][p]
          const x = t * cellW
          const y = p * cellH
          
          // Couleur basée sur le volume et la position (bid/ask)
          const midPoint = pricelevels / 2
          const intensity = Math.min(1, volume / 150)
          
          if (intensity > 0.05) {
            if (p < midPoint) {
              // Asks (rouge/orange)
              const r = Math.floor(180 + intensity * 75)
              const g = Math.floor(intensity * 80)
              const b = Math.floor(intensity * 40)
              ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.3 + intensity * 0.7})`
            } else {
              // Bids (vert/cyan)
              const r = Math.floor(intensity * 40)
              const g = Math.floor(120 + intensity * 100)
              const b = Math.floor(80 + intensity * 80)
              ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.3 + intensity * 0.7})`
            }
            
            ctx.fillRect(x, y, cellW + 1, cellH + 1)
            
            // Effet de brillance pour les gros ordres
            if (intensity > 0.7) {
              ctx.fillStyle = `rgba(255, 255, 255, ${(intensity - 0.7) * 0.5})`
              ctx.fillRect(x, y, cellW + 1, cellH + 1)
            }
          }
        }
      }
      
      // Ligne de prix actuel
      const priceY = (pricelevels / 2 + currentPrice) * cellH
      ctx.strokeStyle = '#C5A052'
      ctx.lineWidth = 2
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(0, priceY)
      ctx.lineTo(w, priceY)
      ctx.stroke()
      ctx.setLineDash([])
      
      // Prix actuel label
      ctx.fillStyle = '#C5A052'
      ctx.fillRect(w - 55, priceY - 10, 50, 20)
      ctx.fillStyle = '#000'
      ctx.font = 'bold 10px monospace'
      ctx.fillText('21485', w - 50, priceY + 4)
      
      animationId = requestAnimationFrame(draw)
    }
    
    draw()
    
    return () => {
      cancelAnimationFrame(animationId)
    }
  }, [])

  return (
    <div className="glass-card rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[#C5A052] font-semibold tracking-wider text-sm">BOOKMAP</h3>
        <span className="flex items-center gap-1 text-xs text-white/40">
          <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`} />
          Live
        </span>
      </div>
      
      <div className="relative h-64 md:h-72 bg-black rounded-lg overflow-hidden">
        <canvas 
          ref={canvasRef} 
          width={400} 
          height={280}
          className="w-full h-full"
        />
        
        {/* Labels */}
        <div className="absolute top-2 left-2 text-[10px] text-red-400/70 font-mono">ASKS</div>
        <div className="absolute bottom-2 left-2 text-[10px] text-green-400/70 font-mono">BIDS</div>
        <div className="absolute bottom-2 right-2 text-[10px] text-white/30 font-mono">← TIME</div>
      </div>
      
      <p className="text-[10px] text-white/30 mt-4 text-center">Heatmap de la liquidité du marché</p>
    </div>
  )
}

export default function Performance() {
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
    <section ref={sectionRef} id="performance" className="relative py-32 overflow-hidden">
      {/* Background Ichimoku animé */}
      <div className="absolute inset-0 bg-black">
        <IchimokuBackground />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/80" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className={`text-center mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="inline-flex items-center gap-3 mb-6">
            <div className="w-12 h-[1px] bg-[#C5A052]" />
            <TrendingUp className="w-5 h-5 text-[#C5A052]" />
            <span className="text-[#C5A052] text-sm tracking-[0.3em] uppercase">Notre Activité</span>
            <div className="w-12 h-[1px] bg-[#C5A052]" />
          </div>
          <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl font-light mb-6">
            <span className="text-white">Outils de </span>
            <span className="text-gold-gradient italic">Trading</span>
          </h2>
          <p className="text-white/50 text-lg max-w-2xl mx-auto leading-relaxed">
            Nous utilisons des outils de trading professionnels et des stratégies 
            quantitatives pour gérer notre capital avec rigueur.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 items-start">
          {/* Chart Card */}
          <div 
            className={`glass-card rounded-xl overflow-hidden transition-all duration-1000 delay-200 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
          >
            <div className="p-6">
              <h3 className="text-[#C5A052] font-semibold tracking-wider text-sm mb-6">SUIVI DE PORTEFEUILLE</h3>
              <AnimatedChart />
            </div>
            <div className="border-t border-[#C5A052]/10 p-5 bg-black/30">
              <p className="text-white/50 leading-relaxed text-sm text-center">
                Visualisation illustrative de l&apos;évolution d&apos;un portefeuille
              </p>
            </div>
          </div>

          {/* Bookmap */}
          <div 
            className={`transition-all duration-1000 delay-400 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
          >
            <Bookmap />
          </div>
        </div>
      </div>
    </section>
  )
}

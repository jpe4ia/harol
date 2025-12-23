'use client'

import { useEffect, useState, useRef } from 'react'
import Image from 'next/image'

// Carnet d'ordres animé dynamique
function DynamicOrderBook() {
  const [orders, setOrders] = useState<{price: number, size: number, type: 'bid' | 'ask', flash: boolean}[]>([])
  const [lastPrice, setLastPrice] = useState(21485.50)
  const [priceDirection, setPriceDirection] = useState<'up' | 'down'>('up')
  
  useEffect(() => {
    let basePrice = 21485.50
    
    const generateOrders = () => {
      // Simuler la volatilité
      const volatility = (Math.random() - 0.5) * 3
      basePrice += volatility
      
      setPriceDirection(volatility > 0 ? 'up' : 'down')
      setLastPrice(basePrice)
      
      const newOrders: typeof orders = []
      
      // Asks (ventes) - prix au-dessus
      for (let i = 0; i < 6; i++) {
        const price = basePrice + (i + 1) * 0.25
        const size = Math.floor(Math.random() * 45) + 5
        const flash = Math.random() > 0.7
        newOrders.push({ price, size, type: 'ask', flash })
      }
      
      // Bids (achats) - prix en-dessous
      for (let i = 0; i < 6; i++) {
        const price = basePrice - (i + 1) * 0.25
        const size = Math.floor(Math.random() * 45) + 5
        const flash = Math.random() > 0.7
        newOrders.push({ price, size, type: 'bid', flash })
      }
      
      setOrders(newOrders)
    }
    
    generateOrders()
    // Mise à jour rapide pour simuler la volatilité
    const interval = setInterval(generateOrders, 800)
    return () => clearInterval(interval)
  }, [])

  const asks = orders.filter(o => o.type === 'ask').reverse()
  const bids = orders.filter(o => o.type === 'bid')
  const maxSize = Math.max(...orders.map(o => o.size), 1)

  return (
    <div className="absolute bottom-14 right-[28%] w-44 opacity-60 hover:opacity-90 transition-opacity duration-300">
      <div className="bg-black/70 backdrop-blur-md rounded-lg border border-[#C5A052]/30 overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="bg-black/50 px-3 py-2 border-b border-[#C5A052]/20 flex items-center justify-between">
          <div>
            <span className="text-[#C5A052] text-[10px] font-semibold tracking-wider">NQ FUTURES</span>
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
              <span className="text-[8px] text-white/40">LIVE</span>
            </div>
          </div>
          <div className={`text-lg font-mono font-bold transition-colors duration-200 ${
            priceDirection === 'up' ? 'text-green-400' : 'text-red-400'
          }`}>
            {lastPrice.toFixed(2)}
          </div>
        </div>

        {/* Orders */}
        <div className="p-2 text-[10px] font-mono">
          {/* Asks */}
          {asks.map((order, i) => (
            <div key={`ask-${i}`} className={`relative flex justify-between py-0.5 ${order.flash ? 'animate-pulse' : ''}`}>
              <div 
                className="absolute inset-0 bg-red-500/20 rounded-sm transition-all duration-300"
                style={{ width: `${(order.size / maxSize) * 100}%`, marginLeft: 'auto' }}
              />
              <span className="relative text-red-400">{order.price.toFixed(2)}</span>
              <span className={`relative text-white/60 transition-all duration-150 ${order.flash ? 'text-white scale-110' : ''}`}>
                {order.size}
              </span>
            </div>
          ))}
          
          {/* Spread */}
          <div className="flex items-center justify-center py-1 my-1 border-y border-[#C5A052]/20">
            <span className="text-[#C5A052]/60 text-[8px]">SPREAD 0.50</span>
          </div>
          
          {/* Bids */}
          {bids.map((order, i) => (
            <div key={`bid-${i}`} className={`relative flex justify-between py-0.5 ${order.flash ? 'animate-pulse' : ''}`}>
              <div 
                className="absolute inset-0 bg-green-500/20 rounded-sm transition-all duration-300"
                style={{ width: `${(order.size / maxSize) * 100}%` }}
              />
              <span className="relative text-green-400">{order.price.toFixed(2)}</span>
              <span className={`relative text-white/60 transition-all duration-150 ${order.flash ? 'text-white scale-110' : ''}`}>
                {order.size}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function Hero() {
  const [isLoaded, setIsLoaded] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    setIsLoaded(true)

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resizeCanvas = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)

    const particles: { x: number; y: number; vx: number; vy: number; size: number }[] = []
    const particleCount = 50
    const connectionDistance = 150
    const goldColor = 'rgba(197, 160, 82,'

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: Math.random() * 2 + 1,
      })
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      particles.forEach((particle, i) => {
        particle.x += particle.vx
        particle.y += particle.vy

        if (particle.x < 0 || particle.x > canvas.width) particle.vx *= -1
        if (particle.y < 0 || particle.y > canvas.height) particle.vy *= -1

        ctx.beginPath()
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
        ctx.fillStyle = goldColor + '0.6)'
        ctx.fill()

        particles.slice(i + 1).forEach((otherParticle) => {
          const dx = particle.x - otherParticle.x
          const dy = particle.y - otherParticle.y
          const distance = Math.sqrt(dx * dx + dy * dy)

          if (distance < connectionDistance) {
            const opacity = (1 - distance / connectionDistance) * 0.3
            ctx.beginPath()
            ctx.moveTo(particle.x, particle.y)
            ctx.lineTo(otherParticle.x, otherParticle.y)
            ctx.strokeStyle = goldColor + opacity + ')'
            ctx.lineWidth = 0.5
            ctx.stroke()
          }
        })
      })

      requestAnimationFrame(animate)
    }

    const animationId = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('resize', resizeCanvas)
      cancelAnimationFrame(animationId)
    }
  }, [])

  return (
    <section id="hero" className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <Image
          src="/hero-bg.jpg"
          alt="Trading Room"
          fill
          className="object-cover"
          priority
          quality={90}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/80 to-black/70" />
      </div>

      {/* Network Animation Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 z-[1] opacity-60" />

      {/* Carnet d'ordres dynamique */}
      <DynamicOrderBook />

      {/* Waves */}
      <div className="absolute inset-0 z-[2] overflow-hidden opacity-30">
        <div className="absolute bottom-0 left-0 right-0 h-96">
          <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-full wave-1">
            <path
              fill="url(#waveGradient1)"
              d="M0,192L48,197.3C96,203,192,213,288,229.3C384,245,480,267,576,250.7C672,235,768,181,864,181.3C960,181,1056,235,1152,234.7C1248,235,1344,181,1392,154.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
            />
            <defs>
              <linearGradient id="waveGradient1" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#C5A052" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#C5A052" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Flow lines */}
      <div className="absolute inset-0 z-[2] overflow-hidden">
        {[20, 35, 50, 65, 80].map((top, i) => (
          <div
            key={i}
            className="absolute h-[1px] flow-line"
            style={{
              top: `${top}%`,
              left: '-100%',
              right: '-100%',
              background: `linear-gradient(90deg, transparent, rgba(197, 160, 82, ${0.1 + i * 0.02}), transparent)`,
              animationDelay: `${i * 0.8}s`,
            }}
          />
        ))}
      </div>

      {/* Radial glow */}
      <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[600px] h-[600px] z-[2]">
        <div className="absolute inset-0 bg-[#C5A052]/5 rounded-full blur-3xl animate-pulse-slow" />
      </div>

      {/* Top text */}
      <div className="absolute top-20 md:top-28 lg:top-32 left-1/2 -translate-x-1/2 z-10">
        <p 
          className={`text-[#C5A052]/50 text-sm md:text-base tracking-[0.5em] uppercase font-light transition-all duration-1000 ${
            isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
          }`}
        >
          Investment Growth
        </p>
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-32 w-full">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left - Text Content */}
          <div>
            <h1 
              className={`font-serif text-5xl md:text-6xl lg:text-7xl font-light leading-tight mb-8 transition-all duration-1000 delay-200 ${
                isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <span className="text-gold-gradient italic">Trading</span>
              <span className="text-white"> pour</span>
              <br />
              <span className="text-white">Compte</span>
              <br />
              <span className="text-white">Propre</span>
            </h1>

            <p 
              className={`text-white/70 text-lg leading-relaxed mb-10 max-w-xl transition-all duration-1000 delay-300 ${
                isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              HAROL est une société de trading pour compte propre. 
              Nous investissons et tradons exclusivement notre propre capital 
              sur les marchés financiers avec expertise et rigueur. Vous pouvez 
              devenir actionnaire et investir dans notre société.
            </p>

            <div 
              className={`transition-all duration-1000 delay-400 ${
                isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <a
                href="#contact"
                className="btn-gold inline-block rounded-sm text-sm uppercase tracking-wider"
              >
                Devenir Actionnaire
              </a>
            </div>
          </div>

          {/* Right - Logo - décalé vers la gauche */}
          <div 
            className={`flex justify-center lg:justify-center lg:-ml-32 transition-all duration-1000 delay-500 ${
              isLoaded ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-8'
            }`}
          >
            <div className="relative">
              <div className="absolute inset-0 bg-[#C5A052]/20 blur-3xl rounded-full scale-110 animate-pulse-slow" />
              <div className="relative w-72 h-72 md:w-96 md:h-96 lg:w-[450px] lg:h-[450px]">
                <Image
                  src="/logo.png"
                  alt="HAROL"
                  fill
                  className="object-contain drop-shadow-2xl"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10">
        <div className="w-[1px] h-16 bg-gradient-to-b from-transparent via-[#C5A052]/50 to-[#C5A052] animate-pulse" />
      </div>

      <style jsx>{`
        .wave-1 {
          animation: waveMove1 15s ease-in-out infinite;
        }
        @keyframes waveMove1 {
          0%, 100% { transform: translateX(0) translateY(0); }
          50% { transform: translateX(-25px) translateY(-10px); }
        }
        .flow-line {
          animation: flowLine 8s ease-in-out infinite;
        }
        @keyframes flowLine {
          0% { transform: translateX(-50%); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translateX(50%); opacity: 0; }
        }
        .animate-pulse-slow {
          animation: pulseSlow 4s ease-in-out infinite;
        }
        @keyframes pulseSlow {
          0%, 100% { opacity: 0.2; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(1.05); }
        }
      `}</style>
    </section>
  )
}

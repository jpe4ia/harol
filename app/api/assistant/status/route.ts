import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

const VPS_SECRET_TOKEN = process.env.VPS_SECRET_TOKEN || 'leova-bots-secret-2025'

// Vérifier que l'utilisateur est super_admin
async function checkSuperAdmin() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { authorized: false, error: 'Non authentifié' }
  }
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  
  if (!profile || profile.role !== 'super_admin') {
    return { authorized: false, error: 'Accès réservé aux super administrateurs' }
  }
  
  return { authorized: true }
}

// Vérifier si les prix sont récents (moins de 5 minutes)
function isPriceRecent(timestamp: number | null | undefined): boolean {
  if (!timestamp) return false
  const fiveMinutesAgo = Date.now() - 5 * 60 * 1000
  return timestamp > fiveMinutesAgo
}

export async function GET() {
  const auth = await checkSuperAdmin()
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  try {
    // Récupérer le status directement du scraper VPS (port 3099)
    const scraperResponse = await fetch('https://bots-api.harol.org/scraper-status', {
      headers: { 'X-VPS-Token': VPS_SECRET_TOKEN },
      cache: 'no-store',
      next: { revalidate: 0 }
    })
    
    if (scraperResponse.ok) {
      const scraperData = await scraperResponse.json()
      const hasPrice = !!(scraperData.lastPrices?.mnq || scraperData.lastPrices?.mes)
      const priceTimestamp = scraperData.lastPrices?.timestamp
      const isRecent = isPriceRecent(priceTimestamp)
      
      // Calculer l'âge des données
      const dataAge = priceTimestamp ? Math.round((Date.now() - priceTimestamp) / 1000) : null
      
      return NextResponse.json({
        running: scraperData.running || false,
        connected: hasPrice && isRecent,
        lastPrice: scraperData.lastPrices ? {
          mnq: scraperData.lastPrices.mnq,
          mes: scraperData.lastPrices.mes,
          timestamp: priceTimestamp,
        } : null,
        error: scraperData.error,
        // Informations supplémentaires
        dataAge, // Âge des données en secondes
        isStale: hasPrice && !isRecent, // true si données anciennes
        atr5s: scraperData.atr5s,
        atr5m: scraperData.atr5m,
      })
    }
    
    // Fallback: essayer de récupérer les prix depuis un bot
    const botResponse = await fetch('https://bots-api.harol.org/spreader-pure/api/status', {
      headers: { 'X-VPS-Token': VPS_SECRET_TOKEN },
      cache: 'no-store',
    })
    
    if (botResponse.ok) {
      const botData = await botResponse.json()
      const hasData = !!(botData.mnqPrice || botData.mesPrice)
      const isRecent = isPriceRecent(botData.lastUpdate)
      
      return NextResponse.json({
        running: hasData,
        connected: hasData && isRecent,
        lastPrice: hasData ? {
          mnq: botData.mnqPrice,
          mes: botData.mesPrice,
          timestamp: botData.lastUpdate || Date.now(),
        } : null,
        isStale: hasData && !isRecent,
        source: 'bot-fallback',
      })
    }

    return NextResponse.json({
      running: false,
      connected: false,
      error: 'Scraper non disponible',
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue'
    console.error(`[Assistant Status] Error: ${errorMessage}`)
    
    return NextResponse.json({
      running: false,
      connected: false,
      error: 'Impossible de contacter le VPS',
      details: errorMessage,
    })
  }
}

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
    })
    
    if (scraperResponse.ok) {
      const scraperData = await scraperResponse.json()
      return NextResponse.json({
        running: scraperData.running || false,
        connected: !!(scraperData.lastPrices?.mnq || scraperData.lastPrices?.mes),
        lastPrice: scraperData.lastPrices ? {
          mnq: scraperData.lastPrices.mnq,
          mes: scraperData.lastPrices.mes,
          timestamp: scraperData.lastPrices.timestamp,
        } : null,
        error: scraperData.error,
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
      return NextResponse.json({
        running: hasData, // Actif si les prix arrivent
        connected: hasData,
        lastPrice: hasData ? {
          mnq: botData.mnqPrice,
          mes: botData.mesPrice,
          timestamp: Date.now(),
        } : null,
      })
    }

    return NextResponse.json({
      running: false,
      connected: false,
      error: 'Scraper non disponible',
    })
  } catch (error) {
    return NextResponse.json({
      running: false,
      connected: false,
      error: 'Impossible de contacter le VPS',
    })
  }
}

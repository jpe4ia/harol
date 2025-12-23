import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

const VPS_SECRET_TOKEN = process.env.VPS_SECRET_TOKEN || 'leova-bots-secret-2025'
const VPS_IP = '82.165.129.230'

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
    // Vérifier le status du scraper Puppeteer sur le VPS
    // Pour l'instant, on retourne un status par défaut
    // Le vrai status sera disponible quand PM2 sera configuré avec une API
    
    // Essayer de récupérer les dernières données envoyées aux bots
    const botResponse = await fetch('https://bots-api.harol.org/spreader-pure/api/status', {
      headers: { 'X-VPS-Token': VPS_SECRET_TOKEN },
      cache: 'no-store',
    })
    
    let lastPrice = null
    if (botResponse.ok) {
      const botData = await botResponse.json()
      if (botData.mnqPrice || botData.mesPrice) {
        lastPrice = {
          mnq: botData.mnqPrice,
          mes: botData.mesPrice,
          timestamp: Date.now(),
        }
      }
    }

    return NextResponse.json({
      running: false, // Le scraper n'est pas encore démarré automatiquement
      connected: !!lastPrice?.mnq,
      lastPrice,
      message: 'Scraper VPS disponible - Configurez les credentials Tradovate pour l\'activer',
    })
  } catch (error) {
    return NextResponse.json({
      running: false,
      connected: false,
      error: 'Impossible de contacter le VPS',
    })
  }
}


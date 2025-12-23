import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

// Token secret partagé avec le VPS (à définir dans les variables d'env Vercel)
const VPS_SECRET_TOKEN = process.env.VPS_SECRET_TOKEN || 'leova-bots-secret-2025'

// Configuration des bots VPS (HTTPS activé)
const BOTS_CONFIG = {
  'KBOT_A_SCALPING': {
    name: 'KBOT A - Scalping',
    vpsUrl: 'https://bots-api.harol.org/scalper',
  },
  'KBOT_C_SPREADER': {
    name: 'KBOT C - Spreader Pure',
    vpsUrl: 'https://bots-api.harol.org/spreader-pure',
  },
  'KBOT_B_SPREADER_ORIGINAL': {
    name: 'KBOT B - Spreader Original',
    vpsUrl: 'https://bots-api.harol.org/spreader',
  },
}

type BotCode = keyof typeof BOTS_CONFIG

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
  
  return { authorized: true, userId: user.id }
}

// GET - Récupérer l'état de tous les bots
export async function GET() {
  // Vérifier l'authentification
  const auth = await checkSuperAdmin()
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: 401 }
    )
  }

  try {
    const botsStatus = await Promise.all(
      Object.entries(BOTS_CONFIG).map(async ([code, config]) => {
        try {
          const response = await fetch(`${config.vpsUrl}/api/status`, {
            method: 'GET',
            headers: { 
              'Content-Type': 'application/json',
              'X-VPS-Token': VPS_SECRET_TOKEN,
            },
            cache: 'no-store',
          })
          
          if (!response.ok) {
            return {
              code,
              name: config.name,
              connected: false,
              status: 'error',
              error: `HTTP ${response.status}`,
            }
          }
          
          const data = await response.json()
          
          return {
            code,
            name: config.name,
            connected: true,
            status: data.running ? 'running' : 'stopped',
            running: data.running,
            inSpread: data.inSpread,
            legSide: data.legSide,
            spread: data.spread,
            zScore: data.zScore,
            mnqPrice: data.mnqPrice,
            mesPrice: data.mesPrice,
            paperStats: data.paperStats,
            lastUpdate: data.lastUpdate,
          }
        } catch (error) {
          return {
            code,
            name: config.name,
            connected: false,
            status: 'error',
            error: error instanceof Error ? error.message : 'Connection failed',
          }
        }
      })
    )
    
    return NextResponse.json({ success: true, bots: botsStatus })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to fetch bots status' },
      { status: 500 }
    )
  }
}

// POST - Contrôler un bot (start/stop)
export async function POST(request: NextRequest) {
  // Vérifier l'authentification
  const auth = await checkSuperAdmin()
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: 401 }
    )
  }

  try {
    const { botCode, action } = await request.json()
    
    if (!botCode || !action) {
      return NextResponse.json(
        { success: false, error: 'Missing botCode or action' },
        { status: 400 }
      )
    }
    
    const config = BOTS_CONFIG[botCode as BotCode]
    if (!config) {
      return NextResponse.json(
        { success: false, error: 'Unknown bot' },
        { status: 404 }
      )
    }
    
    let endpoint = ''
    switch (action) {
      case 'start':
        endpoint = '/api/start'
        break
      case 'stop':
        endpoint = '/api/stop'
        break
      case 'emergency-stop':
        endpoint = '/api/emergency-stop'
        break
      default:
        return NextResponse.json(
          { success: false, error: 'Unknown action' },
          { status: 400 }
        )
    }
    
    const response = await fetch(`${config.vpsUrl}${endpoint}`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'X-VPS-Token': VPS_SECRET_TOKEN,
      },
    })
    
    if (!response.ok) {
      return NextResponse.json(
        { success: false, error: `Bot returned ${response.status}` },
        { status: response.status }
      )
    }
    
    const data = await response.json()
    
    return NextResponse.json({ 
      success: true, 
      botCode,
      action,
      result: data 
    })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to control bot' },
      { status: 500 }
    )
  }
}

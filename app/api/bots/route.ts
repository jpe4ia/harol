import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

// Token secret partagé avec le VPS (à définir dans les variables d'env Vercel)
const VPS_SECRET_TOKEN = process.env.VPS_SECRET_TOKEN || 'leova-bots-secret-2025'

// Configuration des bots VPS (HTTPS activé)
const BOTS_CONFIG = {
  'KBOT_A_SCALPING': {
    name: 'KBOT A - Scalping',
    vpsUrl: 'https://bots-api.harol.org/scalper',
    pm2Name: 'scalper',
  },
  'KBOT_B_SPREADER_ORIGINAL': {
    name: 'KBOT B - Spreader Original',
    vpsUrl: 'https://bots-api.harol.org/spreader',
    pm2Name: 'spreader-original',
  },
  'KBOT_C_SPREADER': {
    name: 'KBOT C - Spreader Pure',
    vpsUrl: 'https://bots-api.harol.org/spreader-pure',
    pm2Name: 'spreader-pure',
  },
  'KBOT_D_SCALPER_ATR20': {
    name: 'KBOT D - Scalper ATR<20',
    vpsUrl: 'https://bots-api.harol.org/scalper-atr20',
    pm2Name: 'scalper-atr20',
  },
}

// URL de l'Admin API pour le contrôle PM2
const ADMIN_API_URL = 'https://bots-api.harol.org/admin-api'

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

  const supabase = await createServerSupabaseClient()

  try {
    // Récupérer les infos de visibilité depuis Supabase
    const { data: dbBots } = await supabase
      .from('bots')
      .select('code, visible_to_actionnaires')
    
    const visibilityMap = new Map(
      dbBots?.map(b => [b.code, b.visible_to_actionnaires]) || []
    )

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
              visible_to_actionnaires: visibilityMap.get(code) ?? false,
            }
          }
          
          const data = await response.json()
          
          // Détecter le type de bot (spreader vs scalper)
          const isScalper = data.stats !== undefined && data.active !== undefined
          
          // Mapper les champs pour uniformiser entre spreaders et scalpers
          let paperStats = null
          let running = false
          let inPosition = false
          let positionSide = null
          let currentTradePnL = 0
          
          if (isScalper) {
            // Format SCALPER: stats, active, state
            running = data.active ?? false
            inPosition = data.state?.position !== null && data.state?.position !== undefined
            positionSide = data.state?.position || null
            // P&L du trade en cours pour scalper (TODO: ajouter dans l'API du scalper)
            currentTradePnL = 0
            paperStats = {
              totalPnL: data.stats?.totalPnL ?? data.state?.totalPnL ?? 0,
              totalPnLNet: data.stats?.totalPnL ?? 0,
              totalTrades: data.stats?.tradesCount ?? data.state?.tradesCount ?? 0,
              winRate: data.stats?.winRate ?? 0,
              winningTrades: data.stats?.wins ?? data.state?.wins ?? 0,
              losingTrades: data.stats?.losses ?? data.state?.losses ?? 0,
            }
          } else {
            // Format SPREADER: paperStats, running, inSpread
            running = data.running ?? false
            inPosition = data.inSpread ?? false
            positionSide = data.legSide || null
            // P&L du trade en cours = currentSpreadPnL (P&L SPREAD MNQ+MES)
            currentTradePnL = data.currentSpreadPnL ?? 0
            paperStats = data.paperStats ? {
              totalPnL: data.paperStats.cumulativePnL ?? data.paperStats.totalPnL ?? 0,
              totalPnLNet: data.paperStats.cumulativePnLNet ?? data.paperStats.totalPnLNet ?? 0,
              totalTrades: data.paperStats.totalTrades ?? 0,
              winRate: parseFloat(data.paperStats.winRate) || 0,
              winningTrades: data.paperStats.winningTrades ?? 0,
              losingTrades: data.paperStats.losingTrades ?? 0,
            } : null
          }
          
          return {
            code,
            name: config.name,
            connected: true,
            status: running ? 'running' : 'stopped',
            running,
            inSpread: inPosition,
            legSide: positionSide,
            spread: data.spread,
            currentTradePnL,
            zScore: data.zScore,
            mnqPrice: data.mnqPrice ?? data.state?.currentPrice,
            mesPrice: data.mesPrice,
            paperStats,
            lastUpdate: data.lastUpdate,
            visible_to_actionnaires: visibilityMap.get(code) ?? false,
          }
        } catch (error) {
          return {
            code,
            name: config.name,
            connected: false,
            status: 'error',
            error: error instanceof Error ? error.message : 'Connection failed',
            visible_to_actionnaires: visibilityMap.get(code) ?? false,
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
    
    // Action REBOOT = redémarrage PM2 (conserve les paramètres et PNL)
    if (action === 'reboot') {
      const response = await fetch(`${ADMIN_API_URL}/restart/${config.pm2Name}`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-VPS-Token': VPS_SECRET_TOKEN,
        },
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        return NextResponse.json(
          { success: false, error: `Reboot failed: ${errorText}` },
          { status: response.status }
        )
      }
      
      const data = await response.json()
      return NextResponse.json({ 
        success: true, 
        botCode,
        action: 'reboot',
        result: data 
      })
    }
    
    // Actions start/stop/emergency-stop via l'API du bot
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

// PATCH - Mettre à jour la visibilité d'un bot pour les actionnaires
export async function PATCH(request: NextRequest) {
  // Vérifier l'authentification
  const auth = await checkSuperAdmin()
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: 401 }
    )
  }

  try {
    const { botCode, visible_to_actionnaires } = await request.json()
    
    if (!botCode || typeof visible_to_actionnaires !== 'boolean') {
      return NextResponse.json(
        { success: false, error: 'Missing botCode or visible_to_actionnaires' },
        { status: 400 }
      )
    }
    
    const supabase = await createServerSupabaseClient()
    
    const { error } = await supabase
      .from('bots')
      .update({ visible_to_actionnaires })
      .eq('code', botCode)
    
    if (error) {
      console.error('Erreur update visibilité:', error)
      return NextResponse.json(
        { success: false, error: 'Erreur base de données' },
        { status: 500 }
      )
    }
    
    return NextResponse.json({ 
      success: true, 
      botCode,
      visible_to_actionnaires
    })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to update bot visibility' },
      { status: 500 }
    )
  }
}

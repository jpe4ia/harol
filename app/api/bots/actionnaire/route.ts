import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

const VPS_SECRET_TOKEN = process.env.VPS_SECRET_TOKEN || 'leova-bots-secret-2025'

// Configuration des bots VPS
const BOTS_CONFIG: Record<string, { name: string; vpsUrl: string }> = {
  'KBOT_A_SCALPING': {
    name: 'KBOT A - Scalping',
    vpsUrl: 'https://bots-api.harol.org/scalper',
  },
  'KBOT_B_SPREADER_ORIGINAL': {
    name: 'KBOT B - Spreader Original',
    vpsUrl: 'https://bots-api.harol.org/spreader',
  },
  'KBOT_C_SPREADER': {
    name: 'KBOT C - Spreader Pure',
    vpsUrl: 'https://bots-api.harol.org/spreader-pure',
  },
  'KBOT_D_SCALPER_ATR20': {
    name: 'KBOT D - Scalper ATR<20',
    vpsUrl: 'https://bots-api.harol.org/scalper-atr20',
  },
}

// Vérifier que l'utilisateur est actionnaire (ou admin/super_admin)
async function checkActionnaire() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { authorized: false, error: 'Non authentifié', role: null }
  }
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  
  if (!profile) {
    return { authorized: false, error: 'Profil non trouvé', role: null }
  }

  // Actionnaires, admins et super_admins peuvent accéder
  if (!['actionnaire', 'admin', 'super_admin'].includes(profile.role)) {
    return { authorized: false, error: 'Accès non autorisé', role: profile.role }
  }
  
  return { authorized: true, userId: user.id, role: profile.role }
}

// GET - Récupérer les bots visibles pour actionnaires (LECTURE SEULE)
export async function GET() {
  const auth = await checkActionnaire()
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: 401 }
    )
  }

  const supabase = await createServerSupabaseClient()
  
  try {
    // Récupérer les bots visibles selon le rôle
    let query = supabase.from('bots').select('*')
    
    // Si actionnaire, ne montrer que les bots visibles
    if (auth.role === 'actionnaire') {
      query = query.eq('visible_to_actionnaires', true)
    }
    
    const { data: dbBots, error } = await query
    
    if (error) {
      console.error('Erreur Supabase:', error)
      return NextResponse.json(
        { success: false, error: 'Erreur base de données' },
        { status: 500 }
      )
    }

    // Si aucun bot visible pour actionnaire
    if (!dbBots || dbBots.length === 0) {
      return NextResponse.json({ 
        success: true, 
        bots: [],
        message: auth.role === 'actionnaire' ? 'Aucun bot disponible pour les actionnaires' : 'Aucun bot configuré'
      })
    }

    // Récupérer le status temps réel depuis le VPS pour chaque bot visible
    const botsStatus = await Promise.all(
      dbBots.map(async (dbBot) => {
        const config = BOTS_CONFIG[dbBot.code]
        
        if (!config) {
          return {
            ...dbBot,
            connected: false,
            realTimeStatus: 'unknown',
            error: 'Bot non configuré sur VPS'
          }
        }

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
              ...dbBot,
              connected: false,
              realTimeStatus: 'error',
              error: `HTTP ${response.status}`
            }
          }
          
          const data = await response.json()
          
          // Retourner données LECTURE SEULE (pas de config sensible)
          return {
            id: dbBot.id,
            name: dbBot.name,
            code: dbBot.code,
            description: dbBot.description,
            strategy_type: dbBot.strategy_type,
            connected: true,
            realTimeStatus: data.running ? 'running' : 'stopped',
            // Données publiques seulement
            stats: {
              running: data.running || false,
              inPosition: data.inSpread || data.state?.position || false,
              totalTrades: data.paperStats?.totalTrades || 0,
              winRate: data.paperStats?.winRate || 0,
              totalPnL: data.paperStats?.totalPnL || 0,
            },
            prices: {
              mnq: data.mnqPrice || data.state?.currentPrice || null,
              mes: data.mesPrice || null,
            }
          }
        } catch (error) {
          return {
            ...dbBot,
            connected: false,
            realTimeStatus: 'error',
            error: 'Connexion impossible'
          }
        }
      })
    )
    
    return NextResponse.json({ 
      success: true, 
      bots: botsStatus,
      role: auth.role,
      readOnly: auth.role === 'actionnaire'
    })
  } catch (error) {
    console.error('Erreur API actionnaire bots:', error)
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}


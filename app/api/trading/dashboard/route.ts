import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// Admin client pour bypass RLS
function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function GET() {
  try {
    const supabase = createAdminClient()

    // 1. Récupérer TOUS les utilisateurs avec le rôle 'trader' depuis profiles
    const { data: traderProfiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'trader')
      .neq('status', 'archived')

    if (profilesError) {
      console.error('Error fetching trader profiles:', profilesError)
    }

    // 2. Récupérer les données de trader_profiles si elles existent
    const { data: traderData, error: traderError } = await supabase
      .from('trader_profiles')
      .select('*')

    if (traderError) {
      console.error('Error fetching trader_profiles:', traderError)
    }

    // 3. Combiner les données
    const traders = traderProfiles?.map(profile => {
      // Chercher les données trader correspondantes
      const traderInfo = traderData?.find(t => t.user_id === profile.id)
      
      // Déterminer le niveau (par défaut Junior)
      let level: 'Jr' | 'Int' | 'Sr' = 'Jr'
      if (traderInfo?.started_at) {
        const startDate = new Date(traderInfo.started_at)
        const monthsActive = Math.floor((Date.now() - startDate.getTime()) / (30 * 24 * 60 * 60 * 1000))
        if (monthsActive >= 36) level = 'Sr'
        else if (monthsActive >= 12) level = 'Int'
      }

      // Objectifs SMART selon le niveau
      const objectives = {
        Jr: { pnl: 10, winrate: 50, drawdown: 100 },
        Int: { pnl: 20, winrate: 55, drawdown: 200 },
        Sr: { pnl: 50, winrate: 60, drawdown: 300 }
      }

      return {
        id: profile.id,
        name: profile.full_name || profile.email,
        level,
        traderCode: traderInfo?.trader_code || `HAROL-${level}-${profile.id.slice(0, 4).toUpperCase()}`,
        tradingCapital: traderInfo?.trading_capital || 0,
        profitSharePercentage: traderInfo?.profit_share_percentage || 50,
        // Données de performance (à 0 si pas de données)
        pnlBrut: 0,
        pnlNet: 0,
        pnlObjectif: objectives[level].pnl,
        trades: 0,
        winrate: 0,
        winrateObjectif: objectives[level].winrate,
        drawdown: 0,
        drawdownLimit: objectives[level].drawdown,
        maxDailyLoss: traderInfo?.max_daily_loss || objectives[level].drawdown,
        maxTotalDrawdown: traderInfo?.max_total_drawdown || 10,
        isActive: traderInfo?.is_active ?? true,
        startedAt: traderInfo?.started_at || profile.created_at,
        hourlyPnl: [0, 0, 0, 0, 0, 0],
        monthlyPnl: 0,
        monthlyReturn: 0,
        monthlyTrades: 0,
        monthlyWinRate: 0,
        // Infos additionnelles
        email: profile.email,
        kycStatus: profile.kyc_status,
        hasTraderProfile: !!traderInfo
      }
    }) || []

    // Stats globales
    const globalStats = {
      pnlTotal: traders.reduce((acc, t) => acc + t.pnlNet, 0),
      winrateGlobal: traders.length > 0 
        ? traders.reduce((acc, t) => acc + t.winrate, 0) / traders.length 
        : 0,
      drawdownTotal: Math.max(...traders.map(t => t.drawdown), 0),
      totalTrades: traders.reduce((acc, t) => acc + t.trades, 0),
      totalCapital: traders.reduce((acc, t) => acc + (t.tradingCapital || 0), 0),
      activeTraders: traders.filter(t => t.isActive).length
    }

    return NextResponse.json({
      success: true,
      traders,
      stats: globalStats,
      lastUpdate: new Date().toISOString(),
      hasRealData: false // Indique qu'il n'y a pas encore de données de trading
    })

  } catch (error) {
    console.error('Error in trading dashboard API:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

// POST - Mettre à jour les performances manuellement (import de données)
export async function POST(request: Request) {
  try {
    const supabase = createAdminClient()
    const body = await request.json()

    const { traderId, date, performance } = body

    if (!traderId || !performance) {
      return NextResponse.json({ error: 'Données manquantes' }, { status: 400 })
    }

    const targetDate = date || new Date().toISOString().split('T')[0]

    // Upsert la performance journalière
    const { error: perfError } = await supabase
      .from('trader_daily_performance')
      .upsert({
        trader_id: traderId,
        date: targetDate,
        gross_pnl: performance.grossPnl || 0,
        net_pnl: performance.netPnl || 0,
        total_trades: performance.trades || 0,
        win_rate: performance.winrate || 0,
        winning_trades: performance.winningTrades || 0,
        losing_trades: performance.losingTrades || 0,
        avg_win: performance.avgWin || 0,
        avg_loss: performance.avgLoss || 0,
        max_drawdown: performance.maxDrawdown || 0,
        hourly_pnl: performance.hourlyPnl || [0, 0, 0, 0, 0, 0]
      }, {
        onConflict: 'trader_id,date'
      })

    if (perfError) {
      console.error('Error updating performance:', perfError)
      return NextResponse.json({ error: 'Erreur lors de la mise à jour' }, { status: 500 })
    }

    // Mettre à jour les limites journalières
    const { error: limitsError } = await supabase
      .from('trader_daily_limits')
      .upsert({
        trader_id: traderId,
        date: targetDate,
        current_daily_loss: performance.currentLoss || 0,
        daily_limit_reached: performance.limitReached || false
      }, {
        onConflict: 'trader_id,date'
      })

    if (limitsError) {
      console.error('Error updating limits:', limitsError)
    }

    return NextResponse.json({ success: true, message: 'Performance mise à jour' })

  } catch (error) {
    console.error('Error in trading dashboard POST:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

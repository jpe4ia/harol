import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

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

export async function POST(request: NextRequest) {
  const auth = await checkSuperAdmin()
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  try {
    const { action } = await request.json()
    
    if (!action || !['start', 'stop'].includes(action)) {
      return NextResponse.json({ error: 'Action invalide' }, { status: 400 })
    }

    // Pour l'instant, on retourne un message explicatif
    // Le contrôle réel du scraper nécessite une configuration SSH ou une API PM2
    
    return NextResponse.json({
      success: false,
      message: action === 'start' 
        ? 'Pour démarrer le scraper, connectez-vous au VPS via SSH et exécutez: pm2 start tradovate-scraper'
        : 'Pour arrêter le scraper, connectez-vous au VPS via SSH et exécutez: pm2 stop tradovate-scraper',
      instructions: {
        ssh: 'ssh root@82.165.129.230',
        start: 'pm2 start /root/leova-bots/tradovate-scraper/index.js --name tradovate-scraper',
        stop: 'pm2 stop tradovate-scraper',
        logs: 'pm2 logs tradovate-scraper',
        env: 'export TRADOVATE_USER="email" && export TRADOVATE_PASS="password"',
      }
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Erreur lors du contrôle du scraper' },
      { status: 500 }
    )
  }
}


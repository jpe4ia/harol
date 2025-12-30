import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

const VPS_SECRET_TOKEN = process.env.VPS_SECRET_TOKEN || 'leova-bots-secret-2025'
const VPS_ADMIN_URL = 'https://bots-api.harol.org/admin-api'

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
    const { action, service = 'tradovate-scraper' } = await request.json()
    
    if (!action || !['start', 'stop', 'restart'].includes(action)) {
      return NextResponse.json({ error: 'Action invalide' }, { status: 400 })
    }

    // Appeler l'Admin API sur le VPS
    const response = await fetch(`${VPS_ADMIN_URL}/${action}/${service}`, {
      method: 'POST',
      headers: {
        'X-VPS-Token': VPS_SECRET_TOKEN,
      },
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Erreur VPS' }))
      return NextResponse.json({ 
        success: false, 
        error: error.error || `Erreur HTTP ${response.status}` 
      }, { status: response.status })
    }

    const result = await response.json()
    
    return NextResponse.json({
      success: true,
      action,
      service,
      result
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Erreur lors du contrôle du service' },
      { status: 500 }
    )
  }
}


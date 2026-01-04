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

    const targetUrl = `${VPS_ADMIN_URL}/${action}/${service}`
    console.log(`[Assistant Control] Calling: ${targetUrl}`)

    // Appeler l'Admin API sur le VPS avec timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 30000)
    
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'X-VPS-Token': VPS_SECRET_TOKEN,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    })
    
    clearTimeout(timeoutId)

    const responseText = await response.text()
    console.log(`[Assistant Control] Response status: ${response.status}`)
    console.log(`[Assistant Control] Response body: ${responseText.substring(0, 200)}...`)

    if (!response.ok) {
      let errorData
      try {
        errorData = JSON.parse(responseText)
      } catch {
        errorData = { error: responseText || 'Erreur VPS' }
      }
      return NextResponse.json({ 
        success: false, 
        error: errorData.error || `Erreur HTTP ${response.status}`,
        details: { status: response.status, url: targetUrl }
      }, { status: response.status })
    }

    let result
    try {
      result = JSON.parse(responseText)
    } catch {
      result = { output: responseText }
    }
    
    return NextResponse.json({
      success: true,
      action,
      service,
      result
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue'
    console.error(`[Assistant Control] Error: ${errorMessage}`)
    
    if (errorMessage.includes('abort')) {
      return NextResponse.json(
        { error: 'Timeout - Le VPS ne répond pas', details: errorMessage },
        { status: 504 }
      )
    }
    
    return NextResponse.json(
      { error: 'Erreur lors du contrôle du service', details: errorMessage },
      { status: 500 }
    )
  }
}


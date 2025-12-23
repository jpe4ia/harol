import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

const VPS_SECRET_TOKEN = process.env.VPS_SECRET_TOKEN || 'leova-bots-secret-2025'

const BOT_URLS: Record<string, string> = {
  'scalper': 'https://bots-api.harol.org/scalper/',
  'spreader-pure': 'https://bots-api.harol.org/spreader-pure/',
  'spreader': 'https://bots-api.harol.org/spreader/',
}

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

export async function GET(request: NextRequest) {
  // Vérifier l'authentification
  const auth = await checkSuperAdmin()
  if (!auth.authorized) {
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
        <head><title>Accès refusé</title></head>
        <body style="background:#0a0f1a;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;">
          <div style="text-align:center">
            <h1 style="color:#ef4444">Accès refusé</h1>
            <p>${auth.error}</p>
            <a href="/admin" style="color:#C5A052">Retour à l'admin</a>
          </div>
        </body>
      </html>`,
      { 
        status: 401,
        headers: { 'Content-Type': 'text/html' }
      }
    )
  }

  const bot = request.nextUrl.searchParams.get('bot')
  const path = request.nextUrl.searchParams.get('path') || ''
  
  if (!bot || !BOT_URLS[bot]) {
    return new NextResponse('Bot non trouvé', { status: 404 })
  }

  try {
    const targetUrl = BOT_URLS[bot] + path
    
    const response = await fetch(targetUrl, {
      headers: {
        'X-VPS-Token': VPS_SECRET_TOKEN,
      },
    })
    
    if (!response.ok) {
      return new NextResponse(
        `Erreur: ${response.status} ${response.statusText}`,
        { status: response.status }
      )
    }
    
    const contentType = response.headers.get('content-type') || 'text/html'
    const body = await response.text()
    
    // Réécrire les URLs dans le HTML pour passer par le proxy
    let modifiedBody = body
    if (contentType.includes('text/html')) {
      // Réécrire les liens relatifs pour passer par le proxy
      modifiedBody = body
        .replace(/href="\/([^"]*?)"/g, `href="/api/bots/proxy?bot=${bot}&path=$1"`)
        .replace(/src="\/([^"]*?)"/g, `src="/api/bots/proxy?bot=${bot}&path=$1"`)
        .replace(/url\('\/([^']*?)'\)/g, `url('/api/bots/proxy?bot=${bot}&path=$1')`)
    }
    
    return new NextResponse(modifiedBody, {
      headers: {
        'Content-Type': contentType,
      },
    })
  } catch (error) {
    console.error('Proxy error:', error)
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
        <head><title>Erreur</title></head>
        <body style="background:#0a0f1a;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;">
          <div style="text-align:center">
            <h1 style="color:#ef4444">Erreur de connexion</h1>
            <p>Impossible de se connecter au bot</p>
            <a href="/admin" style="color:#C5A052">Retour à l'admin</a>
          </div>
        </body>
      </html>`,
      { 
        status: 500,
        headers: { 'Content-Type': 'text/html' }
      }
    )
  }
}


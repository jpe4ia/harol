import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

const VPS_SECRET_TOKEN = process.env.VPS_SECRET_TOKEN || 'leova-bots-secret-2025'

const BOT_URLS: Record<string, string> = {
  'scalper': 'https://bots-api.harol.org/scalper/',
  'spreader': 'https://bots-api.harol.org/spreader/',
  'spreader-pure': 'https://bots-api.harol.org/spreader-pure/',
  'scalper-atr20': 'https://bots-api.harol.org/scalper-atr20/',
}

// Pages bloquées pour les actionnaires (config, API)
const BLOCKED_PATHS_FOR_ACTIONNAIRES = [
  'api-config.html',
  'config.html',
  'api.html',
  'settings.html',
  'api/',
  'config/',
]

// Vérifier le rôle de l'utilisateur
async function checkUserRole() {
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
  
  // Seuls super_admin, admin et actionnaire peuvent accéder au proxy
  if (!['super_admin', 'admin', 'actionnaire'].includes(profile.role)) {
    return { authorized: false, error: 'Accès non autorisé', role: profile.role }
  }
  
  return { authorized: true, userId: user.id, role: profile.role }
}

export async function GET(request: NextRequest) {
  // Vérifier l'authentification
  const auth = await checkUserRole()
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
  
  // Bloquer les pages sensibles pour les actionnaires
  if (auth.role === 'actionnaire') {
    const isBlockedPath = BLOCKED_PATHS_FOR_ACTIONNAIRES.some(blocked => 
      path.toLowerCase().includes(blocked.toLowerCase())
    )
    
    if (isBlockedPath) {
      return new NextResponse(
        `<!DOCTYPE html>
        <html>
          <head><title>Accès restreint</title></head>
          <body style="background:#0a0f1a;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;">
            <div style="text-align:center">
              <h1 style="color:#f59e0b">🔒 Accès restreint</h1>
              <p>Cette page n'est pas accessible aux actionnaires.</p>
              <p style="color:#888">Vous avez un accès en lecture seule aux interfaces des bots.</p>
              <a href="/actionnaire/bots" style="color:#C5A052">Retour aux bots</a>
            </div>
          </body>
        </html>`,
        { 
          status: 403,
          headers: { 'Content-Type': 'text/html' }
        }
      )
    }
  }
  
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
      // Réécrire les liens absolus (commençant par /)
      modifiedBody = body
        .replace(/href="\/([^"]*?)"/g, `href="/api/bots/proxy?bot=${bot}&path=$1"`)
        .replace(/src="\/([^"]*?)"/g, `src="/api/bots/proxy?bot=${bot}&path=$1"`)
        .replace(/url\('\/([^']*?)'\)/g, `url('/api/bots/proxy?bot=${bot}&path=$1')`)
      
      // Réécrire les liens relatifs (fichiers .html sans /)
      modifiedBody = modifiedBody
        .replace(/href="([a-zA-Z0-9_-]+\.html)"/g, `href="/api/bots/proxy?bot=${bot}&path=$1"`)
        .replace(/href="\.\/([^"]+)"/g, `href="/api/bots/proxy?bot=${bot}&path=$1"`)
      
      // Injecter un script pour intercepter les appels fetch et les rediriger vers le proxy
      const fetchInterceptScript = `
<script>
(function() {
  const originalFetch = window.fetch;
  const BOT_NAME = '${bot}';
  const PROXY_BASE = '/api/bots/proxy';
  
  window.fetch = function(url, options = {}) {
    let targetUrl = url;
    
    if (typeof url === 'string') {
      // Intercepter les URLs absolues vers bots-api.harol.org
      if (url.includes('bots-api.harol.org')) {
        const urlObj = new URL(url);
        const path = urlObj.pathname.replace(/^\\/[^\\/]+\\//, ''); // Enlever /spreader/, /scalper/, etc.
        targetUrl = PROXY_BASE + '?bot=' + BOT_NAME + '&path=' + encodeURIComponent(path);
      }
      // Si c'est une URL relative commençant par /api ou une URL relative simple
      else if (url.startsWith('/api/') || url.startsWith('/')) {
        const path = url.startsWith('/') ? url.substring(1) : url;
        targetUrl = PROXY_BASE + '?bot=' + BOT_NAME + '&path=' + encodeURIComponent(path);
      } else if (!url.startsWith('http') && !url.startsWith('//')) {
        // URL relative sans /
        targetUrl = PROXY_BASE + '?bot=' + BOT_NAME + '&path=' + encodeURIComponent(url);
      }
    }
    
    return originalFetch.call(this, targetUrl, options);
  };
  
  console.log('[Proxy] Fetch intercepté pour bot:', BOT_NAME);
})();
</script>`;
      
      // Injecter le script après <head> ou au début du body
      if (modifiedBody.includes('<head>')) {
        modifiedBody = modifiedBody.replace('<head>', '<head>' + fetchInterceptScript)
      } else if (modifiedBody.includes('<body')) {
        modifiedBody = modifiedBody.replace(/<body[^>]*>/, '$&' + fetchInterceptScript)
      }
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

// POST - Proxy pour les requêtes POST (sauvegarde config, etc.)
export async function POST(request: NextRequest) {
  // Vérifier l'authentification - seuls super_admin peuvent modifier
  const auth = await checkUserRole()
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }
  
  // Actionnaires ne peuvent pas faire de POST
  if (auth.role === 'actionnaire') {
    return NextResponse.json({ error: 'Accès en lecture seule' }, { status: 403 })
  }

  const bot = request.nextUrl.searchParams.get('bot')
  const path = request.nextUrl.searchParams.get('path') || ''
  
  if (!bot || !BOT_URLS[bot]) {
    return NextResponse.json({ error: 'Bot non trouvé' }, { status: 404 })
  }

  try {
    const targetUrl = BOT_URLS[bot] + path
    const body = await request.text()
    
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': request.headers.get('content-type') || 'application/json',
        'X-VPS-Token': VPS_SECRET_TOKEN,
      },
      body: body,
    })
    
    const contentType = response.headers.get('content-type') || 'application/json'
    const responseBody = await response.text()
    
    return new NextResponse(responseBody, {
      status: response.status,
      headers: {
        'Content-Type': contentType,
      },
    })
  } catch (error) {
    console.error('Proxy POST error:', error)
    return NextResponse.json({ error: 'Erreur de connexion au bot' }, { status: 500 })
  }
}


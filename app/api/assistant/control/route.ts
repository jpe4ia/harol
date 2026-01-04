import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

const VPS_SECRET_TOKEN = process.env.VPS_SECRET_TOKEN || 'leova-bots-secret-2025'
const VPS_ADMIN_URL = 'https://bots-api.harol.org/admin-api'
const VPS_SCRAPER_STATUS_URL = 'https://bots-api.harol.org/scraper-status'

// Vérifier que le scraper est vraiment opérationnel
async function verifyScraperHealth(maxRetries = 5, delayMs = 2000): Promise<{ healthy: boolean; error?: string }> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await new Promise(r => setTimeout(r, delayMs))
      
      const response = await fetch(VPS_SCRAPER_STATUS_URL, {
        headers: { 'X-VPS-Token': VPS_SECRET_TOKEN },
        cache: 'no-store',
      })
      
      if (response.ok) {
        const data = await response.json()
        
        // Vérifier que le scraper tourne et n'a pas d'erreur bloquante
        if (data.running === true) {
          // Si pas d'erreur ou erreur non critique, c'est bon
          if (!data.error || data.error === null) {
            return { healthy: true }
          }
          // Certaines erreurs sont temporaires au démarrage
          if (data.error.includes('navigation') || data.error.includes('context')) {
            // Le scraper vient de redémarrer, l'erreur précédente est normale
            if (i < maxRetries - 1) continue // Réessayer
          }
          return { healthy: false, error: data.error }
        }
      }
    } catch (e) {
      // Continuer les retry
    }
  }
  return { healthy: false, error: 'Le scraper ne répond pas après plusieurs tentatives' }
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
    
    // Pour le scraper, vérifier qu'il est vraiment opérationnel après restart/start
    if (service === 'tradovate-scraper' && (action === 'restart' || action === 'start')) {
      console.log(`[Assistant Control] Vérification santé du scraper...`)
      const healthCheck = await verifyScraperHealth(5, 3000) // 5 essais, 3s entre chaque
      
      if (!healthCheck.healthy) {
        console.log(`[Assistant Control] Scraper non opérationnel: ${healthCheck.error}`)
        return NextResponse.json({
          success: false,
          action,
          service,
          error: `Le scraper a redémarré mais n'est pas opérationnel: ${healthCheck.error}`,
          result,
          needsAttention: true
        })
      }
      
      console.log(`[Assistant Control] ✅ Scraper vérifié et opérationnel`)
    }
    
    return NextResponse.json({
      success: true,
      action,
      service,
      result,
      verified: service === 'tradovate-scraper' && (action === 'restart' || action === 'start')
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


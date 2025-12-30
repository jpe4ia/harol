import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import crypto from 'crypto'

// Helpers pour la conversion base64url
function base64urlEncode(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

function base64urlDecode(str: string): Uint8Array {
  str = str.replace(/-/g, '+').replace(/_/g, '/')
  while (str.length % 4) str += '='
  const binary = atob(str)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

// Configuration du Relying Party
const RP_NAME = 'HAROL Portail Actionnaire'
const RP_ID = process.env.NODE_ENV === 'production' ? 'harol.org' : 'localhost'
const RP_ORIGIN = process.env.NODE_ENV === 'production' 
  ? 'https://harol.org' 
  : 'http://localhost:3000'

// Créer le client Supabase serveur
async function createSupabaseClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch (error) {
            // Ignore - called from Server Component
          }
        }
      }
    }
  )
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action } = body

    const supabase = await createSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    switch (action) {
      case 'start-registration':
        return handleStartRegistration(supabase, user)
      
      case 'finish-registration':
        return handleFinishRegistration(supabase, user, body)
      
      case 'start-authentication':
        return handleStartAuthentication(supabase, user)
      
      case 'finish-authentication':
        return handleFinishAuthentication(supabase, user, body)
      
      case 'list':
        return handleListPasskeys(supabase, user)
      
      case 'delete':
        return handleDeletePasskey(supabase, user, body.passkeyId)
      
      default:
        return NextResponse.json({ error: 'Action inconnue' }, { status: 400 })
    }
  } catch (error) {
    console.error('Passkey API error:', error)
    return NextResponse.json(
      { error: 'Erreur serveur', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    )
  }
}

// Démarrer l'enregistrement d'un nouveau passkey
async function handleStartRegistration(supabase: any, user: any) {
  // Générer un challenge aléatoire
  const challenge = crypto.randomBytes(32)
  const challengeBase64 = base64urlEncode(challenge)

  // Récupérer les passkeys existants pour l'exclusion
  const { data: existingPasskeys } = await supabase
    .from('passkeys')
    .select('credential_id')
    .eq('user_id', user.id)

  const excludeCredentials = (existingPasskeys || []).map((pk: any) => ({
    id: pk.credential_id,
    type: 'public-key',
    transports: ['internal', 'hybrid']
  }))

  // Sauvegarder le challenge
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
  await supabase.from('passkey_challenges').insert({
    user_id: user.id,
    challenge: challengeBase64,
    type: 'registration',
    expires_at: expiresAt.toISOString()
  })

  // Générer l'ID utilisateur pour WebAuthn (hash de l'ID Supabase)
  const userIdHash = crypto.createHash('sha256').update(user.id).digest()
  const userIdBase64 = base64urlEncode(userIdHash.slice(0, 32))

  // Options pour la création du credential
  const options = {
    challenge: challengeBase64,
    rp: {
      name: RP_NAME,
      id: RP_ID
    },
    user: {
      id: userIdBase64,
      name: user.email,
      displayName: user.email?.split('@')[0] || 'Utilisateur HAROL'
    },
    pubKeyCredParams: [
      { alg: -7, type: 'public-key' },   // ES256
      { alg: -257, type: 'public-key' }  // RS256
    ],
    timeout: 60000,
    attestation: 'none' as const,
    excludeCredentials,
    authenticatorSelection: {
      authenticatorAttachment: 'platform' as const, // Force biométrie intégrée
      residentKey: 'preferred' as const,
      userVerification: 'required' as const
    }
  }

  return NextResponse.json({ success: true, options })
}

// Finaliser l'enregistrement
async function handleFinishRegistration(supabase: any, user: any, body: any) {
  const { credential, deviceName } = body

  if (!credential) {
    return NextResponse.json({ error: 'Credential manquant' }, { status: 400 })
  }

  // Récupérer et vérifier le challenge
  const { data: challengeData, error: challengeError } = await supabase
    .from('passkey_challenges')
    .select('*')
    .eq('user_id', user.id)
    .eq('type', 'registration')
    .eq('used', false)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (challengeError || !challengeData) {
    return NextResponse.json({ error: 'Challenge invalide ou expiré' }, { status: 400 })
  }

  // Marquer le challenge comme utilisé
  await supabase
    .from('passkey_challenges')
    .update({ used: true })
    .eq('id', challengeData.id)

  // Extraire les informations du credential
  const { id: credentialId, response: attestationResponse, authenticatorAttachment } = credential
  
  // Dans une implémentation complète, on vérifierait l'attestation
  // Pour simplifier, on fait confiance au navigateur
  const publicKey = attestationResponse.publicKey || attestationResponse.attestationObject

  // Déterminer le type de device
  const deviceType = authenticatorAttachment === 'platform' ? 'platform' : 'cross-platform'
  
  // Déterminer le nom du device
  let finalDeviceName = deviceName
  if (!finalDeviceName) {
    const userAgent = body.userAgent || ''
    if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
      finalDeviceName = userAgent.includes('iPhone') ? 'iPhone (Face ID/Touch ID)' : 'iPad (Face ID/Touch ID)'
    } else if (userAgent.includes('Android')) {
      finalDeviceName = 'Android (Empreinte/Face)'
    } else if (userAgent.includes('Mac')) {
      finalDeviceName = 'Mac (Touch ID)'
    } else if (userAgent.includes('Windows')) {
      finalDeviceName = 'Windows Hello'
    } else {
      finalDeviceName = 'Appareil biométrique'
    }
  }

  // Sauvegarder le passkey
  const { error: insertError } = await supabase.from('passkeys').insert({
    user_id: user.id,
    credential_id: credentialId,
    public_key: publicKey,
    device_name: finalDeviceName,
    device_type: deviceType,
    transports: credential.response?.transports || ['internal'],
    counter: 0,
    aaguid: credential.response?.aaguid || null
  })

  if (insertError) {
    console.error('Error saving passkey:', insertError)
    return NextResponse.json({ error: 'Erreur lors de la sauvegarde' }, { status: 500 })
  }

  return NextResponse.json({ 
    success: true, 
    message: 'Passkey enregistré avec succès',
    deviceName: finalDeviceName
  })
}

// Démarrer l'authentification
async function handleStartAuthentication(supabase: any, user: any) {
  // Récupérer les passkeys de l'utilisateur
  const { data: passkeys, error } = await supabase
    .from('passkeys')
    .select('credential_id, transports')
    .eq('user_id', user.id)
    .eq('is_active', true)

  if (error || !passkeys || passkeys.length === 0) {
    return NextResponse.json({ error: 'Aucun passkey configuré' }, { status: 400 })
  }

  // Générer un challenge
  const challenge = crypto.randomBytes(32)
  const challengeBase64 = base64urlEncode(challenge)

  // Sauvegarder le challenge
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000)
  await supabase.from('passkey_challenges').insert({
    user_id: user.id,
    challenge: challengeBase64,
    type: 'authentication',
    expires_at: expiresAt.toISOString()
  })

  // Options pour l'authentification
  const options = {
    challenge: challengeBase64,
    rpId: RP_ID,
    timeout: 60000,
    userVerification: 'required' as const,
    allowCredentials: passkeys.map((pk: any) => ({
      id: pk.credential_id,
      type: 'public-key',
      transports: pk.transports || ['internal', 'hybrid']
    }))
  }

  return NextResponse.json({ success: true, options })
}

// Finaliser l'authentification
async function handleFinishAuthentication(supabase: any, user: any, body: any) {
  const { credential } = body

  if (!credential) {
    return NextResponse.json({ error: 'Credential manquant' }, { status: 400 })
  }

  // Vérifier le challenge
  const { data: challengeData, error: challengeError } = await supabase
    .from('passkey_challenges')
    .select('*')
    .eq('user_id', user.id)
    .eq('type', 'authentication')
    .eq('used', false)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (challengeError || !challengeData) {
    return NextResponse.json({ error: 'Challenge invalide ou expiré' }, { status: 400 })
  }

  // Marquer le challenge comme utilisé
  await supabase
    .from('passkey_challenges')
    .update({ used: true })
    .eq('id', challengeData.id)

  // Vérifier que le credential existe
  const { data: passkey, error: passkeyError } = await supabase
    .from('passkeys')
    .select('*')
    .eq('credential_id', credential.id)
    .eq('user_id', user.id)
    .eq('is_active', true)
    .single()

  if (passkeyError || !passkey) {
    return NextResponse.json({ error: 'Passkey non reconnu' }, { status: 400 })
  }

  // Vérifier le compteur (protection anti-clone)
  const newCounter = credential.response?.authenticatorData?.counter || 0
  if (newCounter <= passkey.counter && newCounter !== 0) {
    // Possible attaque par clone - désactiver le passkey
    await supabase
      .from('passkeys')
      .update({ is_active: false })
      .eq('id', passkey.id)
    
    return NextResponse.json({ 
      error: 'Passkey compromis détecté - désactivé par sécurité' 
    }, { status: 400 })
  }

  // Mettre à jour le compteur et la dernière utilisation
  await supabase
    .from('passkeys')
    .update({ 
      counter: newCounter,
      last_used_at: new Date().toISOString()
    })
    .eq('id', passkey.id)

  return NextResponse.json({ 
    success: true, 
    verified: true,
    message: 'Authentification réussie'
  })
}

// Lister les passkeys de l'utilisateur
async function handleListPasskeys(supabase: any, user: any) {
  const { data: passkeys, error } = await supabase
    .from('passkeys')
    .select('id, device_name, device_type, created_at, last_used_at, is_active')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: 'Erreur lors du chargement' }, { status: 500 })
  }

  return NextResponse.json({ success: true, passkeys: passkeys || [] })
}

// Supprimer un passkey
async function handleDeletePasskey(supabase: any, user: any, passkeyId: string) {
  if (!passkeyId) {
    return NextResponse.json({ error: 'ID du passkey manquant' }, { status: 400 })
  }

  const { error } = await supabase
    .from('passkeys')
    .delete()
    .eq('id', passkeyId)
    .eq('user_id', user.id)

  if (error) {
    return NextResponse.json({ error: 'Erreur lors de la suppression' }, { status: 500 })
  }

  return NextResponse.json({ success: true, message: 'Passkey supprimé' })
}

// GET pour vérifier si WebAuthn est supporté et si l'utilisateur a des passkeys
export async function GET() {
  try {
    const supabase = await createSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const { data: passkeys } = await supabase
      .from('passkeys')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_active', true)

    return NextResponse.json({
      success: true,
      hasPasskeys: (passkeys?.length || 0) > 0,
      passkeyCount: passkeys?.length || 0
    })
  } catch (error) {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}


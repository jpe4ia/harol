import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

// Client admin Supabase
function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

// Vérifier l'utilisateur connecté
async function getAuthUser() {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { get: (name) => cookieStore.get(name)?.value } }
  )
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

// Configuration Yousign
const YOUSIGN_API_URL = process.env.YOUSIGN_API_URL || 'https://api.yousign.app/v3'
const YOUSIGN_API_KEY = process.env.YOUSIGN_API_KEY

// Générer le PDF du Pacte d'Actionnaires pour Yousign
async function generatePactePDF(profile: any, pacteData: any): Promise<string> {
  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Pacte d'Actionnaires - HAROL</title>
  <style>
    body { font-family: 'Times New Roman', serif; font-size: 11pt; line-height: 1.6; color: #333; margin: 40px; }
    .header { text-align: center; margin-bottom: 30px; }
    .title { font-size: 18pt; font-weight: bold; margin: 30px 0; text-align: center; text-transform: uppercase; border-top: 2px solid #C5A052; border-bottom: 2px solid #C5A052; padding: 15px 0; }
    .parties { margin: 20px 0; padding: 15px; background: #f5f5f5; }
    .article { margin: 20px 0; }
    .article-title { font-size: 12pt; font-weight: bold; margin-bottom: 10px; }
    .signature-zone { margin-top: 60px; padding: 30px; border: 2px solid #C5A052; }
    .signature-placeholder { width: 200px; height: 80px; border: 1px dashed #999; margin-top: 10px; display: inline-block; }
  </style>
</head>
<body>
  <div class="header">
    <h1 style="color: #C5A052; letter-spacing: 3px;">HAROL</h1>
    <p>Gestion de Capital Privé</p>
  </div>

  <div class="title">PACTE D'ACTIONNAIRES</div>

  <div class="parties">
    <p><strong>Entre les soussignés :</strong></p>
    <p><strong>La Société</strong> : HAROL, société par actions simplifiée (SAS), représentée par M. Jérémy PETIN, Président.</p>
    <p><strong>L'Actionnaire</strong> : ${profile.full_name || profile.email}</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 1 – OBJET DU PACTE</div>
    <p>Le présent pacte définit les règles régissant la détention du capital, la gouvernance, la cessibilité des actions et la protection du fondateur dans le cadre de l'activité de trading pour compte propre.</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 2 – STATUT DES ACTIONNAIRES</div>
    <p>L'Actionnaire reconnaît ne pas être client de la Société, ne bénéficier d'aucune garantie en capital ou de performance, et ne pas recevoir de conseil financier personnalisé. L'Actionnaire intervient exclusivement en qualité d'associé.</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 3 – GOUVERNANCE</div>
    <p>Le Président dispose des pleins pouvoirs pour définir et exécuter la stratégie de trading, utiliser des algorithmes, gérer les risques et engager la Société. Les Actionnaires s'interdisent toute intervention dans les décisions de trading.</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 4 – INFORMATION DES ACTIONNAIRES</div>
    <p>Les Actionnaires bénéficient uniquement des documents légaux obligatoires et d'une information globale. Aucune obligation de reporting détaillé n'est due.</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 5 – RISQUE ET RESPONSABILITÉ</div>
    <p>L'Actionnaire reconnaît que l'activité comporte un risque élevé de perte en capital. L'Actionnaire renonce irrévocablement à toute action contre la Société ou le Président au titre des pertes subies, sauf faute lourde ou fraude avérée.</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 6 – CESSIBILITÉ DES ACTIONS</div>
    <p>Toute cession d'actions à un tiers est soumise à l'agrément du Président, qui peut refuser sans obligation de motivation.</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 7 – SORTIE DES ACTIONNAIRES</div>
    <p>L'Actionnaire reconnaît l'absence de liquidité garantie et l'absence de droit automatique de sortie. Toute sortie anticipée est soumise à l'accord du Président.</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 8 – NON-CONTESTATION</div>
    <p>L'Actionnaire s'engage à ne pas contester la stratégie de trading, la volatilité des résultats ou les décisions du Président.</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 9 – CONFIDENTIALITÉ</div>
    <p>L'Actionnaire s'engage à une stricte confidentialité concernant les stratégies, algorithmes, performances et informations internes.</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 10 – DURÉE</div>
    <p>Le présent pacte est conclu pour une durée indéterminée. Il s'applique tant que l'Actionnaire détient des actions de la Société.</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 11 – DROIT APPLICABLE</div>
    <p>Le présent pacte est soumis au droit français. Tout litige relève de la compétence exclusive des tribunaux compétents.</p>
  </div>

  <div class="signature-zone">
    <p style="font-weight: bold;">SIGNATURES</p>
    <table width="100%">
      <tr>
        <td width="50%">
          <p><strong>Le Président</strong></p>
          <p>M. Jérémy PETIN</p>
          <div class="signature-placeholder"></div>
        </td>
        <td width="50%">
          <p><strong>L'Actionnaire</strong></p>
          <p>${profile.full_name || profile.email}</p>
          <p style="font-size: 9pt; color: #666;">Email : ${profile.email}</p>
          <div class="signature-placeholder"></div>
        </td>
      </tr>
    </table>
  </div>

  <p style="margin-top: 40px; font-size: 9pt; text-align: center; color: #666;">
    HAROL - Pacte d'Actionnaires v1.0 - Document soumis à signature électronique qualifiée via Yousign
  </p>
</body>
</html>
  `

  // Convertir HTML en base64 (le PDF sera généré par Yousign)
  const base64 = Buffer.from(html).toString('base64')
  return base64
}

// POST: Créer une procédure de signature Yousign
export async function POST(request: Request) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Vérifier que Yousign est configuré
    if (!YOUSIGN_API_KEY) {
      return NextResponse.json({ 
        error: 'Yousign non configuré',
        fallback: true // Indique au client d'utiliser la signature simple
      }, { status: 400 })
    }

    const adminClient = createAdminClient()

    // Vérifier si Yousign est activé dans la config
    const { data: config } = await adminClient
      .from('config_system')
      .select('config_value')
      .eq('config_key', 'yousign_enabled')
      .single()

    if (!config || config.config_value !== 'true') {
      return NextResponse.json({ 
        error: 'Signature électronique avancée désactivée',
        fallback: true
      }, { status: 400 })
    }

    // Récupérer le profil de l'utilisateur
    const { data: profile } = await adminClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (!profile) {
      return NextResponse.json({ error: 'Profil non trouvé' }, { status: 404 })
    }

    const body = await request.json()
    const { pacteData } = body

    // 1. Créer le document dans Yousign
    const documentResponse = await fetch(`${YOUSIGN_API_URL}/documents`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${YOUSIGN_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: `Pacte_Actionnaires_${profile.full_name?.replace(/\s/g, '_') || 'Actionnaire'}.pdf`,
        content: await generatePactePDF(profile, pacteData),
        content_type: 'text/html' // Yousign convertira en PDF
      })
    })

    if (!documentResponse.ok) {
      const errorData = await documentResponse.text()
      console.error('Yousign document error:', errorData)
      return NextResponse.json({ 
        error: 'Erreur lors de la création du document',
        fallback: true
      }, { status: 500 })
    }

    const document = await documentResponse.json()

    // 2. Créer la procédure de signature
    const signatureRequestResponse = await fetch(`${YOUSIGN_API_URL}/signature_requests`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${YOUSIGN_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: `Pacte d'Actionnaires - ${profile.full_name || profile.email}`,
        delivery_mode: 'email',
        timezone: 'Europe/Paris',
        documents: [document.id],
        signers: [
          {
            info: {
              first_name: profile.full_name?.split(' ')[0] || 'Actionnaire',
              last_name: profile.full_name?.split(' ').slice(1).join(' ') || '',
              email: profile.email,
              locale: 'fr'
            },
            signature_level: 'electronic_signature', // Signature avancée
            signature_authentication_mode: 'otp_email', // OTP par email
            fields: [
              {
                document_id: document.id,
                type: 'signature',
                page: 1, // Dernière page
                x: 350,
                y: 650,
                width: 180,
                height: 60
              }
            ]
          }
        ],
        external_id: user.id, // Pour le webhook
        custom_experience_id: process.env.YOUSIGN_EXPERIENCE_ID || undefined,
        webhook_subscription_id: process.env.YOUSIGN_WEBHOOK_ID || undefined
      })
    })

    if (!signatureRequestResponse.ok) {
      const errorData = await signatureRequestResponse.text()
      console.error('Yousign signature request error:', errorData)
      return NextResponse.json({ 
        error: 'Erreur lors de la création de la procédure de signature',
        fallback: true
      }, { status: 500 })
    }

    const signatureRequest = await signatureRequestResponse.json()

    // 3. Activer la procédure de signature
    const activateResponse = await fetch(`${YOUSIGN_API_URL}/signature_requests/${signatureRequest.id}/activate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${YOUSIGN_API_KEY}`,
        'Content-Type': 'application/json'
      }
    })

    if (!activateResponse.ok) {
      console.error('Yousign activate error:', await activateResponse.text())
      return NextResponse.json({ 
        error: 'Erreur lors de l\'activation de la signature',
        fallback: true
      }, { status: 500 })
    }

    const activatedRequest = await activateResponse.json()

    // 4. Sauvegarder la référence dans la base de données
    await adminClient
      .from('yousign_signatures')
      .insert({
        user_id: user.id,
        signature_request_id: signatureRequest.id,
        document_id: document.id,
        document_type: 'pacte_actionnaires',
        status: 'pending',
        signer_url: activatedRequest.signers?.[0]?.signature_link || null
      })

    return NextResponse.json({
      success: true,
      signatureRequestId: signatureRequest.id,
      signerUrl: activatedRequest.signers?.[0]?.signature_link,
      status: 'pending'
    })

  } catch (error) {
    console.error('Yousign API error:', error)
    return NextResponse.json({ 
      error: 'Erreur serveur',
      fallback: true
    }, { status: 500 })
  }
}

// GET: Vérifier le statut d'une signature
export async function GET(request: Request) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const signatureRequestId = searchParams.get('id')

    if (!signatureRequestId) {
      // Vérifier si Yousign est activé
      const adminClient = createAdminClient()
      const { data: config } = await adminClient
        .from('config_system')
        .select('config_value')
        .eq('config_key', 'yousign_enabled')
        .single()

      return NextResponse.json({
        enabled: config?.config_value === 'true',
        configured: !!YOUSIGN_API_KEY
      })
    }

    if (!YOUSIGN_API_KEY) {
      return NextResponse.json({ error: 'Yousign non configuré' }, { status: 400 })
    }

    const response = await fetch(`${YOUSIGN_API_URL}/signature_requests/${signatureRequestId}`, {
      headers: {
        'Authorization': `Bearer ${YOUSIGN_API_KEY}`,
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'Signature non trouvée' }, { status: 404 })
    }

    const signatureRequest = await response.json()

    return NextResponse.json({
      success: true,
      status: signatureRequest.status,
      signers: signatureRequest.signers?.map((s: any) => ({
        email: s.info?.email,
        status: s.status,
        signedAt: s.signed_at
      }))
    })

  } catch (error) {
    console.error('Yousign status error:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}






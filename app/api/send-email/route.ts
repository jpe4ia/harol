import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { 
  kycApprovedEmail, 
  kycReceivedEmail, 
  kycRejectedEmail, 
  welcomeEmail 
} from '@/lib/email-templates'

// Types de templates disponibles
type EmailTemplate = 'kyc_approved' | 'kyc_received' | 'kyc_rejected' | 'welcome'

interface SendEmailRequest {
  to: string
  template: EmailTemplate
  userName: string
  reason?: string // Pour kyc_rejected
}

export async function POST(request: NextRequest) {
  try {
    // Vérifier que l'utilisateur est admin
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || !['super_admin', 'admin'].includes(profile.role)) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }

    // Récupérer les données de la requête
    const body: SendEmailRequest = await request.json()
    const { to, template, userName, reason } = body

    if (!to || !template || !userName) {
      return NextResponse.json({ error: 'Paramètres manquants' }, { status: 400 })
    }

    // Vérifier la clé API Resend
    const resendApiKey = process.env.RESEND_API_KEY
    if (!resendApiKey) {
      console.error('RESEND_API_KEY non configurée')
      return NextResponse.json({ error: 'Service email non configuré' }, { status: 500 })
    }

    const resend = new Resend(resendApiKey)

    // Sélectionner le template
    let emailContent: { subject: string; html: string }
    
    switch (template) {
      case 'kyc_approved':
        emailContent = kycApprovedEmail(userName)
        break
      case 'kyc_received':
        emailContent = kycReceivedEmail(userName)
        break
      case 'kyc_rejected':
        emailContent = kycRejectedEmail(userName, reason)
        break
      case 'welcome':
        emailContent = welcomeEmail(userName)
        break
      default:
        return NextResponse.json({ error: 'Template inconnu' }, { status: 400 })
    }

    // Envoyer l'email
    const { data, error } = await resend.emails.send({
      from: 'HAROL <noreply@harol.org>', // Nécessite un domaine vérifié sur Resend
      to: [to],
      subject: emailContent.subject,
      html: emailContent.html,
    })

    if (error) {
      console.error('Erreur envoi email:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Logger l'envoi dans la base de données (optionnel)
    await supabase
      .from('notifications')
      .insert({
        user_id: user.id,
        type: 'email_sent',
        title: `Email envoyé: ${template}`,
        message: `Email "${emailContent.subject}" envoyé à ${to}`,
      })
      .single()

    return NextResponse.json({ 
      success: true, 
      messageId: data?.id,
      message: `Email envoyé à ${to}`
    })

  } catch (error) {
    console.error('Erreur API send-email:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    )
  }
}


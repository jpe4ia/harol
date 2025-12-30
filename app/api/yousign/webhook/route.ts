import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import crypto from 'crypto'

// Client admin Supabase
function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

// Vérifier la signature du webhook Yousign
function verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex')
  
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  )
}

export async function POST(request: Request) {
  try {
    const payload = await request.text()
    const signature = request.headers.get('x-yousign-signature') || ''
    const webhookSecret = process.env.YOUSIGN_WEBHOOK_SECRET

    // Vérifier la signature si configurée
    if (webhookSecret && signature) {
      const isValid = verifyWebhookSignature(payload, signature, webhookSecret)
      if (!isValid) {
        console.error('Invalid webhook signature')
        return NextResponse.json({ error: 'Signature invalide' }, { status: 401 })
      }
    }

    const event = JSON.parse(payload)
    console.log('Yousign webhook received:', event.type)

    const adminClient = createAdminClient()

    switch (event.type) {
      case 'signature_request.done': {
        // La signature est complète
        const signatureRequestId = event.data?.signature_request?.id
        const externalId = event.data?.signature_request?.external_id // user_id
        
        if (!signatureRequestId) break

        // Mettre à jour le statut dans notre base
        const { data: yousignRecord } = await adminClient
          .from('yousign_signatures')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString()
          })
          .eq('signature_request_id', signatureRequestId)
          .select()
          .single()

        if (yousignRecord) {
          // Mettre à jour le workflow de l'utilisateur
          const { data: workflow } = await adminClient
            .from('onboarding_workflow')
            .select('id')
            .eq('user_id', yousignRecord.user_id)
            .single()

          if (workflow) {
            // Enregistrer la signature du pacte
            await adminClient
              .from('pacte_signatures')
              .insert({
                user_id: yousignRecord.user_id,
                workflow_id: workflow.id,
                pacte_version: '1.0',
                signatory_name: 'Signature électronique Yousign',
                signature_location: 'Signature électronique',
                signature_date: new Date().toISOString().split('T')[0],
                confirms_article_2: true,
                confirms_article_3: true,
                confirms_article_5: true,
                confirms_article_6: true,
                confirms_article_7: true,
                confirms_article_8: true,
                confirms_article_9: true,
                accepts_full_agreement: true,
                yousign_signature_id: signatureRequestId,
                signed_at: new Date().toISOString()
              })

            // Mettre à jour le workflow
            await adminClient
              .from('onboarding_workflow')
              .update({
                step_pacte: 'completed',
                pacte_signed_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              })
              .eq('id', workflow.id)

            // Logger l'action
            await adminClient
              .from('workflow_audit_log')
              .insert({
                workflow_id: workflow.id,
                user_id: yousignRecord.user_id,
                action: 'pacte_signed_yousign',
                step: 'pacte',
                details: {
                  yousign_id: signatureRequestId,
                  signature_type: 'electronic_advanced'
                }
              })

            // Envoyer un email de confirmation
            try {
              await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'https://www.harol.org'}/api/send-email`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  userId: yousignRecord.user_id,
                  templateType: 'pacte_signed',
                  data: {
                    signatureType: 'Yousign (Signature Électronique Avancée)',
                    signatureId: signatureRequestId
                  }
                })
              })
            } catch (emailError) {
              console.error('Error sending pacte signed email:', emailError)
            }
          }
        }
        break
      }

      case 'signature_request.expired': {
        const signatureRequestId = event.data?.signature_request?.id
        if (signatureRequestId) {
          await adminClient
            .from('yousign_signatures')
            .update({ status: 'expired' })
            .eq('signature_request_id', signatureRequestId)
        }
        break
      }

      case 'signature_request.declined': {
        const signatureRequestId = event.data?.signature_request?.id
        if (signatureRequestId) {
          await adminClient
            .from('yousign_signatures')
            .update({ 
              status: 'declined',
              decline_reason: event.data?.signature_request?.decline_reason || null
            })
            .eq('signature_request_id', signatureRequestId)
        }
        break
      }

      case 'signer.done': {
        // Un signataire a terminé
        const signatureRequestId = event.data?.signature_request?.id
        const signerEmail = event.data?.signer?.info?.email
        const signedAt = event.data?.signer?.signed_at
        
        console.log(`Signer ${signerEmail} completed at ${signedAt}`)
        break
      }

      default:
        console.log('Unhandled webhook event:', event.type)
    }

    return NextResponse.json({ received: true })

  } catch (error) {
    console.error('Webhook processing error:', error)
    return NextResponse.json({ error: 'Erreur de traitement' }, { status: 500 })
  }
}

// Yousign peut aussi envoyer des requêtes GET pour vérifier l'endpoint
export async function GET() {
  return NextResponse.json({ status: 'ok', service: 'yousign-webhook' })
}






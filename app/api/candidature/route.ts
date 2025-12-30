import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

// Client admin Supabase
function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const headersList = await headers()
    
    // Récupérer l'IP
    const forwardedFor = headersList.get('x-forwarded-for')
    const ip = forwardedFor ? forwardedFor.split(',')[0] : headersList.get('x-real-ip') || 'unknown'
    
    // Validation des champs requis
    const requiredFields = ['full_name', 'email', 'motivation']
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Le champ ${field} est requis` },
          { status: 400 }
        )
      }
    }

    // Validation email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(body.email)) {
      return NextResponse.json(
        { error: 'Adresse email invalide' },
        { status: 400 }
      )
    }

    // Validation marchés et stratégies
    if (!body.markets_traded || body.markets_traded.length === 0) {
      return NextResponse.json(
        { error: 'Veuillez sélectionner au moins un marché' },
        { status: 400 }
      )
    }

    if (!body.strategies_used || body.strategies_used.length === 0) {
      return NextResponse.json(
        { error: 'Veuillez sélectionner au moins une stratégie' },
        { status: 400 }
      )
    }

    const adminClient = createAdminClient()

    // Vérifier si l'email existe déjà
    const { data: existing } = await adminClient
      .from('trader_candidatures')
      .select('id')
      .eq('email', body.email)
      .single()

    if (existing) {
      return NextResponse.json(
        { error: 'Une candidature avec cet email existe déjà' },
        { status: 409 }
      )
    }

    // Créer la candidature
    const { data: candidature, error } = await adminClient
      .from('trader_candidatures')
      .insert({
        full_name: body.full_name,
        email: body.email,
        phone: body.phone || null,
        city: body.city || null,
        country: body.country || 'France',
        trading_experience_years: body.trading_experience_years || 0,
        markets_traded: body.markets_traded,
        strategies_used: body.strategies_used,
        average_monthly_return: body.average_monthly_return || null,
        max_drawdown_experienced: body.max_drawdown_experienced || null,
        capital_available: body.capital_available || null,
        available_hours_per_day: body.available_hours_per_day || 8,
        has_own_setup: body.has_own_setup || false,
        motivation: body.motivation,
        linkedin_url: body.linkedin_url || null,
        ip_address: ip,
        status: 'pending'
      })
      .select()
      .single()

    if (error) {
      console.error('Erreur création candidature:', error)
      return NextResponse.json(
        { error: 'Erreur lors de la création de la candidature' },
        { status: 500 }
      )
    }

    // Envoyer une notification email aux admins (optionnel)
    try {
      await fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'https://www.harol.org'}/api/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: 'admin@harol.org', // À configurer
          template: 'new_candidature',
          candidateName: body.full_name,
          candidateEmail: body.email
        })
      })
    } catch (emailError) {
      console.error('Erreur envoi notification:', emailError)
      // Ne pas bloquer si l'email échoue
    }

    return NextResponse.json({
      success: true,
      message: 'Candidature enregistrée avec succès',
      id: candidature.id
    })

  } catch (error) {
    console.error('Erreur API candidature:', error)
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}

// GET - Pour les admins
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')

    const adminClient = createAdminClient()

    let query = adminClient
      .from('trader_candidatures')
      .select('*')
      .order('created_at', { ascending: false })

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) {
      console.error('Erreur récupération candidatures:', error)
      return NextResponse.json(
        { error: 'Erreur lors de la récupération des candidatures' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, candidatures: data })

  } catch (error) {
    console.error('Erreur API GET candidatures:', error)
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}

// PATCH - Mettre à jour le statut d'une candidature
export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const { id, status, admin_notes, interview_date, reviewed_by } = body

    if (!id || !status) {
      return NextResponse.json(
        { error: 'ID et statut requis' },
        { status: 400 }
      )
    }

    const validStatuses = ['pending', 'under_review', 'interview_scheduled', 'accepted', 'rejected']
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Statut invalide' },
        { status: 400 }
      )
    }

    const adminClient = createAdminClient()

    const updates: Record<string, unknown> = {
      status,
      updated_at: new Date().toISOString()
    }

    if (admin_notes !== undefined) updates.admin_notes = admin_notes
    if (interview_date !== undefined) updates.interview_date = interview_date
    if (reviewed_by) {
      updates.reviewed_by = reviewed_by
      updates.reviewed_at = new Date().toISOString()
    }

    const { data, error } = await adminClient
      .from('trader_candidatures')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Erreur mise à jour candidature:', error)
      return NextResponse.json(
        { error: 'Erreur lors de la mise à jour' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, candidature: data })

  } catch (error) {
    console.error('Erreur API PATCH candidature:', error)
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}






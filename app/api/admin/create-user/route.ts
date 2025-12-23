import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

// Client admin avec service role key pour créer des utilisateurs
function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
  
  if (!supabaseServiceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured')
  }
  
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

// Vérifier que l'utilisateur actuel est admin
async function verifyAdmin() {
  try {
    const cookieStore = await cookies()
    
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
        },
      }
    )
    
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError) {
      console.error('Auth error:', userError)
      return null
    }
    
    if (!user) {
      console.error('No user found')
      return null
    }
    
    // Utiliser le client admin pour lire le profil (évite les problèmes RLS)
    const adminClient = createAdminClient()
    const { data: profile, error: profileError } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
    
    if (profileError) {
      console.error('Profile error:', profileError)
      return null
    }
    
    if (!profile || !['super_admin', 'admin'].includes(profile.role)) {
      console.error('User is not admin:', profile?.role)
      return null
    }
    
    return profile
  } catch (error) {
    console.error('verifyAdmin error:', error)
    return null
  }
}

export async function POST(request: Request) {
  try {
    // Vérifier les permissions
    const admin = await verifyAdmin()
    if (!admin) {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { email, password, full_name, role, investment_amount, shares_percentage } = body

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email et mot de passe requis' },
        { status: 400 }
      )
    }

    // Seul un super_admin peut créer d'autres admins
    if (admin.role !== 'super_admin' && (role === 'admin' || role === 'super_admin')) {
      return NextResponse.json(
        { error: 'Seul un Super Admin peut créer des administrateurs' },
        { status: 403 }
      )
    }

    const adminClient = createAdminClient()

    // Créer l'utilisateur avec le client admin
    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: full_name || ''
      }
    })

    if (authError) {
      console.error('Auth error:', authError)
      return NextResponse.json(
        { error: authError.message },
        { status: 400 }
      )
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: 'Erreur lors de la création de l\'utilisateur' },
        { status: 500 }
      )
    }

    const userId = authData.user.id
    const userRole = role || 'actionnaire'
    
    console.log('User created in auth:', userId, email)

    // Attendre un peu pour laisser le trigger s'exécuter
    await new Promise(resolve => setTimeout(resolve, 500))

    // Vérifier si le profil a été créé par le trigger
    const { data: existingProfile, error: checkError } = await adminClient
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .single()

    if (checkError || !existingProfile) {
      // Le trigger n'a pas créé le profil, le créer manuellement
      console.log('Profile not created by trigger, creating manually...')
      
      const { error: insertError } = await adminClient
        .from('profiles')
        .insert({
          id: userId,
          email: email,
          full_name: full_name || '',
          role: userRole,
          investment_amount: investment_amount || 0,
          shares_percentage: shares_percentage || 0,
          investment_date: investment_amount > 0 ? new Date().toISOString() : null,
          kyc_status: 'pending',
          status: 'active'
        })

      if (insertError) {
        console.error('Profile insert error:', insertError)
        // Supprimer l'utilisateur auth si le profil n'a pas pu être créé
        await adminClient.auth.admin.deleteUser(userId)
        return NextResponse.json(
          { error: 'Erreur lors de la création du profil: ' + insertError.message },
          { status: 500 }
        )
      }
      
      console.log('Profile created manually')
    } else {
      // Le profil existe, le mettre à jour
      console.log('Profile exists, updating...')
      
      const { error: updateError } = await adminClient
        .from('profiles')
        .update({
          full_name: full_name || '',
          role: userRole,
          investment_amount: investment_amount || 0,
          shares_percentage: shares_percentage || 0,
          investment_date: investment_amount > 0 ? new Date().toISOString() : null,
          kyc_status: 'pending',
          status: 'active'
        })
        .eq('id', userId)

      if (updateError) {
        console.error('Profile update error:', updateError)
      }
    }

    // Vérifier que le profil existe maintenant
    const { data: finalProfile, error: finalCheckError } = await adminClient
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (finalCheckError || !finalProfile) {
      console.error('Final profile check failed:', finalCheckError)
      await adminClient.auth.admin.deleteUser(userId)
      return NextResponse.json(
        { error: 'Impossible de vérifier la création du profil' },
        { status: 500 }
      )
    }

    console.log('Profile confirmed:', finalProfile.email, finalProfile.role)

    // Créer le workflow d'onboarding pour les actionnaires
    if (userRole === 'actionnaire') {
      // Supprimer d'abord tout workflow existant (au cas où)
      await adminClient
        .from('onboarding_workflow')
        .delete()
        .eq('user_id', userId)

      const { data: workflowData, error: workflowError } = await adminClient
        .from('onboarding_workflow')
        .insert({
          user_id: userId,
          step_questionnaire: 'pending',
          step_pacte: 'pending',
          step_kyc: 'pending',
          step_final: 'pending'
        })
        .select()
        .single()

      if (workflowError) {
        console.error('Workflow error:', workflowError)
        return NextResponse.json(
          { error: 'Utilisateur créé mais workflow non créé: ' + workflowError.message },
          { status: 500 }
        )
      }

      console.log('Workflow created:', workflowData?.id)
    }

    return NextResponse.json({
      success: true,
      user: {
        id: userId,
        email: authData.user.email,
        role: userRole
      }
    })

  } catch (error) {
    console.error('Create user error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    )
  }
}

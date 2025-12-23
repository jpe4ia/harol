import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value,
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value: '',
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value: '',
            ...options,
          })
        },
      },
    }
  )

  const { data: { session } } = await supabase.auth.getSession()

  // Routes protégées
  const protectedRoutes = ['/portail', '/admin']
  const isProtectedRoute = protectedRoutes.some(route => 
    request.nextUrl.pathname.startsWith(route)
  )

  // Si route protégée et pas de session, rediriger vers login
  if (isProtectedRoute && !session) {
    const redirectUrl = new URL('/client', request.url)
    redirectUrl.searchParams.set('redirect', request.nextUrl.pathname)
    return NextResponse.redirect(redirectUrl)
  }

  // Vérifier le profil utilisateur (statut et rôle)
  if (isProtectedRoute && session) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', session.user.id)
      .single()
    
    // Si utilisateur archivé ou suspendu, déconnecter et rediriger
    if (profile?.status === 'archived' || profile?.status === 'suspended') {
      // Déconnecter l'utilisateur
      await supabase.auth.signOut()
      const redirectUrl = new URL('/client', request.url)
      redirectUrl.searchParams.set('error', profile.status === 'archived' ? 'archived' : 'suspended')
      return NextResponse.redirect(redirectUrl)
    }

    // Si route admin, vérifier le rôle
    if (request.nextUrl.pathname.startsWith('/admin')) {
      if (!profile || !['super_admin', 'admin'].includes(profile.role)) {
        return NextResponse.redirect(new URL('/portail', request.url))
      }
    }
  }

  return response
}

export const config = {
  matcher: [
    '/portail/:path*',
    '/admin/:path*',
  ],
}


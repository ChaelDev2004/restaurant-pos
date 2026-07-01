// middleware.ts - For Supabase SSR
import { createServerClient } from '@supabase/ssr'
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
        set(name: string, value: string, options: any) {
          response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: any) {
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

  const pathname = request.nextUrl.pathname

  // Define protected routes
  const protectedRoutes = ['/cashier', '/dashboard', '/users', '/kitchen', '/admin', '/pos']
  const adminOnlyRoutes = ['/users', '/admin', '/dashboard']
  const staffRoutes = ['/cashier', '/kitchen', '/pos']

  const isProtectedRoute = protectedRoutes.some(route => 
    pathname === route || pathname.startsWith(`${route}/`)
  )
  const isAdminOnlyRoute = adminOnlyRoutes.some(route => 
    pathname === route || pathname.startsWith(`${route}/`)
  )
  const isStaffRoute = staffRoutes.some(route => 
    pathname === route || pathname.startsWith(`${route}/`)
  )

  // Skip middleware for public routes
  if (
    pathname === '/' ||
    pathname === '/about' ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/signup') ||
    pathname.startsWith('/auth') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.includes('.')
  ) {
    return response
  }

  if (!session && isProtectedRoute) {
    const redirectUrl = new URL('/login', request.url)
    redirectUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(redirectUrl)
  }

  if (session) {
    try {
      const { data: user } = await supabase
        .from('users')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle()

      const userRole = user?.role || 'customer'

      if (isAdminOnlyRoute && userRole !== 'admin') {
        return NextResponse.redirect(new URL('/', request.url))
      }

      if (isStaffRoute && !['admin', 'staff', 'kitchen'].includes(userRole)) {
        return NextResponse.redirect(new URL('/', request.url))
      }

      if (isProtectedRoute && userRole === 'customer') {
        return NextResponse.redirect(new URL('/', request.url))
      }

    } catch (error) {
      console.error('Error checking user role:', error)
      if (isProtectedRoute) {
        return NextResponse.redirect(new URL('/', request.url))
      }
    }
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js)$).*)',
  ],
}
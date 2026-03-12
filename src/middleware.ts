import { NextRequest, NextResponse } from 'next/server'
import { isTokenExpired } from './lib/jwt'
import Logger from './lib/Logger'

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''

export default async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const pathWithoutBase = basePath && pathname.startsWith(basePath) ? pathname.slice(basePath.length) || '/' : pathname
  const accessTokenCookie = request.cookies.get('access_token')?.value
  const refreshTokenCookie = request.cookies.get('refresh_token')?.value
  const languageCookie = request.cookies.get('language')?.value
  const themeCookie = request.cookies.get('theme')?.value
  const path = pathname + search

  // Validate JWT tokens - treat expired tokens as non-existent
  // Add 5 second buffer to proactively refresh tokens that are about to expire
  const hasValidAccessToken = !!(accessTokenCookie && !isTokenExpired(accessTokenCookie, 5))
  const hasValidRefreshToken = !!(refreshTokenCookie && !isTokenExpired(refreshTokenCookie, 5))

  // Helper to create URLs with correct host/port from request headers.
  // nextUrl/url don't always containt the right host/port,
  // but nextjs populates the x-forwarded-host and x-forwarded-proto headers correctly.
  const createUrl = (path: string) => {
    try {
      const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || request.nextUrl.host
      const protocol = request.headers.get('x-forwarded-proto') || (host.includes('localhost') || host.includes('127.0.0.1') ? 'http' : 'https')
      const fullPath = basePath ? `${basePath}${path.startsWith('/') ? path : `/${path}`}` : path
      return new URL(fullPath, `${protocol}://${host}`)
    } catch (error) {
      Logger.error('[middleware] failed to create URL:', { path, error })
      // Fallback: use the current request's URL as base
      return new URL(path, request.nextUrl.origin)
    }
  }

  // Don't fetch server status in middleware (avoids backend address/fetch errors on every request).
  // Language can be set by the login page or app when they load.

  // Set default theme if cookie doesn't exist
  const shouldSetDefaultTheme = !themeCookie

  // Helper function to set theme cookie on any response
  const setLanguageCookie = (response: NextResponse) => {
    if (shouldSetDefaultTheme) {
      response.cookies.set('theme', 'dark', {
        httpOnly: false,
        secure: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 365 * 24 * 60 * 60 // 1 year
      })
    }
    return response
  }

  const redirect = (url: URL): NextResponse => setLanguageCookie(NextResponse.redirect(url))
  const next = (): NextResponse => setLanguageCookie(NextResponse.next())

  const isLoginRoute = pathWithoutBase === '/login'
  if (isLoginRoute) {
    if (hasValidAccessToken) {
      return redirect(createUrl('/library'))
    }
    if (hasValidRefreshToken) {
      return redirect(createUrl('/internal-api/refresh'))
    }
    return next()
  }

  // Non-login routes
  if (!hasValidAccessToken && !hasValidRefreshToken) {
    return redirect(createUrl('/login'))
  }

  if (!hasValidAccessToken && hasValidRefreshToken) {
    const refreshUrl = createUrl('/internal-api/refresh')
    if (pathWithoutBase !== '/') {
      refreshUrl.searchParams.set('redirect', path)
    }
    return redirect(refreshUrl)
  }

  if (pathWithoutBase === '/' || pathWithoutBase === '') {
    return redirect(createUrl('/library'))
  }

  const response = next()
  response.headers.set('x-current-path', path)
  return response
}

export const config = {
  // Exclude .../status so middleware doesn't run on every status poll (stops request storm)
  matcher: ['/((?!.*/status$)(?!api|internal-api|_next/static|_next/image|.*\\.png|.*\\.ico|.*\\.svg|.*\\.json).*)']
}

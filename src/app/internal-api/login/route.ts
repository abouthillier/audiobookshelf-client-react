import { NextResponse } from 'next/server'
import { getServerBaseUrl, setTokenCookies } from '../../../lib/api'
import { getTypeSafeTranslations } from '../../../lib/getTypeSafeTranslations'

export async function POST(request: Request) {
  const t = await getTypeSafeTranslations()

  try {
    const { username, password } = await request.json()

    const audiobookshelfServerUrl = getServerBaseUrl()
    console.log('[login] POST', `${audiobookshelfServerUrl}/login`)

    // Make login request to the Audiobookshelf server
    const loginResponse = await fetch(`${audiobookshelfServerUrl}/login`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-return-tokens': 'true'
      },
      body: JSON.stringify({ username, password })
    })

    if (loginResponse.type === 'opaqueredirect' || (loginResponse.status >= 300 && loginResponse.status < 400)) {
      console.error('Login backend redirected (status %s) – wrong BASE_PATH?', loginResponse.status)
      return NextResponse.json(
        { error: 'Backend redirected. Check BASE_PATH in .env.local matches server CONTEXT_PATH.' },
        { status: 502 }
      )
    }

    if (!loginResponse.ok) {
      const errBody = await loginResponse.text()
      try {
        const errJson = JSON.parse(errBody)
        if (errJson?.message) console.log('[login] backend 401:', errJson.message)
      } catch {
        if (errBody) console.log('[login] backend', loginResponse.status, errBody.slice(0, 200))
      }
      return NextResponse.json({ error: t('ErrorLoginFailed') }, { status: 401 })
    }

    const contentType = loginResponse.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      const text = await loginResponse.text()
      const isHtml = text.trimStart().startsWith('<!') || text.trimStart().startsWith('<html')
      console.error('Login backend returned non-JSON:', contentType, isHtml ? '(HTML)' : '', text.slice(0, 200))
      const msg = isHtml
        ? 'Backend returned HTML instead of JSON. Check that BASE_PATH in .env.local matches your server CONTEXT_PATH.'
        : t('ErrorInternalServerError')
      return NextResponse.json({ error: msg }, { status: 502 })
    }

    const data = await loginResponse.json()
    // Backend may return user.token (legacy) or user.accessToken when x-return-tokens is set
    const newAccessToken = data.user?.accessToken ?? data.user?.token
    const newRefreshToken = data.user?.refreshToken ?? null
    const userLanguage = data.serverSettings?.language

    if (!newAccessToken) {
      return NextResponse.json({ error: t('ErrorNoAccessTokenFound') }, { status: 401 })
    }

    const response = NextResponse.json(data)
    setTokenCookies(response, newAccessToken, newRefreshToken)

    // Set language cookie from user's server settings
    if (userLanguage) {
      response.cookies.set('language', userLanguage, {
        httpOnly: false,
        secure: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 365 * 24 * 60 * 60 // 1 year
      })
    }

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: t('ErrorInternalServerError') }, { status: 500 })
  }
}

/**
 * Base path when app is served under a subpath (e.g. NEXT_PUBLIC_BASE_PATH=/audiobookshelf).
 * Use for client-side fetch() and links so requests go to /audiobookshelf/internal-api/... not /internal-api/...
 */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''

export function apiPath(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`
  return `${basePath}${p}`
}

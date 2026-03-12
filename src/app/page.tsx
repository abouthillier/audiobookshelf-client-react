import { redirect } from 'next/navigation'

/**
 * Root route: redirect to /library (middleware also does this; this avoids 404 when basePath is set).
 */
export default function RootPage() {
  redirect('/library')
}

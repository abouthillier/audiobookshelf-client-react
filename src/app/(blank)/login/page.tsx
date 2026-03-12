import { getServerStatus } from '@/lib/api'
import LoginForm from './LoginForm'
import ServerInitForm from './ServerInitForm'

export const dynamic = 'force-dynamic'

const STATUS_TIMEOUT_MS = 5000

export default async function LoginPage() {
  let isServerInitialized = true // default: show login so page never hangs
  try {
    const status = await Promise.race([
      getServerStatus(),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error('timeout')), STATUS_TIMEOUT_MS))
    ])
    isServerInitialized = !!status?.isInit
  } catch {
    // Timeout or network error: show login form so user can try (backend may be slow/unreachable)
    isServerInitialized = true
  }

  return (
    <div className="min-h-full flex items-center justify-center -mt-[var(--header-height)]">
      {isServerInitialized ? <LoginForm /> : <ServerInitForm />}
    </div>
  )
}

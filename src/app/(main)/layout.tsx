import { MediaProvider } from '@/contexts/MediaContext'
import { MetadataProvider } from '@/contexts/MetadataContext'
import { EReaderProvider } from '@/contexts/EReaderContext'
import { SocketProvider } from '@/contexts/SocketContext'
import { TasksProvider } from '@/contexts/TasksContext'
import { UserProvider } from '@/contexts/UserContext'
import Reader from '@/components/readers/Reader'
import { getAccessToken, getCurrentUser, getData } from '@/lib/api'
import { redirect } from 'next/navigation'

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const accesstoken = await getAccessToken()
  const [currentUser] = await getData(getCurrentUser())

  if (!currentUser?.user) {
    console.error('Error getting user data')
    redirect(`/login`)
  }

  return (
    <SocketProvider accessToken={accesstoken}>
      <UserProvider initialUser={currentUser}>
        <TasksProvider>
          <MetadataProvider>
            <MediaProvider>
              <EReaderProvider>
                {children}
                <Reader />
              </EReaderProvider>
            </MediaProvider>
          </MetadataProvider>
        </TasksProvider>
      </UserProvider>
    </SocketProvider>
  )
}

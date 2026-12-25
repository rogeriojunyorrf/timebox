import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { CreateCapsuleForm } from '@/components/CreateCapsuleForm'

interface Capsule {
  id: string,
  title: string,
  content: string | null,
  createdAt: string,
  unlockAt: string,
  isUnlocked: boolean
}


export default async function HomePage() {
  const cookieStore = await cookies()
  const token = cookieStore.get('timebox_token')?.value

  if (!token) {
    redirect('/login')
  }

  const response = await fetch('http://localhost:3333/capsules', {
    cache: 'no-store',
    headers: {
      Cookie: `timebox_token=${token}`,
    },
  })

  if (response.status === 401) {
    redirect('/login')
  }
  const capsules: Capsule[] = await response.json()
  console.log('STATUS:', response.status, 'DATA:', capsules)

  return (
    <main>
      <h1>Timebox</h1>
      <CreateCapsuleForm />
      <ul>
        {capsules.map((capsule) => (
          <li key={capsule.id}>
            {capsule.title} - {capsule.isUnlocked ? 'Unlocked' : 'Locked'}
            {capsule.isUnlocked && capsule.content && <p>{capsule.content}</p>}
          </li>
        ))}
      </ul>
    </main>
  )
}
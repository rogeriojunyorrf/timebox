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
  const response = await fetch('http://localhost:3333/capsules', {
    cache: 'no-store',
  })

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
          </li>
        ))}
      </ul>
    </main>
  )
}
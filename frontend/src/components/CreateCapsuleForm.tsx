'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'



export function CreateCapsuleForm() {
    const router = useRouter()

    const [title, setTitle] = useState('')
    const [content, setContent] = useState('')
    const [unlockAt, setUnlockAt] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault()
        setError(null)
        setLoading(true)

        try {
            const response = await fetch('http://localhost:3333/capsules', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title,
                    content,
                    unlockAt: unlockAt ? new Date(unlockAt).toISOString() : '',
                }),
                credentials: 'include',
            })

            const data = await response.json()

            if (!response.ok) {
                setError(data.error ?? 'Error creating capsule.')
                return
            }


            setTitle('')
            setContent('')
            setUnlockAt('')

            router.refresh()

        } catch {
            setError("Unable to connect to the server")
        } finally {
            setLoading(false)
        }
    }


    return (
        <form onSubmit={handleSubmit}>
            <h2>New capsule</h2>

            {error && <p>{error}</p>}

            <div>
                <label htmlFor="title">Title</label>
                <input
                    id='title'
                    type='text'
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: Letter for 2027" required
                />
            </div>

            <div>
                <label htmlFor="content">Content</label>
                <textarea
                    id="content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write your message..."
                    required
                />
            </div>

            <div>
                <label htmlFor="unlockAt">Unlock date</label>
                <input
                    id="unlockAt"
                    type="datetime-local"
                    value={unlockAt}
                    onChange={(e) => setUnlockAt(e.target.value)}
                    required
                />
            </div>

            <button type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Create capsule'}
            </button>


        </form>
    )
}
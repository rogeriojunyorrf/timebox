'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
    const router = useRouter()
    const [isRegister, setIsRegister] = useState(false)
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)


    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault()
        setError(null)
        setLoading(true)

        try {
            const url = isRegister ? 'http://localhost:3333/auth/register' : 'http://localhost:3333/auth/login'
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(isRegister ? {
                    name,
                    email,
                    password,
                } : {
                    email,
                    password,
                }
                ),
                credentials: 'include',
            })

            const data = await response.json()

            if (!response.ok) {
                setError(data.error ?? 'Error loging.')
                return
            }

            if (isRegister) {
                setIsRegister(false)
                setPassword('')
                return
            }

            router.push('/')



            setName('')
            setEmail('')
            setPassword('')

            router.refresh()

        } catch {
            setError("Unable to connect to the server")
        } finally {
            setLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <h2>{isRegister ? 'Create account' : 'Sign in'}</h2>

            {error && <p>{error}</p>}

            {isRegister && (
                <div>
                    <label htmlFor="name">Name</label>
                    <input
                        id='name'
                        type='text'
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ex.: Rogério Junyor" required
                    />
                </div>
            )}

            <div>
                <label htmlFor="email">Email</label>
                <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    required
                />
            </div>

            <div>
                <label htmlFor="password">Password</label>
                <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
            </div>

            <button type="button" onClick={() => setIsRegister(!isRegister)}>{isRegister ? 'Sign in' : 'Create account'}</button>
            <button type="submit" disabled={loading}>
                {loading ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
            </button>
        </form>
    )
}



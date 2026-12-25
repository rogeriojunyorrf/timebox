import Fastify from 'fastify'
import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from './lib/prisma'
import cors from '@fastify/cors'
import bcrypt from 'bcryptjs'
import jwt from '@fastify/jwt'
import cookie from '@fastify/cookie'

const app = Fastify()

app.register(cors, {
    origin: 'http://localhost:3000',
    credentials: true,
})

app.register(cookie)

app.register(jwt, {
    secret: process.env.JWT_SECRET ?? 'dev-secret-timebox',
    cookie: {
        cookieName: 'timebox_token',
        signed: false,
    }
})

async function authenticate(request: FastifyRequest, reply: FastifyReply) {
    try {
        await request.jwtVerify()
    } catch {
        return reply.status(401).send({
            error: 'Unauthorized'
        })
    }
}
app.get('/health', async () => {
    return { status: 'ok' }
})

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

app.post('/auth/register', async (request, reply) => {
    const { name, email, password } = (request.body ?? {}) as {
        name?: string
        email?: string
        password?: string
    }

    if (typeof name !== 'string' || name.trim().length < 3 || name.trim().length > 30) {
        return reply.status(400).send({
            error: 'The name must be a text between 3 and 30 characters long.',
        })
    }

    if (typeof email !== 'string' || !emailRegex.test(email.trim().toLocaleLowerCase())) {
        return reply.status(400).send({
            error: 'Please provide a valid email address.',
        })
    }

    if (typeof password !== 'string' || password.trim().length < 6 || password.trim().length > 30) {
        return reply.status(400).send({
            error: 'The password must be a text between 6 and 30 characters.',
        })
    }

    const normalizedEmail = email.trim().toLowerCase()
    const isExistingEmail = await prisma.user.findUnique({
        where: { email: normalizedEmail },
    })

    if (isExistingEmail) {
        return reply.status(409).send({
            error: 'Email already in use.',
        })
    }


    const passowordHash = await bcrypt.hash(password.trim(), 10)
    const user = await prisma.user.create({
        data: {
            name: name.trim(),
            email: normalizedEmail,
            passwordHash: passowordHash,
        },
    })


    return reply.status(201).send({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
    })


})


app.post('/auth/login', async (request, reply) => {
    const { email, password } = (request.body ?? {}) as {
        email?: string,
        password?: string,
    }

    if (typeof email !== 'string' || !emailRegex.test(email.trim().toLowerCase())) {
        return reply.status(400).send({
            error: 'Invalid email address.',
        })
    }

    if (typeof password !== 'string' || password.trim().length === 0) {
        return reply.status(400).send({
            error: 'Invalid password.',
        })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
    })

    if (!user) {
        return reply.status(401).send({
            error: 'Invalid email address or password',
        })
    }

    const isPasswordValid = await bcrypt.compare(password.trim(), user.passwordHash)

    if (!isPasswordValid) {
        return reply.status(401).send({
            error: 'Invalid email address or password',
        })
    }

    const token = app.jwt.sign(
        { sub: user.id, role: user.role },
        { expiresIn: '7d' }
    )

    reply.setCookie('timebox_token', token, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 7,
    })

    return reply.status(200).send({
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        }
    })

})

app.post('/auth/logout', async (_request, reply) => {
    reply.clearCookie('timebox_token', { path: '/' })
    return reply.status(200).send({
        message: 'Logged out.'
    })
})

app.post('/capsules', { preHandler: [authenticate] }, async (request, reply) => {
    const { sub: userId } = request.user as { sub: string; role: string }

    const { title, content, unlockAt } = (request.body ?? {}) as {
        title?: string
        content?: string
        unlockAt?: string
    }

    const parsedUnlockAt = new Date(unlockAt ?? '')

    if (!unlockAt || isNaN(parsedUnlockAt.getTime())) {
        return reply.status(400).send({
            error: 'The unlock date is invalid.',
        })
    }

    if (parsedUnlockAt.getTime() <= Date.now()) {
        return reply.status(400).send({
            error: 'The unlock date must be in the future.',
        })
    }

    if (typeof title !== 'string' || title.trim().length < 3 || title.trim().length > 50) {
        return reply.status(400).send({
            error: 'The title must be a text between 3 and 50 characters long.',
        })
    }

    if (typeof content !== 'string' || content.trim().length < 20 || content.trim().length > 2000) {
        return reply.status(400).send({
            error: 'The content must be a text between 20 and 2000 characters long.',
        })
    }

    const capsule = await prisma.capsule.create({
        data: {
            title: title.trim(),
            content: content.trim(),
            unlockAt: parsedUnlockAt,
            ownerId: userId,
        },
    })

    return reply.status(201).send({
        id: capsule.id,
        title: capsule.title,
        createdAt: capsule.createdAt,
        ownerId: capsule.ownerId,
        unlockAt: capsule.unlockAt,
        isUnlocked: false,
    })
})


app.get('/capsules', { preHandler: [authenticate] }, async (request) => {
    const { sub: userId } = request.user as { sub: string; role: string }
    const capsules = await prisma.capsule.findMany({
        where: { ownerId: userId }
    })
    const now = Date.now()

    return capsules.map((capsule) => {
        const isUnlocked = new Date(capsule.unlockAt).getTime() <= now

        return {
            id: capsule.id,
            title: capsule.title,
            content: isUnlocked ? capsule.content : null,
            ownerId: capsule.ownerId,
            unlockAt: capsule.unlockAt,
            isUnlocked
        }
    })
})

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

app.get('/capsules/:id', { preHandler: [authenticate] }, async (request, reply) => {
    const { sub: userId } = request.user as { sub: string; role: string }
    const { id } = request.params as {
        id?: string
    }

    if (!id || !uuidRegex.test(id)) {
        return reply.status(400).send({
            error: "Invalid capsule id."
        })
    }

    const capsule = await prisma.capsule.findUnique({
        where: { id },
    })

    if (!capsule) {
        return reply.status(404).send({
            error: "Capsule not found."
        })

    }

    if (capsule.ownerId !== userId) {
        return reply.status(403).send({
            error: 'Forbidden. You do not have permission to access this capsule.'
        })
    }

    const remainingMs = Math.max(0, capsule.unlockAt.getTime() - Date.now())

    const isUnlocked = remainingMs <= 0

    if (!isUnlocked) {
        return reply.status(403).send({
            error: "The capsule cannot be unlocked yet.",
            remainingMs
        })
    }
    return reply.status(200).send({
        id: capsule.id,
        title: capsule.title,
        content: capsule.content,
        createdAt: capsule.createdAt,
        unlockAt: capsule.unlockAt,
        isUnlocked: true,
        remainingMs: 0
    })
})



app.listen({ port: 3333 }).then(() => {
    console.log("Server running on http:/localhost:3333")
})
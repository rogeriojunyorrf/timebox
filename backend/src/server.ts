import Fastify from 'fastify'

import { prisma } from './lib/prisma'
import cors from '@fastify/cors'

const app = Fastify()

app.register(cors, {
    origin: 'http://localhost:3000'
})
app.get('/health', async () => {
    return { status: 'ok' }
})

app.listen({ port: 3333 }).then(() => {
    console.log("Server running on http:/localhost:3333")
})


app.post('/capsules', async (request, reply) => {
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
        },
    })

    return reply.status(201).send({
        id: capsule.id,
        title: capsule.title,
        createdAt: capsule.createdAt,
        unlockAt: capsule.unlockAt,
        isUnlocked: false,
    })
})


app.get('/capsules', async () => {
    const capsules = await prisma.capsule.findMany()
    const now = Date.now()

    return capsules.map((capsule) => {
        const isUnlocked = new Date(capsule.unlockAt).getTime() <= now

        return {
            id: capsule.id,
            title: capsule.title,
            content: isUnlocked ? capsule.content : null,
            unlockAt: capsule.unlockAt,
            isUnlocked
        }
    })
})

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

app.get('/capsules/:id', async (request, reply) => {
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




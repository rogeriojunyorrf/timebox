import Fastify from 'fastify'

const app = Fastify()

app.get('/health', async () => {
    return { status: 'ok' }
})

app.listen({ port: 3333 }).then(() => {
    console.log("Server running on http:/localhost:3333")
})
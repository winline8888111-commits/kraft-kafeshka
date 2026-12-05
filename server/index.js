import 'dotenv/config'
import express from 'express'
import { pathToFileURL } from 'node:url'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import cookieParser from 'cookie-parser'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { PrismaClient, Role, BookingStatus, OwnershipState } from '@prisma/client'

const app = express()
const prisma = new PrismaClient()
const port = Number(process.env.PORT || 3001)
const jwtSecret = process.env.JWT_SECRET

if (!process.env.DATABASE_URL) console.warn('DATABASE_URL is not configured')
if (!jwtSecret) console.warn('JWT_SECRET is not configured')

app.set('trust proxy', 1)
app.use(helmet({ crossOriginResourcePolicy: false }))
app.use(cors({
  origin(origin, callback) {
    const allowed = [
      process.env.CLIENT_URL,
      'http://localhost:5173',
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    ].filter(Boolean)
    if (!origin || allowed.includes(origin)) return callback(null, true)
    callback(new Error('Origin is not allowed'))
  },
  credentials: true,
}))
app.use(compression())
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())
app.use(morgan('tiny'))
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }))

const authCookie = 'kraft_session'
const signToken = (user) => jwt.sign({ sub: user.id, role: user.role }, jwtSecret || 'development-only-secret', { expiresIn: '7d' })

async function auth(req, res, next) {
  try {
    const token = req.cookies[authCookie] || req.headers.authorization?.replace('Bearer ', '')
    if (!token) return res.status(401).json({ error: 'Требуется авторизация' })
    const payload = jwt.verify(token, jwtSecret || 'development-only-secret')
    const user = await prisma.user.findUnique({ where: { id: payload.sub } })
    if (!user) return res.status(401).json({ error: 'Пользователь не найден' })
    req.user = user
    next()
  } catch {
    res.status(401).json({ error: 'Недействительная сессия' })
  }
}

const allow = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Недостаточно прав' })
  next()
}

async function optionalAuth(req, _res, next) {
  const token = req.cookies[authCookie]
  if (!token) return next()
  try {
    const payload = jwt.verify(token, jwtSecret || 'development-only-secret')
    req.user = await prisma.user.findUnique({ where: { id: payload.sub } })
  } catch {
    req.user = null
  }
  next()
}

async function audit(userId, action, details) {
  await prisma.auditLog.create({ data: { userId, action, details } })
}

async function sendWhatsApp(to, text) {
  const token = process.env.WHATSAPP_TOKEN
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID
  if (!token || !phoneId) return null

  const response = await fetch(`https://graph.facebook.com/v22.0/${phoneId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: String(to).replace(/[^0-9]/g, ''), type: 'text', text: { body: text } }),
  })
  if (!response.ok) throw new Error(`WhatsApp API: ${await response.text()}`)
  return await response.json()
}

function waFallback(text) {
  const phone = (process.env.WHATSAPP_ADMIN_PHONE || '996500983441').replace(/[^0-9]/g, '')
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))

const registerSchema = z.object({ name: z.string().min(2).max(100), email: z.email(), password: z.string().min(8).max(72), phone: z.string().max(30).optional() })
app.post('/api/auth/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body)
    const exists = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } })
    if (exists) return res.status(409).json({ error: 'Email уже зарегистрирован' })
    const user = await prisma.user.create({ data: { ...data, email: data.email.toLowerLowerCase(), password: await bcrypt.hash(data.password, 12), role: Role.STAFF } })
    const token = signToken(user)
    res.cookie(authCookie, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000 })
    res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, image: user.image } })
  } catch (error) { next(error) }
})

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const data = z.object({ email: z.email(), password: z.string() }).parse(req.body)
    const user = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } })
    if (!user?.password || !(await bcrypt.compare(data.password, user.password))) return res.status(401).json({ error: 'Неверный email или пароль' })
    const token = signToken(user)
    res.cookie(authCookie, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000 })
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, image: user.image } })
  } catch (error) { next(error) }
})

app.post('/api/auth/logout', (_req, res) => { res.clearCookie(authCookie); res.json({ ok: true }) })
app.get('/api/auth/me', auth, (req, res) => res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role, image: req.user.image, phone: req.user.phone } }))

app.get('/api/menu', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({ orderBy: { sortOrder: 'asc' }, include: { dishes: { where: { available: true }, orderBy: { name: 'asc' } } } })
    res.json(categories)
  } catch (error) { next(error) }
})

app.post('/api/menu/categories', auth, allow(Role.OWNER, Role.ADMIN, Role.MANAGER), async (req, res, next) => {
  try {
    const data = z.object({ name: z.string().min(2).max(100), sortOrder: z.number().int().min(0).optional() }).parse(req.body)
    const category = await prisma.category.create({ data })
    await audit(req.user.id, 'CATEGORY_CREATE', category.name)
    res.status(201).json(category)
  } catch (error) { next(error) }
})

app.post('/api/menu', auth, allow(Role.OWNER, Role.ADMIN, Role.MANAGER), async (req, res, next) => {
  try {
    const data = z.object({ name: z.string().min(2).max(150), description: z.string().max(1000).default(''), price: z.number().positive(), categoryId: z.string(), imageUrl: z.string().url().optional().or(z.literal('')), available: z.boolean().optional() }).parse(req.body)
    const dish = await prisma.dish.create({ data: { ...data, price: data.price } })
    await audit(req.user.id, 'DISH_CREATE', dish.name)
    res.status(201).json(dish)
  } catch (error) { next(error) }
})

app.put('/api/menu/:id', auth, allow(Role.OWNER, Role.ADMIN, Role.MANAGER), async (req, res, next) => {
  try {
    const data = z.object({ name: z.string().min(2).max(150).optional(), description: z.string().max(1000).optional(), price: z.number().positive().optional(), categoryId: z.string().optional(), imageUrl: z.string().url().optional().or(z.literal('').transform(() => null)).optional(), available: z.boolean().optional() }).parse(req.body)
    const dish = await prisma.dish.update({ where: { id: req.params.id }, data })
    await audit(req.user.id, 'DISH_UPDATE', dish.name)
    res.json(dish)
  } catch (error) { next(error) }
})

app.delete('/api/menu/:id', auth, allow(Role.OWNER, Role.ADMIN, Role.MANAGER), async (req, res, next) => {
  try {
    await prisma.dish.delete({ where: { id: req.params.id } })
    await audit(req.user.id, 'DISH_DELETE', req.params.id)
    res.json({ ok: true })
  } catch (error) { next(error) }
})

const bookingSchema = z.object({ name: z.string().min(2).max(100), phone: z.string().min(7).max(30), guests: z.number().int().min(1).max(50), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: z.string().regex(/^\d{2}:\d{2}$/), comment: z.string().max(1000).optional() })
app.post('/api/bookings', optionalAuth, async (req, res, next) => {
  try {
    const data = bookingSchema.parse(req.body)
    const date = new Date(`${data.date}T${data.time}:00`)
    if (Number.isNaN(date.getTime()) || date < new Date()) return res.status(400).json({ error: 'Выберите будущую дату и время' })

    const occupied = await prisma.booking.findMany({ where: { date: { gte: new Date(date.getTime() - 2 * 60 * 60 * 1000), lte: new Date(date.getTime() + 2 * 60 * 60 * 1000) }, status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] } }, select: { guests: true } })
    if (occupied.reduce((sum, item) => sum + item.guests, 0) + data.guests > 50) return res.status(409).json({ error: 'На выбранное время недостаточно свободных мест' })

    const booking = await prisma.booking.create({ data: { ...data, date, status: BookingStatus.PENDING, userId: req.user?.id || null } })
    const text = `Новая заявка на бронирование KRAFT.\nИмя: ${data.name}\nТелефон: ${data.phone}\nДата: ${data.date}\nВремя: ${data.time}\nГостей: ${data.guests}\nКомментарий: ${data.comment || 'Нет'}`
    try { await sendWhatsApp(process.env.WHATSAPP_ADMIN_PHONE, text) } catch (error) { console.error(error.message) }

    res.status(201).json({ booking, whatsappFallback: waFallback(text) })
  } catch (error) { next(error) }
})

app.get('/api/bookings', auth, allow(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.STAFF), async (req, res, next) => {
  try {
    const { status, date, search } = req.query
    const where = {}
    if (status) where.status = status
    if (date) where.date = { gte: new Date(`${date}T00:00:00`), lt: new Date(`${date}T23:59:59`) }
    if (search) where.OR = [{ name: { contains: search, mode: 'insensitive' } }, { phone: { contains: search } }]
    res.json(await prisma.booking.findMany({ where, orderBy: { date: 'asc' }, include: { table: true } }))
  } catch (error) { next(error) }
})

app.patch('/api/bookings/:id', auth, allow(Role.OWNER, Role.ADMIN, Role.MANAGER), async (req, res, next) => {
  try {
    const data = z.object({ status: z.enum(['PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED']), tableId: z.string().optional() }).parse(req.body)
    const booking = await prisma.booking.update({ where: { id: req.params.id }, data })
    await audit(req.user.id, 'BOOKING_STATUS', `${booking.id}: ${data.status}`)

    if (data.status === 'CONFIRMED' || data.status === 'REJECTED' || data.status === 'CANCELLED') {
      const text = data.status === 'CONFIRMED' ? `Ваше бронирование в KRAFT подтверждено. Дата: ${booking.date.toISOString().slice(0, 10)}, время: ${booking.time}.` : data.status === 'REJECTED' ? 'К сожалению, бронирование в KRAFT отклонено. Пожалуйста, выберите другое время.' : 'Бронирование в KRAFT отменено.'
      try { await sendWhatsApp(booking.phone, text) } catch (error) { console.error(error.message) }
    }
    res.json(booking)
  } catch (error) { next(error) }
})

app.get('/api/reviews', async (_req, res, next) => {
  try { res.json(await prisma.review.findMany({ where: { approved: true }, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true, image: true } } } })) } catch (error) { next(error) }
})

app.post('/api/reviews', auth, async (req, res, next) => {
  try {
    const data = z.object({ rating: z.number().int().min(1).max(5), text: z.string().min(3).max(2000) }).parse(req.body)
    const review = await prisma.review.create({ data: { ...data, userId: req.user.id } })
    await audit(req.user.id, 'REVIEW_CREATE', review.id)
    res.status(201).json(review)
  } catch (error) { next(error) }
})

app.get('/api/admin/stats', auth, allow(Role.OWNER, Role.ADMIN, Role.MANAGER), async (_req, res, next) => {
  try {
    const now = new Date()
    const day = new Date(now); day.setHours(0, 0, 0, 0)
    const week = new Date(now); week.setDate(week.getDate() - 7)
    const month = new Date(now); month.setDate(month.getDate() - 30)
    const [total, pending, confirmed, rejected, today, weekCount, monthCount] = await Promise.all([
      prisma.booking.count(), prisma.booking.count({ where: { status: 'PENDING' } }), prisma.booking.count({ where: { status: 'CONFIRMED' } }), prisma.booking.count({ where: { status: 'REJECTED' } }), prisma.booking.count({ where: { createdAt: { gte: day } } }), prisma.booking.count({ where: { createdAt: { gte: week } } }), prisma.booking.count({ where: { createdAt: { gte: month } } }),
    ])
    res.json({ total, pending, confirmed, rejected, today, week: weekCount, month: monthCount })
  } catch (error) { next(error) }
})

app.get('/api/admin/users', auth, allow(Role.OWNER), async (_req, res, next) => {
  try { res.json(await prisma.user.findMany({ select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true }, orderBy: { createdAt: 'desc' } })) } catch (error) { next(error) }
})

app.patch('/api/admin/users/:id', auth, allow(Role.OWNER), async (req, res, next) => {
  try {
    const data = z.object({ role: z.enum(['OWNER', 'ADMIN', 'MANAGER', 'STAFF']) }).parse(req.body)
    const user = await prisma.user.update({ where: { id: req.params.id }, data: { role: data.role } })
    await audit(req.user.id, 'USER_ROLE_UPDATE', `${user.email}: ${data.role}`)
    res.json({ id: user.id, role: user.role })
  } catch (error) { next(error) }
})

app.post('/api/ownership/transfers', auth, allow(Role.OWNER), async (req, res, next) => {
  try {
    const data = z.object({ email: z.email() }).parse(req.body)
    const newOwner = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } })
    if (!newOwner) return res.status(404).json({ error: 'Пользователь должен зарегистрироваться сначала' })
    const transfer = await prisma.ownershipTransfer.create({ data: { oldOwnerId: req.user.id, newOwnerId: newOwner.id, state: OwnershipState.PENDING } })
    await audit(req.user.id, 'OWNERSHIP_TRANSFER_STARTED', newOwner.email)
    res.status(201).json(transfer)
  } catch (error) { next(error) }
})

app.post('/api/ownership/transfers/:id/confirm', auth, async (req, res, next) => {
  try {
    const transfer = await prisma.ownershipTransfer.findUnique({ where: { id: req.params.id } })
    if (!transfer) return res.status(404).json({ error: 'Приглашение не найдено' })
    if (req.user.id === transfer.newOwnerId) {
      await prisma.ownershipTransfer.update({ where: { id: transfer.id }, data: { state: OwnershipState.ACCEPTED_BY_NEW_OWNER } })
    } else if (req.user.id === transfer.oldOwnerId) {
      if (transfer.state !== OwnershipState.ACCEPTED_BY_NEW_OWNER) {
        return res.status(409).json({ error: 'Новый владелец ещё не подтвердил приглашение' })
      }
      await prisma.$transaction([
        prisma.user.update({ where: { id: transfer.newOwnerId }, data: { role: Role.OWNER } }),
        prisma.user.update({ where: { id: transfer.oldOwnerId }, data: { role: Role.ADMIN } }),
        prisma.ownershipTransfer.update({ where: { id: transfer.id }, data: { state: OwnershipState.COMPLETED } }),
      ])
      await audit(req.user.id, 'OWNERSHIP_TRANSFER_COMPLETED', transfer.newOwnerId)
    } else return res.status(403).json({ error: 'Нет доступа к передаче' })
    res.json({ ok: true })
  } catch (error) { next(error) }
})

app.get('/api/auth/providers', (_req, res) => {
  res.json({
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    facebook: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
    twitter: Boolean(process.env.TWITTER_CLIENT_ID && process.env.TWITTER_CLIENT_SECRET),
  })
})

app.use('/api', (_req, res) => res.status(404).json({ error: 'Маршрут не найден' }))

app.use((error, _req, res, _next) => {
  if (error instanceof z.ZodError) return res.status(400).json({ error: 'Проверьте введённые данные', issues: error.issues })
  console.error(error)
  res.status(500).json({ error: 'Внутренняя ошибка сервера' })
})

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href

if (isDirectRun) {
  app.listen(port, () => console.log(`KRAFT API listening on http://localhost:${port}`))
}

export default app

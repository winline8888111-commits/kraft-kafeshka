import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const email = process.env.INITIAL_OWNER_EMAIL
  const password = process.env.INITIAL_OWNER_PASSWORD

  if (!email || !password) throw new Error('Set INITIAL_OWNER_EMAIL and INITIAL_OWNER_PASSWORD')

  const owner = await prisma.user.upsert({
    where: { email },
    update: { role: 'OWNER' },
    create: {
      email,
      name: 'KRAFT Owner',
      role: 'OWNER',
      password: await bcrypt.hash(password, 12),
    },
  })

  const categoryNames = ['Основные блюда', 'Закуски', 'Салаты', 'Горячие блюда', 'Напитки', 'Десерты']
  for (const [index, name] of categoryNames.entries()) {
    await prisma.category.upsert({
      where: { name },
      update: { sortOrder: index },
      create: { name, sortOrder: index },
    })
  }

  await prisma.table.createMany({
    data: [
      { name: 'Столик 1', seats: 2 },
      { name: 'Столик 2', seats: 2 },
      { name: 'Столик 3', seats: 4 },
      { name: 'Столик 4', seats: 4 },
      { name: 'Столик 5', seats: 6 },
      { name: 'Столик 6', seats: 6 },
      { name: 'Столик 7', seats: 10 },
    ],
    skipDuplicates: true,
  })

  console.log(`Owner ready: ${owner.email}`)
}

main().finally(() => prisma.$disconnect())

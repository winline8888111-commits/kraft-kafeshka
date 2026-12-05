# Database

Production uses PostgreSQL and Prisma.

## Local setup
1. Start PostgreSQL: `docker compose up -d`
2. Copy `.env.example` to `.env`
3. Set `DATABASE_URL=postgresql://postgres:kraft_local@localhost:5432/kraft`
4. Run `npm run prisma:generate`
5. Run `npm run prisma:migrate`
6. Run `npm run prisma:seed`

The seed creates the initial owner and category structure. Set secure values for `INITIAL_OWNER_EMAIL` and `INITIAL_OWNER_PASSWORD` before seeding.

## Backup
Use `pg_dump "$DATABASE_URL" --format=custom --file=kraft-backup.dump`. Configure scheduled provider-managed backups in production.

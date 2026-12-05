# KRAFT

Premium restaurant website and booking system for KRAFT cafe in Kant, Kyrgyzstan.

## Stack

- React 19, React Router, Vite, Lucide Icons
- Express 5 REST API
- PostgreSQL with Prisma
- JWT HTTP-only cookie sessions and role authorization
- WhatsApp Cloud API with prepared WhatsApp fallback
- Google Maps links/embed

## Local setup

1. Install Docker Desktop or start a local PostgreSQL server.
2. Copy `.env.example` to `.env` and set all required secrets.
3. Start PostgreSQL:

```powershell
docker compose up -d
```

4. Install dependencies and prepare the database:

```powershell
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

5. Start the frontend and API:

```powershell
npm run dev
```

Frontend: `http://localhost:5173`\nAPI: `http://localhost:3001`

## Initial owner

Set `INITIAL_OWNER_EMAIL` and `INITIAL_OWNER_PASSWORD` before running `npm run prisma:seed`. The seeded account receives the `OWNER` role.

For every role change and ownership transfer, actions are written to the audit log.

## Environment

Never expose server secrets through `VITE_*` variables. OAuth, Cloudinary, WhatsApp, and Google Maps credentials belong in server environment variables.

## Documentation

- API: `docs/API.md`
- Database: `docs/DATABASE.md`
- Deployment: `docs/DEPLOYMENT.md`

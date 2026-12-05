# Deployment

## Vercel frontend and API
1. Import the repository in Vercel.
2. Set framework preset to Vite.
3. Set build command `npm run build` and output directory `dist`.
4. Keep API routes under `/api`; Vercel serves `api/index.js` through the Express application.
5. Set `CLIENT_URL` to the final production domain, for example `https://kraft.example.com`.
6. Set `DATABASE_URL`, `JWT_SECRET`, and the integration secrets as Vercel Environment Variables.

## API
Deploy `server/index.js` to a Node.js host or split it into Vercel serverless functions. It requires PostgreSQL, `JWT_SECRET`, `DATABASE_URL`, and `CLIENT_URL`.

## PostgreSQL
Use a managed PostgreSQL provider. Run migrations and seed once.

## WhatsApp Cloud API
Create a Meta Business application and WhatsApp product. Set `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and `WHATSAPP_ADMIN_PHONE` on the server. If credentials are absent, the API returns a prepared WhatsApp fallback link for manual use.

## Google Maps
A Google Maps Embed API key is not required for basic search/embed links. For restricted production embeds and API geocoding, set `GOOGLE_MAPS_API_KEY` and enable the required Google APIs.

## OAuth
Google, Facebook, and X OAuth credentials go only in server environment variables. The UI currently uses secure email/password authentication; provider adapters should be enabled through server routes before showing provider buttons.

## Uploads
Configure Cloudinary values on the server and proxy uploads through an authenticated API route. Never expose secrets in `VITE_*` variables.

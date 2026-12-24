# Upcycle Hub

A marketplace for things rebuilt from discarded materials. Each listing says
what the piece used to be, and buyers chat with the maker directly.

React and Vite in front, one Express API behind it, Postgres for everything
including photos, Clerk for sign-in. On Vercel or Netlify the same API runs as a
function.

## Run it locally

Needs Node 22.

```bash
npm install
```

```bash
npm run dev
```

Open <http://localhost:5000>. Without a Clerk key the app starts in demo mode:
a local database in `.data`, twelve sample listings, and three sample members to
sign in as. Delete `.data` to start over. Demo mode is not part of the
production build.

## Check it

```bash
npm run check
```

```bash
npm test
```

The API tests use an in-memory Postgres. Set `TEST_DATABASE_URL` to an empty
database to run them against a real server.

## Put it online

1. Create a Clerk application and copy its two API keys.
1. Copy `.env.example` to `.env` and fill it in. The file explains which
   Supabase connection string works from serverless hosts.
1. Create the tables:

   ```bash
   npm run db:migrate
   ```

1. Import the repository in Vercel, add the same variables under
   Environment Variables, and deploy. `vercel.json` has the rest. If you add or
   change `VITE_` variables later, redeploy, because they are read at build time.

Netlify works too, with the same variables. `netlify.toml` configures it.

To host it on a normal server instead, run `npm run build` and `npm start`.

The tables live in a Postgres schema called `upcycle`. The files in
`supabase/migrations` belong to the first version of the app. Nothing reads
those tables now, and the new migrations leave them alone.

## Where things are

| Path | What it holds |
| --- | --- |
| `client/src` | The website |
| `server/app.ts` | Every API route |
| `server/auth.ts` | Clerk token checks |
| `server/demo` | Demo mode and its sample data |
| `shared/schema.ts` | Database tables |
| `shared/api.ts` | Validation rules and types used on both sides |
| `server/vercel.ts` | The API as a Vercel function |
| `netlify/functions/api.ts` | The API as a Netlify function |

After changing `shared/schema.ts`, run `npm run db:generate` and commit the new
file in `migrations`.

## Known limits

- Upcycle Hub takes no payments. Buyer and seller settle that between them.
- Chat updates by asking the server every four seconds, because
  serverless functions cannot hold a live connection open.
- Photos are stored in Postgres, which suits a few thousand listings. Move them
  to object storage after that.
- There is no way to report a listing or block a member yet.

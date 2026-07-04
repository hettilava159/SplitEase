# SplitEase

Split shared expenses with friends and figure out the minimum number of
payments needed to settle up — no more "wait, who owes who?" math.

## Tech stack

- **Next.js 14** (App Router) + **TypeScript**
- **PostgreSQL** via **Prisma ORM** (works with [Neon](https://neon.tech)'s free tier)
- **Auth**: hand-rolled with `bcryptjs` (password hashing) + `jose` (JWT) in an
  httpOnly cookie — no auth library, so every step is easy to explain
- **Tailwind CSS** for styling
- Deploys to **Vercel**

## How it works

- A **Group** has many **Members** (a join table, `GroupMember`)
- An **Expense** belongs to a Group, has one payer, and one or more
  **ExpenseSplit** rows saying how much each person owes from that expense
- **Balances** are computed by summing "what each person paid" minus "what
  they owe" across all expenses, adjusted for any recorded **Settlements**
- A **greedy debt-simplification algorithm** turns those balances into the
  fewest possible payments (e.g. instead of A→B, B→C, A→C, it might just be
  A→C for the net amount)

All of this logic lives in `src/lib/balance.ts` — read that file first if you
want to understand the core of the app.

## Running it locally

### 1. Get a free Postgres database

Go to [neon.tech](https://neon.tech), sign up, create a project, and copy the
connection string it gives you (starts with `postgresql://...`).

### 2. Install dependencies

```bash
cd splitease
npm install
```

### 3. Set environment variables

Copy `.env.example` to `.env` and fill in the two values:

```bash
cp .env.example .env
```

```
DATABASE_URL="postgresql://your-neon-connection-string"
JWT_SECRET="any-long-random-string-here"
```

You can generate a random secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Push the schema to your database

This creates all the tables (User, Group, Expense, etc.) in your Postgres DB.

```bash
npx prisma db push
```

### 5. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign up, create a group,
add a second account (or sign up in an incognito tab) to add as a member, and
start adding expenses.

### Optional: browse your data

```bash
npx prisma studio
```

Opens a GUI at `localhost:5555` where you can see/edit every row in your
database directly — great for debugging or for showing an interviewer your
schema live.

## Deploying to Vercel

1. Push this project to a GitHub repo
2. Import it into [vercel.com](https://vercel.com)
3. Add the same `DATABASE_URL` and `JWT_SECRET` environment variables in the
   Vercel project settings
4. Deploy — Vercel runs `npm run build`, which also runs `prisma generate`
   automatically

## Project structure

```
src/
  app/
    api/              -> all backend routes (auth, groups, expenses, settle)
    login, signup/     -> auth pages
    dashboard/         -> list of your groups
    groups/[id]/       -> single group: members, expenses, balances
  components/          -> client components (forms, group detail UI)
  lib/
    auth.ts            -> password hashing + JWT sessions
    prisma.ts          -> database client
    balance.ts          -> the core algorithm (balances + debt simplification)
prisma/
  schema.prisma        -> database schema
```

## Deliberate scope decisions

To keep this explainable end-to-end rather than a black box:

- Only two split types: **equal** and **exact amount** (no percentage
  splits — they don't add anything interesting to explain)
- No real-time updates — data refreshes on page action, which is simpler to
  reason about than websockets
- No email/notifications — out of scope for the core problem

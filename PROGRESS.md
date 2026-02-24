# CodeDoom — Progress Tracker

> TikTok-style infinite feed of AI-generated code improvements from your GitHub repos.

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| Mobile | React Native + Expo (SDK 52) |
| Navigation | Expo Router |
| Styling | NativeWind (Tailwind for RN) |
| Animation | React Native Reanimated + Gesture Handler |
| State | Zustand + TanStack Query |
| Backend | Node.js + Fastify |
| ORM | Prisma |
| Database | PostgreSQL (local dev) |
| Auth | GitHub OAuth (expo-auth-session + server token exchange) |
| AI | OpenAI API (GPT-4o) |
| GitHub API | Octokit |

---

## Project Structure

```
codedoom/
├── apps/mobile/              # Expo React Native app
│   ├── app/                  # Expo Router screens
│   │   ├── _layout.tsx       # Root layout (providers)
│   │   ├── index.tsx         # Entry redirect
│   │   ├── login.tsx         # GitHub OAuth login
│   │   └── (tabs)/
│   │       ├── _layout.tsx   # Tab navigation
│   │       ├── feed.tsx      # Main doom scroll feed
│   │       ├── repos.tsx     # Repo management
│   │       └── profile.tsx   # User profile, stats, badges
│   ├── components/
│   │   └── SuggestionCard.tsx # Feed card with code diff
│   └── lib/
│       ├── api.ts            # API client
│       └── auth-store.ts     # Zustand auth state
├── server/                   # Fastify API server
│   ├── src/
│   │   ├── index.ts          # Server entry
│   │   ├── lib/
│   │   │   ├── config.ts     # Env config
│   │   │   ├── prisma.ts     # Prisma client
│   │   │   └── auth.ts       # JWT auth middleware
│   │   ├── routes/
│   │   │   ├── auth.ts       # POST /api/auth/github, GET /api/auth/me
│   │   │   ├── repos.ts      # GET/POST /api/repos, PATCH toggle
│   │   │   ├── feed.ts       # GET /api/feed (paginated)
│   │   │   ├── suggestions.ts # Apply, dismiss, get single
│   │   │   └── generate.ts   # POST /api/generate
│   │   └── services/
│   │       └── ai-engine.ts  # OpenAI + GitHub file scanning
│   └── prisma/
│       └── schema.prisma     # Database schema
└── packages/shared/          # Shared types & constants
    └── src/index.ts
```

---

## Completed (P0 Foundation)

### Backend
- [x] Fastify server with CORS, JWT, and structured routing
- [x] Prisma schema: User, Repo, Suggestion, Interaction, Streak, Badge, ChatMessage
- [x] GitHub OAuth token exchange endpoint (`POST /api/auth/github`)
- [x] Current user profile endpoint (`GET /api/auth/me`) with streak + badges
- [x] Repo sync from GitHub (`POST /api/repos/sync`)
- [x] Repo list + toggle scanning (`GET /api/repos`, `PATCH /api/repos/:id/toggle`)
- [x] AI suggestion engine: scans repo file trees, picks random files, OpenAI GPT-4o analysis
- [x] Suggestion generation with rate limiting (`POST /api/generate`)
- [x] Feed API with cursor-based pagination and scoring (`GET /api/feed`)
- [x] Apply action: creates branch + PR on GitHub (`POST /api/suggestions/:id/apply`)
- [x] Dismiss action: removes from feed, records interaction (`POST /api/suggestions/:id/dismiss`)
- [x] Staleness detection: checks if original code still exists before applying
- [x] Feed scoring algorithm: confidence x impact x (1/difficulty), security/bug boost
- [x] Streak tracking: daily streaks, longest streak, counters

### Mobile App
- [x] Expo project with Expo Router, NativeWind, TanStack Query, Zustand
- [x] Root layout with providers (QueryClient, GestureHandler)
- [x] Login screen with GitHub OAuth (expo-auth-session)
- [x] Auto-redirect based on auth state
- [x] Tab navigation (Feed, Repos, Profile)
- [x] Feed screen: infinite scroll, generate button, apply/dismiss actions
- [x] Repos screen: list with toggle switches, sync from GitHub
- [x] Profile screen: avatar, stats, streak card, badge grid, logout
- [x] SuggestionCard component: type badge, title, description, code diff (red/green), metrics, action buttons
- [x] API client with SecureStore token persistence
- [x] Auth store (Zustand) with init, login, logout, refresh

### Shared
- [x] Zod schemas for all API types
- [x] TypeScript types exported for mobile + server
- [x] Constants (suggestion type labels, colors, cooldown values)

---

## Not Started

### P1 — Sticky
- [ ] Swipe gestures (Reanimated + Gesture Handler) — right=apply, left=dismiss
- [ ] Swipe overlay indicators ("APPLY" / "SKIP") during gesture
- [ ] Haptic feedback on swipe actions
- [ ] Sound effects (Web Audio API, toggleable)
- [ ] Chat refinement — bottom sheet UI to tweak suggestions via AI
- [ ] Vibe-based feed scoring (time of day, interaction history)
- [ ] Feed algorithm learning from applies/dismisses
- [ ] Notification system (streak reminders, new suggestions, security alerts)

### P2 — Viral
- [ ] Shareable suggestion cards (OG image generation)
- [ ] Share to X / LinkedIn / copy link
- [ ] Public suggestion preview page
- [ ] "Roast My Repo" feature
- [ ] Gamification badges — award logic after each interaction
- [ ] Badge unlock celebration animations
- [ ] Weekly leaderboard
- [ ] Timed challenge mode (5-min doom sprint)

### P3 — Chaos & Delight
- [ ] Chaos mode — 10 escalating levels of unhinged suggestions
- [ ] AI meme captions on suggestions
- [ ] Community meme gallery
- [ ] "I survived CodeDoom Chaos Level 10" certificate generator

---

## How to Run

### Prerequisites

- **Node.js** >= 18 (check with `node --version`)
- **Bun** (package manager) — install with `curl -fsSL https://bun.sh/install | bash`
- **PostgreSQL** running locally
- **GitHub OAuth App** credentials
- **OpenAI API key**
- **Expo Go** app on your phone (iOS App Store / Google Play), or iOS Simulator / Android Emulator

> **Why Bun?** We use Bun as the package manager because `npm`/`pnpm` can hang
> indefinitely on Node.js v23+ due to an IPv6 DNS resolution issue on some
> networks. Bun uses its own native HTTP client and avoids this entirely.

---

### Step 1: Install Bun (if not installed)

```bash
curl -fsSL https://bun.sh/install | bash
exec /bin/zsh   # or restart your terminal
bun --version   # verify
```

---

### Step 2: Install PostgreSQL

**macOS (Homebrew):**
```bash
brew install postgresql@16
brew services start postgresql@16
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

**Windows:**
Download installer from https://www.postgresql.org/download/windows/

Verify it's running:
```bash
psql --version
```

Create the database:
```bash
createdb codedoom
```

> If `createdb` fails with a role error, run:
> ```bash
> psql postgres -c "CREATE DATABASE codedoom;"
> ```

---

### Step 3: Create a GitHub OAuth App

1. Go to https://github.com/settings/developers
2. Click **"New OAuth App"**
3. Fill in:
   - **Application name:** `CodeDoom`
   - **Homepage URL:** `http://localhost:3001`
   - **Authorization callback URL:** `codedoom://`
4. Click **Register application**
5. Copy the **Client ID**
6. Click **"Generate a new client secret"** and copy the **Client Secret**

> The callback URL `codedoom://` is the Expo deep link scheme used by the mobile app for the OAuth redirect.

---

### Step 4: Get an OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Click **"Create new secret key"**
3. Copy the key (starts with `sk-...`)

---

### Step 5: Install Dependencies

From the project root:
```bash
bun install
```

This installs dependencies for all workspaces (server, mobile, shared).

---

### Step 6: Configure Environment Variables

**Server** — copy the example and fill in your values:
```bash
cp server/.env.example server/.env
```

Edit `server/.env`:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/codedoom"
GITHUB_CLIENT_ID="your-github-client-id"
GITHUB_CLIENT_SECRET="your-github-client-secret"
JWT_SECRET="any-random-string-for-signing-jwts"
OPENAI_API_KEY="sk-..."
PORT=3001
```

**Mobile app** — create the env file:
```bash
cat > apps/mobile/.env << 'EOF'
EXPO_PUBLIC_API_URL=http://localhost:3001
EXPO_PUBLIC_GITHUB_CLIENT_ID=your-github-client-id
EOF
```

> Use the **same GitHub Client ID** in both files.

---

### Step 7: Set Up the Database

Generate the Prisma client and push the schema to Postgres:
```bash
bun run db:generate
bun run db:push
```

> **Network issue with Prisma?** If `db:generate` fails downloading Prisma
> engines (ETIMEDOUT), set the Node DNS order before running:
> ```bash
> NODE_OPTIONS="--dns-result-order=ipv4first" bun run db:generate
> ```

To browse the database visually (optional):
```bash
bun run db:studio
```

---

### Step 8: Start the Server

```bash
bun run dev:server
```

You should see output like:
```
Server running on http://0.0.0.0:3001
```

Verify it's working:
```bash
curl http://localhost:3001/health
# {"status":"ok","timestamp":"..."}
```

---

### Step 9: Start the Mobile App (separate terminal)

```bash
bun run dev:mobile
```

This launches the Expo dev server. Then:
- Press **`i`** — open in iOS Simulator
- Press **`a`** — open in Android Emulator
- Scan the **QR code** with Expo Go on your physical device

> **Physical device note:** If using a physical device on the same Wi-Fi, the
> `EXPO_PUBLIC_API_URL` in `apps/mobile/.env` must use your machine's local IP
> instead of `localhost` (e.g., `http://192.168.1.42:3001`). Find it with
> `ipconfig getifaddr en0` on macOS.

---

### Quick Reference

| Action | Command |
|--------|---------|
| Install all deps | `bun install` |
| Generate Prisma client | `bun run db:generate` |
| Push DB schema | `bun run db:push` |
| Run DB migrations | `bun run db:migrate` |
| Open DB GUI | `bun run db:studio` |
| Start API server | `bun run dev:server` |
| Start mobile app | `bun run dev:mobile` |

---

### Troubleshooting

**`npm install` or `pnpm install` hangs forever:**
Your Node.js (v23+) has an IPv6 DNS issue. Use `bun install` instead — it uses
its own network stack and avoids this problem entirely.

**Prisma `db:generate` fails with network error:**
Run with IPv4 forced: `NODE_OPTIONS="--dns-result-order=ipv4first" bun run db:generate`

**"Connection refused" on database:**
Make sure PostgreSQL is running — `brew services list` (macOS) or `systemctl status postgresql` (Linux).

**"Role does not exist":**
Your Postgres user might differ. Update the `DATABASE_URL` in `server/.env`:
```
DATABASE_URL="postgresql://YOUR_USERNAME@localhost:5432/codedoom"
```

**Mobile app can't reach API:**
On a physical device, replace `localhost` with your machine's IP in `apps/mobile/.env`. On simulators/emulators, `localhost` should work.

**GitHub OAuth redirect not working:**
Make sure the callback URL in your GitHub OAuth app is exactly `codedoom://` and the `scheme` in `apps/mobile/app.json` is `"codedoom"`.

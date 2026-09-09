# Cloudflare Telegram Bot Template

A production-ready starter template for building high-concurrency Telegram bots on **Cloudflare Workers**.

This template utilizes Cloudflare's serverless ecosystem to provide a scalable, performant, and asynchronous bot architecture.

## 🏗️ Architecture

- **Hono**: A lightweight web framework for the webhook receiver.
- **grammY**: A powerful framework for Telegram bot logic.
- **Cloudflare Queues**: Provides asynchronous background processing. Requests are received by the webhook and pushed to a queue for processing. This ensures immediate HTTP 200 responses to Telegram and avoids timeout retries.
- **Cloudflare D1**: A serverless SQL database for persistent storage (e.g., activity logging).
- **Cloudflare KV**: A distributed key-value store for fast caching and idempotency update checks.

## 🚀 Getting Started

### 1. Prerequisites

- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/get-started/) installed and authenticated.
- A Telegram Bot Token from [@BotFather](https://t.me/botfather).

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
BOT_TOKEN=your_telegram_bot_token
BOT_SECRET=a_random_secret_token_for_webhooks
```

### 3. Initialize Cloudflare Resources

Create your KV, D1, and Queue resources using Wrangler:

```bash
# Create KV namespace
npx wrangler kv namespace create BOT_KV

# Create D1 database
npx wrangler d1 create worker-template-db

# Create Queue
npx wrangler queues create worker-template-queue
```

Update the resource IDs and names in `wrangler.jsonc` with the values returned from the commands above.

### 4. Deploy

Apply database migrations and deploy your worker:

```bash
# Apply migrations to local D1
npm run migrate:local

# Apply migrations to remote D1 and deploy
npm run predeploy
npm run deploy
```

### 5. Set Webhook

Configure Telegram to send webhook updates to your Worker:

```bash
curl -X POST "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook?url=https://<YOUR_WORKER_DOMAIN>/webhook&secret_token=<YOUR_BOT_SECRET>"
```

## 🛠️ Development & Testing

- `npm run dev`: Start a local development server using Wrangler.
- `npm run test`: Run the full integration test suite with Vitest and Miniflare.
- `npm run typecheck`: Check TypeScript types across the project (`tsc --noEmit`).
- `npm run cf-typegen`: Generate TypeScript types for your Cloudflare bindings.

## 🤖 Available Bot Commands

- `/start`: Welcome message and user registration.
- `/hello`: Demo D1 activity logging and KV counter storage.
- `/stats`: View global and personal bot usage statistics.
- `/help`: Display help and available commands.

## 📂 Project Structure

- `src/index.ts`: Worker entry point (Hono Webhook receiver + Queue consumer + Cron triggers).
- `src/bot.ts`: grammY bot setup, middleware, and command registrations.
- `src/handlers/`: Modular command handlers (`/start`, `/hello`, `/stats`).
- `src/services/`: D1 database operations (`db.ts`).
- `src/utils/`: Caching helpers (`cache.ts`) and idempotency checks (`idempotency.ts`).
- `migrations/`: D1 SQL migration files.
- `tests/`: Integration test suite powered by `@cloudflare/vitest-pool-workers`.

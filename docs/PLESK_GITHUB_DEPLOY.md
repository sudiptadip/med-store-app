# Complete End-to-End Deployment Guide: Next.js → GitHub Actions → Windows Plesk (IIS + `iisnode`)

This guide covers **everything** needed to automatically deploy a Next.js (16.x, App Router) application to **Windows Plesk (IIS + `iisnode`)** on every `git push origin main` — including **every required file**, **every one-time GitHub and Plesk setting**, **reusing this setup for future apps**, and **every real gotcha and fix**.

---

## 1. Architecture Overview

```text
git push origin main
   │
   ▼
GitHub Actions (windows-latest, ~1.5–2 min)
   ├─ 1. npm ci
   ├─ 2. npm run db:generate         (generates Prisma Client)
   ├─ 3. npx next typegen            (generates LayoutProps / PageProps / RouteContext)
   ├─ 4. npm run typecheck           (tsc --noEmit)
   ├─ 5. npm run build:plesk         (runs plesk-build.js — 7 steps)
   │      ├─ Step 1/7: prisma generate
   │      ├─ Step 2/7: next build with NEXT_OUTPUT_STANDALONE=true
   │      ├─ Step 3/7: Patch .next/standalone/server.js for IIS named pipes
   │      ├─ Step 4/7: Copy .next/static/ & public/ into .next/standalone/
   │      ├─ Step 5/7: Materialize Windows junctions/symlinks into real files
   │      ├─ Step 6/7: Strip any copied .env* files from .next/standalone/
   │      └─ Step 7/7: Write hardened Windows IIS/iisnode web.config
   ├─ 6. Verify artifacts (server.js, package.json, web.config, .next/static, node_modules, 0 junctions)
   ├─ 7. Force-push .next/standalone/ to clean orphan branch `plesk-deploy`
   │      (your `main` branch stays clean — no build artifacts committed to `main`)
   └─ 8. POST to PLESK_WEBHOOK_URL
          │
          ▼
Windows Plesk (Git Extension)
   ├─ Pulls `plesk-deploy` into \demo5.upgradedigitalsolutions.in\
   ├─ Leaves server-only .env.production untouched
   └─ IIS/iisnode serves server.js via web.config
```

### Why this approach (instead of FTPS or building on Plesk)?
- **Fast (~2 min vs 30+ min timeout):** A Next.js standalone bundle has **~4,386 files (`~52 MB`)**. Uploading them file-by-file over FTPS hits timeouts and TLS cert errors. Pushing a compressed Git pack to `plesk-deploy` and letting Plesk run `git pull` finishes in seconds.
- **No build load on Plesk:** Shared Windows Plesk servers often run out of RAM during `next build`. GitHub builds everything; Plesk only pulls ready-to-run output.
- **Clean runtime folder:** No `src/`, `.git/`, or dev dependencies are deployed to the web root.
- **Matches Windows runtime:** Building on `windows-latest` ensures platform-specific native binaries (e.g., `@img/sharp-win32-x64`) match Windows Plesk.

---

## 2. Current Production Values (Reference for `med-store-app`)

| Item | Value |
| --- | --- |
| GitHub Repository | `https://github.com/sudiptadip/med-store-app.git` |
| Source Branch | `main` |
| Deploy Branch (auto-managed) | `plesk-deploy` *(never edit manually)* |
| Live Domain URL | `https://health.upgradedigitalsolutions.in` |
| Plesk Document & App Root | `/demo5.upgradedigitalsolutions.in` *(folder name, NOT a URL)* |
| Plesk Startup File | `server.js` |
| Plesk Node.js Version | `22.23.5` *(GitHub variable `NODE_VERSION = 22`)* |
| Server-side Runtime Env File | `/demo5.upgradedigitalsolutions.in/.env.production` |

---

## 3. All Required Files in the Repository

| File | Purpose |
| --- | --- |
| [next.config.ts](../next.config.ts) | Enables `output: "standalone"` only when `NEXT_OUTPUT_STANDALONE=true` (so default/Vercel builds stay unchanged). |
| [package.json](../package.json) | Defines `build:plesk`, `build:plesk:zip`, `db:generate`, and `typecheck` scripts. |
| [plesk-build.js](../plesk-build.js) | 7-step CommonJS build script: Prisma generate, standalone build, IIS named-pipe patch, static asset copy, junction materialization, `.env*` stripping, and `web.config` generation (plus optional `--zip`). |
| [.github/workflows/deploy-plesk.yml](../.github/workflows/deploy-plesk.yml) | GitHub Actions CI/CD pipeline: builds on `windows-latest`, verifies output, publishes orphan `plesk-deploy` branch, and calls `PLESK_WEBHOOK_URL`. |
| [.gitignore](../.gitignore) | Ignores `plesk-deploy.zip` and `.env*` files so secrets and archives are never committed. |
| [src/app/blog/rss.xml/route.ts](../src/app/blog/rss.xml/route.ts) & [src/app/sitemap.ts](../src/app/sitemap.ts) | Call `await connection()` from `next/server` so Next.js 16 renders them dynamically at request time instead of failing during CI builds without a DB URL. |

### Resulting Folder Structure on Plesk

After deployment, your Plesk Application Root (`/demo5.upgradedigitalsolutions.in/`) must look like this:

```text
demo5.upgradedigitalsolutions.in/
├── .next/              (compiled server + .next/static/ + materialized .next/node_modules/)
├── node_modules/       (minimal standalone runtime dependencies)
├── public/             (static images and public assets)
├── .env.production     (created once on Plesk — NOT in Git, never overwritten)
├── package.json
├── server.js           (patched for IIS/iisnode named pipes)
└── web.config          (auto-generated by plesk-build.js)
```

---

## 4. Details of Each Required File

### 4.1 `next.config.ts`

```ts
const nextConfig: NextConfig = {
  ...(process.env.NEXT_OUTPUT_STANDALONE === "true" ? { output: "standalone" as const } : {}),
  serverExternalPackages: ["mssql", "tedious", "exceljs"],
  // ...other Next.js options
};
```

### 4.2 `package.json` scripts

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "build:plesk": "node plesk-build.js",
  "build:plesk:zip": "node plesk-build.js --zip",
  "start": "next start",
  "db:generate": "prisma generate",
  "db:migrate": "prisma migrate deploy",
  "db:seed": "tsx prisma/seed.ts",
  "typecheck": "tsc --noEmit"
}
```

### 4.3 `.gitignore` additions

```gitignore
# plesk deployment artifacts
plesk-deploy.zip
```

### 4.4 `plesk-build.js` — Why each of its 7 steps exists

1. **`npm run db:generate`** — Ensures `src/generated/prisma` matches `prisma/schema.prisma`.
2. **`npm run build` (`NEXT_OUTPUT_STANDALONE=true`)** — Emits `.next/standalone/` with `server.js` and traced `node_modules/`.
3. **Patch `server.js` for IIS named pipes** — Replaces:
   ```js
   const currentPort = parseInt(process.env.PORT, 10) || 3000
   ```
   with:
   ```js
   const currentPort = process.env.PORT || 3000
   ```
   On Windows IIS + `iisnode`, `process.env.PORT` is a named pipe (`\\.\pipe\...`). `parseInt()` turns it into `NaN`, breaking startup.
4. **Copy static assets** — Copies `.next/static/` → `.next/standalone/.next/static/` and `public/` → `.next/standalone/public/` (Next.js standalone omits these by default).
5. **Materialize Windows NTFS junctions/symlinks** — On Windows, Next.js 16 Turbopack emits absolute NTFS junction points inside `.next/standalone/.next/node_modules/` for `serverExternalPackages` (`mssql`, `exceljs`, `@prisma/client`). Those absolute targets break when moved from GitHub Actions (`D:\a\...`) to Plesk (`D:\inetpub\...`). Step 5 removes only the junction link (never the target) and replaces it with a real directory copy.
6. **Strip copied `.env*` files** — Prevents any build-machine `.env` files from ever entering `plesk-deploy`.
7. **Write hardened `web.config`** — Generated automatically with:
   - `<iisnode loggingEnabled="false" devErrorsEnabled="false" nodeProcessCommandLine="node.exe" />`
   - `<handlers><add name="iisnode" path="server.js" verb="*" modules="iisnode" /></handlers>`
   - `BlockSensitiveFiles` rewrite rule returning `404` for `/.env*` and `/.git*`
   - `NextJsRoutes` rewrite rule serving existing files directly and routing everything else to `server.js`
   - `<httpErrors existingResponse="PassThrough" />` so Next.js HTML error pages and JSON API errors pass through untouched (no hardcoded `error_docs` paths from another domain)

> **Why CommonJS (`require`) in `plesk-build.js`?** Works across Node.js 18, 20, 22, and 24 without needing `"type": "module"` in `package.json`.

### 4.5 Dynamic Route Handlers (`await connection()`)

With `cacheComponents: true` in Next.js 16, parameterless routes that query a database (like `/blog/rss.xml` and `/sitemap.xml`) are attempted during `next build`. Add `await connection()` at the top so CI builds succeed without database credentials and production always serves live data:

```ts
import { connection } from "next/server";

export async function GET() {
  await connection();
  // ...query database safely at request time
}
```

### 4.6 `.github/workflows/deploy-plesk.yml` — Key settings

- `permissions: contents: write` — Lets `GITHUB_TOKEN` force-push the `plesk-deploy` branch.
- `runs-on: windows-latest` — Matches Windows Plesk runtime & native binaries.
- `robocopy` check — Treats exit codes `0–7` as success and `>= 8` as failure.
- `git config core.autocrlf false` + `.gitattributes` (`* -text`) + `core.longpaths true` — Prevents binary corruption and Windows 260-char path errors in `node_modules/`.
- Calls `PLESK_WEBHOOK_URL` directly with `Invoke-WebRequest -Method Post -SkipCertificateCheck` because:
  1. GitHub does **not** automatically trigger repo webhooks for commits pushed by `GITHUB_TOKEN`.
  2. Plesk panels accessed via IP often present a wildcard cert (`*.theserverindia.com`), which needs `-SkipCertificateCheck`.

---

## 5. One-Time Setup Checklist (Start to End)

### Part A — Database Setup (if setting up a fresh database)

Run all SQL scripts in `database/` in exact order against your production SQL Server (see [DEPLOYMENT.md](./DEPLOYMENT.md)). Do **not** run demo seed data with weak passwords in production.

### Part B — GitHub Repository Setup

Go to your repo → **Settings**:

1. **Workflow permissions:**
   - **Settings → Actions → General → Workflow permissions**
   - Select **Read and write permissions** → **Save**.

2. **Variables** (**Settings → Secrets and variables → Actions → Variables**):

   | Name | Example Value | Required | Notes |
   | --- | --- | --- | --- |
   | `NEXT_PUBLIC_APP_URL` | `https://health.upgradedigitalsolutions.in` | Yes | Inlined at build time for SEO, sitemap, robots, and CSRF checks. |
   | `NODE_VERSION` | `22` | Recommended | Match the Node.js major version selected in Plesk. |

3. **Secrets** (**Settings → Secrets and variables → Actions → Secrets**):

   | Name | Value | Required | Notes |
   | --- | --- | --- | --- |
   | `PLESK_WEBHOOK_URL` | Copied from Plesk → Git → Repository Settings | Yes (for auto-pull) | Add in Part E below. Safe to omit on the very first run. |

### Part C — Push Code to Create the `plesk-deploy` Branch

```powershell
git push origin main
```

Wait **~2 minutes** in **GitHub → Actions** until **`Build & Deploy to Windows Plesk (Git Branch)`** shows a green checkmark. This creates/updates the **`plesk-deploy`** branch on GitHub.

### Part D — Windows Plesk Node.js & Environment Setup

1. Open **Plesk → Websites & Domains → `health.upgradedigitalsolutions.in` → Node.js**.
2. Set:
   - **Node.js Version:** `22.23.5` *(match GitHub `NODE_VERSION`)*
   - **Application Mode:** `production`
   - **Document Root:** `/demo5.upgradedigitalsolutions.in`
   - **Application Root:** `/demo5.upgradedigitalsolutions.in`
   - **Application Startup File:** `server.js`
3. Do **not** click **NPM Install** in Plesk.
4. **Create `.env.production`** (Windows Plesk has **no** "Custom environment variables" button in the Node.js UI — that is Linux-only):
   - Click **`open`** next to **Application Root** (or open **File Manager → `/demo5.upgradedigitalsolutions.in`**).
   - Click **`+` → Create File**, name it **`.env.production`**, and paste:
     ```env
     NODE_ENV=production
     PLATFORM_DATABASE_URL="sqlserver://HOST:1433;database=MedStorePlatformDb;user=medstore_app;password=YOUR_PASSWORD;encrypt=true;trustServerCertificate=false"
     DATABASE_URL="sqlserver://HOST:1433;database=MedStoreDb;user=medstore_app;password=YOUR_PASSWORD;encrypt=true;trustServerCertificate=false"
     BETTER_AUTH_SECRET="YOUR_64_CHAR_RANDOM_HEX_SECRET"
     BETTER_AUTH_URL="https://health.upgradedigitalsolutions.in"
     NEXT_PUBLIC_APP_URL="https://health.upgradedigitalsolutions.in"
     EXCEL_MAX_FILE_SIZE_MB="10"
     ```
   - Generate `BETTER_AUTH_SECRET` locally with:
     ```powershell
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
   - Save the file. Next.js standalone `server.js` automatically loads `.env.production` at startup, and Plesk Git leaves it untouched on future deploys because it is not in `plesk-deploy`.
   - *(Note: If the target folder had leftover files from an earlier manual/FTPS deploy, delete everything there **except `.env.production`** before connecting Plesk Git.)*

### Part E — Connect Plesk's Built-in `Git` Extension (One Time)

1. Go to **Plesk → Websites & Domains → `health.upgradedigitalsolutions.in` → Git**.
2. Click **Add Repository** → choose **Remote Git hosting**.
3. Fill in:
   - **Repository URL:** `https://github.com/sudiptadip/med-store-app.git`
   - **Repository name:** `med-store-app.git`
   - **Deployment mode:** Select **`Manual`** *first* *(prevents Plesk from accidentally deploying `main`'s raw source code before you switch the branch!)*
   - **Deployment directory:** `\demo5.upgradedigitalsolutions.in`
4. Click **`Create`**.
   - *(If the repo is private, add the **Deploy key** shown on the card to GitHub → Repo → Settings → Deploy keys.)*
5. On the new repository card:
   - Change **Branch** dropdown from **`main`** → **`plesk-deploy`**.
   - Click **`Pull now`** (if latest build isn't listed yet).
   - Click **`Deploy now`** to copy `server.js`, `web.config`, `public/`, `.next/`, and `node_modules/` into `\demo5.upgradedigitalsolutions.in`.
6. Click the **middle sliders icon** (`|o|`) at the **bottom-right of the repository card** (between Trash and Refresh — this is **Repository Settings**):
   - Switch **Deployment mode** back to **`Automatic`**.
   - Copy the **Webhook URL**.
   - Save changes.
7. Paste that Webhook URL into **GitHub → Settings → Secrets and variables → Actions → Secrets** as **`PLESK_WEBHOOK_URL`**.

### Part F — Start & Verify

1. Go to **Plesk → `Node.js`** → click **`Restart App`**.
2. Verify all checks:
   - `https://health.upgradedigitalsolutions.in` loads with full CSS, JS, and images (`/_next/static/*` returns HTTP `200`).
   - `https://health.upgradedigitalsolutions.in/.env.production` returns **`404`** *(security check — must never expose contents!)*.
   - `https://health.upgradedigitalsolutions.in/robots.txt`, `/sitemap.xml`, and `/blog/rss.xml` load with the production domain URL (not `localhost:3000`).
   - Login, API endpoints, and database queries work.
   - Verify **File Manager → `/demo5.upgradedigitalsolutions.in`** contains `.next/`, `node_modules/`, `public/`, `.env.production`, `package.json`, `server.js`, and `web.config`.

---

## 6. Day-to-Day Deployment (After Setup)

You never need to touch Plesk again for normal code updates:

```powershell
git add .
git commit -m "feat: your change"
git push origin main
```

GitHub Actions automatically builds (`~2 min`), updates `plesk-deploy`, and triggers Plesk's webhook to deploy the updated bundle.

- To trigger a deploy manually without a code push: **GitHub → Actions → `Build & Deploy to Windows Plesk (Git Branch)` → `Run workflow`**.
- **If you change a `NEXT_PUBLIC_*` variable:** Update it in GitHub → **Variables** AND in Plesk `.env.production`, then re-run the workflow (because `NEXT_PUBLIC_*` values are baked in at build time).
- **If you change only a server secret (e.g., DB password):** Update `/demo5.upgradedigitalsolutions.in/.env.production` in Plesk and click **Restart App** (no rebuild needed).

---

## 7. Manual Zip Fallback (Emergency Only)

If GitHub Actions or Plesk Git is temporarily unavailable, you can still build a manual zip:

```powershell
$env:NEXT_PUBLIC_APP_URL = "https://health.upgradedigitalsolutions.in"
npm run build:plesk:zip
```

This creates `plesk-deploy.zip` (git-ignored) containing `server.js`, `web.config`, `package.json`, `.next/`, `public/`, and `node_modules/` at the archive root. Extract into your Application Root (keep `.env.production`) and click **Restart App**.

---

## 8. Reusing This Setup for Any Future Next.js App

1. Copy `plesk-build.js` and `.github/workflows/deploy-plesk.yml` into the new repo.
2. Add conditional `output: "standalone"` to `next.config.ts` and the `build:plesk` scripts to `package.json`.
3. Add `plesk-deploy.zip` to `.gitignore`.
4. Ensure any parameterless routes that query a DB (e.g., `sitemap.ts`, `rss.xml/route.ts`) call `await connection()` from `next/server`.
5. Update `serverExternalPackages` / `db:generate` step if the new app doesn't use Prisma.
6. Set GitHub **Workflow permissions** (`Read and write`), Variables (`NEXT_PUBLIC_APP_URL`, `NODE_VERSION`), and follow Parts C–F above with the new domain and Plesk folder name.

*(If you previously tried FTPS, you can safely delete old unused `PLESK_FTP_*` and `PLESK_REMOTE_DIR` secrets from GitHub.)*

---

## 9. Troubleshooting (Every Real Issue We Encountered)

| Symptom / Error | Cause | Fix |
| --- | --- | --- |
| `error TS2304: Cannot find name 'LayoutProps'` in CI | `.next/types/` doesn't exist in a fresh CI checkout before `tsc --noEmit` | Run `npx next typegen` before `npm run typecheck` (already in workflow). |
| `Error occurred prerendering page "/blog/rss.xml"` (`PLATFORM_DATABASE_URL is not configured`) | Parameterless route queried SQL Server during CI build without DB credentials | Add `await connection()` from `next/server` at the top of the handler (already fixed in `rss.xml/route.ts` and `sitemap.ts`). |
| `failed to create junction point ... Access is denied (os error 5)` locally | Sandbox restricts NTFS junction creation for `serverExternalPackages` | Runs cleanly on normal Windows shells and GitHub `windows-latest`; `plesk-build.js` Step 5 materializes all junctions into real copies. |
| `ERR_TLS_CERT_ALTNAME_INVALID` on FTPS | Connecting by raw IP address against wildcard cert (`*.theserverindia.com`) | Fixed permanently by replacing FTPS with the `plesk-deploy` Git branch + webhook. |
| FTPS step timed out after `30m 0s` | Standalone output has ~4,386 files; FTPS transfers each file in its own TLS session | Fixed permanently by using `plesk-deploy` Git branch (~2 min total). |
| No **"Custom environment variables"** button in Plesk → Node.js | Windows Plesk UI omits that button (Linux-only feature) | Create `.env.production` directly inside the Application Root in Plesk File Manager. |
| `DNS_PROBE_FINISHED_NXDOMAIN` on `demo5.upgradedigitalsolutions.in` | `demo5.upgradedigitalsolutions.in` is only the **folder name** on disk, not the domain | Open the actual domain URL: `https://health.upgradedigitalsolutions.in`. |
| IIS `404 - File or directory not found` or missing `server.js` / `web.config` | Plesk hasn't deployed `plesk-deploy` yet (or folder has incomplete leftovers) | Delete leftover `.next`/`node_modules` (keep `.env.production`), click **Deploy now** on the `plesk-deploy` Git card, then **Restart App**. |
| Can't see branch field when creating repo in Plesk → Git | Branch dropdown appears **after** clicking **Create** | Create with **Deployment mode = `Manual`** first, switch branch to `plesk-deploy`, deploy, then switch back to **`Automatic`**. |
| Can't find **Repository Settings** / Webhook URL | Icon is small at bottom-right of the Git repo card | Click the **middle sliders icon** (`|o|`) between Trash and Refresh at the bottom-right of the card. |
| `Permission denied` pushing `plesk-deploy` in GitHub Actions | `GITHUB_TOKEN` lacks write permission | GitHub → **Settings → Actions → General → Workflow permissions** → **Read and write permissions**. |
| `500` / startup crash after deploy | Missing/wrong runtime env var in `.env.production`, SQL Server unreachable, or `server.js` error | Temporarily change `loggingEnabled="true"` in `web.config`, click **Restart App**, hit the site, and inspect **Plesk → Logs** / `iisnode/` log files (set back to `false` once fixed). |
| `/.env.production` downloads publicly | Missing `BlockSensitiveFiles` rule in `web.config` | Ensure the `web.config` generated by `plesk-build.js` is present in the Application Root. |
| Security notice on Node 20 actions in GitHub logs | GitHub warns `actions/checkout@v4` / `setup-node@v4` target Node 20 | Harmless warning (GitHub auto-runs them on Node 24). |

---

## 10. Security Checklist

- [ ] `.env.production` exists **only** on Plesk (never committed to `main` or `plesk-deploy`).
- [ ] `https://health.upgradedigitalsolutions.in/.env.production` returns **`404`**.
- [ ] `web.config` has `devErrorsEnabled="false"` and `loggingEnabled="false"` in normal production.
- [ ] `NODE_ENV=production` is set (and SQL Server uses `trustServerCertificate=false` with valid TLS when available).
- [ ] `BETTER_AUTH_SECRET` is a strong, unique 64-character random hex secret (different from local dev).
- [ ] Old unused FTPS secrets removed from GitHub (optional cleanup).

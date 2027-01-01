# Automatic GitHub → Windows Plesk Deployment Guide (`med-store-app`)

Every push to `main` automatically builds a self-contained **Next.js standalone bundle** (patched for Windows IIS + `iisnode` named pipes) on GitHub Actions, force-pushes **only** the built bundle to a dedicated **`plesk-deploy`** branch, and triggers **Plesk's built-in Git extension** webhook so Plesk pulls it into `/demo5.upgradedigitalsolutions.in` in seconds.

> **Why `plesk-deploy` branch instead of FTPS?**
> The Next.js standalone bundle has **~4,386 files (`~52 MB`)**. Uploading them one-by-one over FTPS takes 30+ minutes and times out on GitHub Actions. Pushing a compressed Git pack to `plesk-deploy` and letting Plesk run `git pull` finishes in **~1–2 minutes total**, with **zero** FTPS timeouts, **zero** TLS hostname errors, and **zero** build RAM/CPU load on your Plesk server.

---

## How It Works

```text
git push origin main
   │
   ▼
GitHub Actions (windows-latest, ~90 sec)
   ├─ 1. npm ci
   ├─ 2. npm run db:generate + npx next typegen + npm run typecheck
   ├─ 3. npm run build:plesk  (plesk-build.js)
   │      ├─ Builds Next.js standalone output (.next/standalone/)
   │      ├─ Patches server.js for IIS/iisnode named pipes
   │      ├─ Copies .next/static/ and public/ into .next/standalone/
   │      ├─ Materializes Windows junctions into real portable files
   │      └─ Strips any local .env* files
   ├─ 4. Force-pushes .next/standalone/ to orphan branch `plesk-deploy`
   │      (keeps `main` clean — no build artifacts committed to main)
   └─ 5. POSTs to `PLESK_WEBHOOK_URL`
          └─ Plesk pulls `plesk-deploy` straight into /demo5.upgradedigitalsolutions.in
```

---

## One-Time Setup

### Step 1: Configure Node.js on Windows Plesk

1. Open **Plesk** → **Websites & Domains** → **`health.upgradedigitalsolutions.in`** → **Node.js**.
2. Confirm these settings:
   - **Node.js Version:** `22.23.5` *(matches `NODE_VERSION = 22` in GitHub)*
   - **Application Mode:** `production`
   - **Document Root:** `/demo5.upgradedigitalsolutions.in`
   - **Application Root:** `/demo5.upgradedigitalsolutions.in`
   - **Application Startup File:** `server.js`
3. Do **not** click **NPM Install** in Plesk — standalone mode already includes traced `node_modules/`.

### Step 2: Create `.env.production` on Windows Plesk

Windows Plesk's Node.js UI does **not** have a "Custom environment variables" button (that is Linux-only). Instead:

1. In Plesk → **Node.js**, click **`open`** next to **Application Root** (`/demo5.upgradedigitalsolutions.in`).
2. Create a file named **`.env.production`** containing:
   ```env
   NODE_ENV=production
   PLATFORM_DATABASE_URL="sqlserver://HOST:1433;database=MedStorePlatformDb;user=medstore_app;password=YOUR_PASSWORD;encrypt=true;trustServerCertificate=false"
   DATABASE_URL="sqlserver://HOST:1433;database=MedStoreDb;user=medstore_app;password=YOUR_PASSWORD;encrypt=true;trustServerCertificate=false"
   BETTER_AUTH_SECRET="YOUR_64_CHAR_RANDOM_HEX_SECRET"
   BETTER_AUTH_URL="https://health.upgradedigitalsolutions.in"
   NEXT_PUBLIC_APP_URL="https://health.upgradedigitalsolutions.in"
   EXCEL_MAX_FILE_SIZE_MB="10"
   ```
3. Next.js standalone `server.js` loads `.env.production` automatically at startup, and because `.env.production` is NOT in the `plesk-deploy` branch, Plesk Git leaves it untouched on every deploy.
4. *(Security check after deploy: confirm `https://health.upgradedigitalsolutions.in/.env.production` returns `404` or `403`.)*

### Step 3: Push the Workflow (Creates the `plesk-deploy` Branch)

In GitHub → **Settings → Secrets and variables → Actions → Variables**, confirm you have:
- **`NEXT_PUBLIC_APP_URL`** = `https://health.upgradedigitalsolutions.in`
- **`NODE_VERSION`** = `22`

Then push the updated workflow:
```powershell
git add .github/workflows/deploy-plesk.yml docs/PLESK_GITHUB_DEPLOY.md
git commit -m "ci: deploy standalone bundle via plesk-deploy branch and webhook"
git push origin main
```

Wait ~90 seconds until GitHub → **Actions** turns green. The **`plesk-deploy`** branch now exists on GitHub with your built `server.js`, `.next/`, `public/`, and `node_modules/`.

### Step 4: Connect Plesk's Built-in **Git** Button

1. In Plesk → **Websites & Domains** → **`health.upgradedigitalsolutions.in`** → click **`Git`**.
2. Choose **Remote Git hosting like GitHub or Bitbucket**.
3. Fill in:
   - **Remote Git repository:** `https://github.com/sudiptadip/med-store-app.git`
   - **Branch:** **`plesk-deploy`** *(NOT `main`!)*
   - **Select deployment mode:** **`Automatically deployed`**
   - **Target directory:** **`/demo5.upgradedigitalsolutions.in`**
4. Click **Create / OK**. *(If your repo is private, Plesk will show an SSH deploy key or prompt for a GitHub token.)*
5. Once connected, open **Repository Settings** in Plesk → **Git** and copy the **Webhook URL**.

### Step 5: Save `PLESK_WEBHOOK_URL` in GitHub

*(GitHub does not automatically fire repo webhooks for commits pushed by `GITHUB_TOKEN`, so the workflow calls your Plesk webhook directly.)*

1. Go to GitHub → **Settings → Secrets and variables → Actions → Secrets**.
2. Click **New repository secret**:
   - **Name:** `PLESK_WEBHOOK_URL`
   - **Value:** *(paste the Webhook URL from Plesk → Git → Repository Settings)*
3. Back in Plesk → **`Node.js`**, click **`Restart App`**.
4. Open **`https://health.upgradedigitalsolutions.in`**!

From now on, **every `git push origin main`** builds on GitHub, updates `plesk-deploy`, and tells Plesk to pull it automatically in **~90 seconds** — no FTPS needed!

---

## Optional Cleanup

You can safely delete the old unused FTPS secrets (`PLESK_FTP_SERVER`, `PLESK_FTP_USERNAME`, `PLESK_FTP_PASSWORD`, `PLESK_REMOTE_DIR`, `PLESK_FTP_SECURITY`) from GitHub once Plesk Git is working.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Permission denied` pushing `plesk-deploy` | GitHub → **Settings → Actions → General → Workflow permissions** → enable **Read and write permissions**. |
| Plesk → Git can't see `plesk-deploy` branch | Wait for Step 3's GitHub Action to turn green first, then refresh branch list in Plesk. |
| Plesk → Git pulls old files / doesn't update on push | Make sure `PLESK_WEBHOOK_URL` secret is saved in GitHub, and in Plesk → Git confirm the selected branch is `plesk-deploy` (not `main`). |
| Site returns **502 / 500** or shows old build | Click **Restart App** in Plesk → **Node.js**, check **Plesk → Logs** / `iisnode/` logs, and verify `.env.production` values. |
| Manual zip fallback | Run `$env:NEXT_PUBLIC_APP_URL="https://health.upgradedigitalsolutions.in"; npm run build:plesk:zip` to produce `plesk-deploy.zip`. |

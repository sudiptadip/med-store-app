# Automatic GitHub → Windows Plesk Deployment Guide (`med-store-app`)

Every push to `main` automatically builds a self-contained **Next.js standalone bundle** (patched for Windows IIS + `iisnode` named pipes) on GitHub Actions and syncs only changed files to your Windows Plesk server over **FTPS**.

---

## How It Works

```text
git push origin main
   │
   ▼
GitHub Actions (windows-latest)
   ├─ 1. npm ci
   ├─ 2. npm run typecheck
   ├─ 3. npm run build:plesk  (plesk-build.js)
   │      ├─ Runs prisma generate
   │      ├─ Runs next build with NEXT_OUTPUT_STANDALONE=true
   │      ├─ Patches .next/standalone/server.js for IIS named pipes
   │      ├─ Copies .next/static/ and public/ into .next/standalone/
   │      ├─ Materializes Windows junctions/symlinks into real copies
   │      └─ Strips any local .env* files from .next/standalone/
   └─ 4. FTPS Sync (SamKirkland/FTP-Deploy-Action@v4.4.0)
          ├─ Uploads .next/standalone/ (including traced node_modules/)
          ├─ Preserves Plesk-managed web.config, iisnode/, and server .env
          └─ Updating server.js signals iisnode to restart the app
```

- **Why `windows-latest`?** Matches your Windows Plesk server so native dependencies (such as `@img/sharp-win32-x64`) and path conventions align with production.
- **Why custom `exclude` in the workflow?** `FTP-Deploy-Action` ignores `node_modules/` by default. Standalone deployments do **not** run `npm install` on Plesk, so the workflow overrides `exclude` to upload `.next/standalone/node_modules/` while still protecting `web.config`, `iisnode/`, and server-side `.env` files.
- **Why `NEXT_OUTPUT_STANDALONE=true`?** Keeps default `npm run build` (and any Vercel deployments) unchanged while producing `.next/standalone/` for Plesk builds.

---

## One-Time Setup

### Step 1: Configure Node.js on Windows Plesk

1. Log in to **Plesk** → **Websites & Domains** → select your domain.
2. Open **Node.js** and set:

   | Setting | Value |
   | --- | --- |
   | **Node.js Version** | `24.x` (or matching LTS — set `NODE_VERSION` variable in GitHub to match) |
   | **Application Mode** | `production` |
   | **Application Root** | `/httpdocs` (or the folder containing `server.js`) |
   | **Document Root** | `/httpdocs` (same as Application Root) |
   | **Application Startup File** | `server.js` |

3. **Set your runtime environment variables (Windows Plesk):**
   - Windows Plesk's Node.js UI does **not** have a "Custom environment variables" button (that UI option is Linux-only).
   - Instead, open **Plesk → Files**, go to your **Application Root** (e.g., `/demo5.upgradedigitalsolutions.in/`), and create a file named **`.env.production`** (or `.env`) containing your runtime secrets (never committed to Git). Next.js standalone `server.js` loads it automatically at startup, and our FTPS workflow excludes `.env` and `.env.*` so future deploys will **never** overwrite it.

   | Variable | Required | Purpose |
   | --- | --- | --- |
   | `NODE_ENV` | Yes | `production` (also set automatically by `server.js`) |
   | `PLATFORM_DATABASE_URL` | Yes | Production SQL Server connection string (`MedStorePlatformDb`) |
   | `DATABASE_URL` | Yes | Legacy Prisma SQL Server connection string (`MedStoreDb`) |
   | `BETTER_AUTH_SECRET` | Yes | 64-hex-char random signing key (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
   | `BETTER_AUTH_URL` | Yes | Public HTTPS origin (e.g., `https://health.upgradedigitalsolutions.in`) |
   | `NEXT_PUBLIC_APP_URL` | Yes | Same public HTTPS origin |
   | `AUTH_TOKEN_SECRET` | Optional | Separate token secret if used |
   | `EXCEL_MAX_FILE_SIZE_MB` | Optional | Max `.xlsx` upload size in MB (`1`–`50`, default `10`) |

   *(After deploying, verify `https://yourdomain.com/.env.production` returns `404` or `403` and is never served publicly.)*

4. Do **not** click **NPM Install** in Plesk — standalone mode already ships the traced `node_modules/`.
5. Ensure the SQL Server database schema scripts in `database/` have been run in production (see [DEPLOYMENT.md](./DEPLOYMENT.md)).

### Step 2: Get FTPS Credentials from Plesk

1. In Plesk → **Websites & Domains** → your domain → **FTP Access** (or **Files → FTP Accounts**).
2. Copy (or create) an FTP account whose **Home directory** can access your Application Root (e.g., `/httpdocs`).
3. Note:
   - **FTP host** (hostname only, **no** `ftp://` prefix, e.g., `ftp.yourdomain.com` or your Plesk server hostname/IP)
   - **FTP username**
   - **FTP password**
   - **Remote path** to your Node.js Application Root, with leading and trailing slashes (typically `/httpdocs/`)

### Step 3: Add GitHub Secrets and Variables

Go to your GitHub repo → **Settings → Secrets and variables → Actions**.

#### Required **Secrets** (`Secrets` tab)

| Name | Example | Description |
| --- | --- | --- |
| `PLESK_FTP_SERVER` | `ftp.yourdomain.com` | Plesk FTP/FTPS hostname (no `ftp://`) |
| `PLESK_FTP_USERNAME` | `your_ftp_user` | Plesk FTP username |
| `PLESK_FTP_PASSWORD` | `••••••••` | Plesk FTP password |
| `PLESK_REMOTE_DIR` | `/httpdocs/` | Optional; defaults to `/httpdocs/` if omitted |

#### Required **Variables** (`Variables` tab — or Secrets)

| Name | Example | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | `https://yourdomain.com` | Inlined at build time for canonical URLs, sitemap, `robots.txt`, and CSRF origin checks |

#### Optional **Variables** (`Variables` tab)

| Name | Default | Description |
| --- | --- | --- |
| `NODE_VERSION` | `24` | Match the Node.js major version selected in Plesk |
| `PLESK_FTP_PORT` | `21` | Explicit FTPS port (usually `21`, or `990` for implicit FTPS if required by host) |
| `PLESK_FTP_SECURITY` | `strict` | Set to `loose` **only** if your Plesk host uses a self-signed or hostname-mismatched TLS certificate |

---

## Step 4: Trigger Your First Deploy

1. Commit and push the workflow and config changes to `main`:
   ```powershell
   git add next.config.ts package.json .gitignore plesk-build.js .github/workflows/deploy-plesk.yml docs/PLESK_GITHUB_DEPLOY.md
   git commit -m "ci: add automatic GitHub Actions FTPS deployment to Windows Plesk"
   git push origin main
   ```
2. Open your GitHub repository → **Actions** tab → watch **Deploy to Windows Plesk (FTPS)**.
3. On the **very first deploy**, once the workflow finishes, go to Plesk → **Node.js** and click **Enable Node.js** (or **Restart App**).
4. Verify:
   - Home page loads with CSS/JS (`/_next/static/*` returns HTTP `200`).
   - `/robots.txt`, `/sitemap.xml`, and `/login` work and use your production `NEXT_PUBLIC_APP_URL`.
   - Public storefront `/store/<slug>` and API endpoints respond correctly.

From then on, **every push to `main`** deploys automatically (and you can also re-run any deploy manually from **Actions → Deploy to Windows Plesk (FTPS) → Run workflow**).

---

## Manual Zip Fallback (Optional)

If you ever need to build a manual upload archive (matching the old manual workflow):

```powershell
$env:NEXT_PUBLIC_APP_URL = "https://yourdomain.com"
npm run build:plesk:zip
```

This creates `plesk-deploy.zip` (git-ignored) with `server.js` at the archive root.

---

## Troubleshooting

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| FTPS step fails with certificate / hostname mismatch error | Shared Plesk server uses a self-signed or wildcard certificate that doesn't match `PLESK_FTP_SERVER` | Use the server's exact TLS hostname for `PLESK_FTP_SERVER`, or set GitHub variable `PLESK_FTP_SECURITY` = `loose`. |
| FTPS upload fails with `550 Access denied` / file in use | Windows IIS / `iisnode` holds a lock on a running file inside `node_modules/` | Briefly disable Node.js (or recycle the App Pool) in Plesk, re-run the GitHub Action (**Re-run all jobs**), then re-enable Node.js. |
| Site returns **502 / 500** after deploy | Missing runtime env var in Plesk or SQL Server unreachable | Check **Plesk → Logs** and the `iisnode/` log folder; verify `PLATFORM_DATABASE_URL`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `NODE_ENV=production`. |
| Pages load with no CSS/JS (`404` on `/_next/static/*`) | Standalone assets missing or wrong `Application Root` | Verify `server.js`, `public/`, `.next/static/`, and `node_modules/` sit directly in the configured **Application Root**. |
| `server.js` not updated / old code still served | `iisnode` cached old process | Click **Restart App** in Plesk → **Node.js**, and confirm `server.js` timestamp updated. |
| `server.js` missing `currentPort` patch | Next.js upgraded and changed standalone `server.js` template | Update `patchServerJsForIisNode()` in `plesk-build.js` to match the new emitted line. |
| Sitemap / canonical URLs point to `http://localhost:3000` | `NEXT_PUBLIC_APP_URL` was not set during GitHub build | Set `NEXT_PUBLIC_APP_URL` in GitHub **Settings → Secrets and variables → Actions → Variables** and re-run the workflow. |
| First FTPS deploy feels slow | Standalone `node_modules/` has thousands of files | This is normal on deploy #1. `FTP-Deploy-Action` saves `.ftp-deploy-sync-state.json` on the server so future pushes upload **only changed files**. |

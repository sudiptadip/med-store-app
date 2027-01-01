const { execSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const rootDir = process.cwd();
const standaloneDir = path.join(rootDir, ".next", "standalone");
const standaloneServerPath = path.join(standaloneDir, "server.js");
const staticSrc = path.join(rootDir, ".next", "static");
const staticDest = path.join(standaloneDir, ".next", "static");
const publicSrc = path.join(rootDir, "public");
const publicDest = path.join(standaloneDir, "public");
const webConfigDest = path.join(standaloneDir, "web.config");
const zipPath = path.join(rootDir, "plesk-deploy.zip");
const shouldZip = process.argv.includes("--zip");

const IIS_WEB_CONFIG = `<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <iisnode loggingEnabled="false" devErrorsEnabled="false" nodeProcessCommandLine="node.exe" />

    <!-- Registers server.js as the Node.js application entry point -->
    <handlers>
      <add name="iisnode" path="server.js" verb="*" modules="iisnode" />
    </handlers>

    <rewrite>
      <rules>
        <!-- Never allow IIS static file serving to expose .env* or .git files -->
        <rule name="BlockSensitiveFiles" stopProcessing="true">
          <match url="^(\\.env|\\.git)" ignoreCase="true" />
          <action type="CustomResponse" statusCode="404" />
        </rule>
        <!-- Serve existing static files directly; route everything else to Next.js server.js -->
        <rule name="NextJsRoutes" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
          </conditions>
          <action type="Rewrite" url="server.js" />
        </rule>
      </rules>
    </rewrite>

    <!-- Let Next.js return its own HTML error pages and JSON API error responses -->
    <httpErrors existingResponse="PassThrough" />

    <tracing>
      <traceFailedRequests>
        <clear />
      </traceFailedRequests>
    </tracing>
  </system.webServer>
</configuration>
`;

function run(command, extraEnv = {}, cwd = rootDir) {
  console.log(`\n> ${command}`);
  execSync(command, {
    cwd,
    stdio: "inherit",
    env: {
      ...process.env,
      ...extraEnv,
    },
  });
}

function removeIfExists(filePath) {
  if (fs.existsSync(filePath)) {
    fs.rmSync(filePath, { recursive: true, force: true });
    console.log(`Removed: ${path.relative(rootDir, filePath)}`);
  }
}

function patchServerJsForIisNode(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Expected standalone server file not found: ${filePath}`);
  }

  let content = fs.readFileSync(filePath, "utf8");
  const patterns = [
    /const currentPort = parseInt\(process\.env\.PORT, 10\) \|\| 3000/g,
    /const currentPort = Number\.parseInt\(process\.env\.PORT, 10\) \|\| 3000/g,
  ];

  let patched = false;
  for (const pattern of patterns) {
    if (pattern.test(content)) {
      content = content.replace(pattern, "const currentPort = process.env.PORT || 3000");
      patched = true;
    }
  }

  if (!patched && !content.includes("const currentPort = process.env.PORT || 3000")) {
    throw new Error(
      "Could not find the expected currentPort parseInt(...) line in .next/standalone/server.js. " +
        "Inspect server.js and update patchServerJsForIisNode() before deploying to Windows Plesk."
    );
  }

  // Stamp a unique build comment so IIS/iisnode always detects a changed server.js and restarts automatically.
  const buildId = process.env.GITHUB_SHA || new Date().toISOString();
  content = content.replace(/^\/\/ plesk-build:.*\r?\n/, "");
  content = `// plesk-build: ${buildId} (${new Date().toISOString()})\n${content}`;

  fs.writeFileSync(filePath, content, "utf8");
  console.log(
    patched
      ? `Patched .next/standalone/server.js for Windows IIS/iisnode named pipes (build stamp: ${buildId}).`
      : `Stamped .next/standalone/server.js for iisnode auto-restart (build stamp: ${buildId}).`
  );
}

function materializeSymlinksAndJunctions(dir) {
  let count = 0;

  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir);
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry);
      const lstat = fs.lstatSync(fullPath);

      if (lstat.isSymbolicLink()) {
        const realTarget = fs.realpathSync(fullPath);
        const targetStat = fs.statSync(realTarget);

        // Remove ONLY the link/junction itself — never delete target contents.
        if (targetStat.isDirectory()) {
          fs.rmdirSync(fullPath);
        } else {
          fs.unlinkSync(fullPath);
        }

        fs.cpSync(realTarget, fullPath, {
          recursive: true,
          force: true,
          dereference: true,
        });
        console.log(
          `Materialized link: ${path.relative(rootDir, fullPath)} -> ${path.relative(rootDir, realTarget)}`
        );
        count++;
        continue;
      }

      if (lstat.isDirectory()) {
        walk(fullPath);
      }
    }
  }

  walk(dir);
  if (count === 0) {
    console.log("No symlinks or junction points found in .next/standalone.");
  } else {
    console.log(`Materialized ${count} symlink(s)/junction(s) into real files for portable FTPS deploy.`);
  }
}

function createZipArchive() {
  removeIfExists(zipPath);

  if (process.platform === "win32") {
    const escapedSource = path.join(standaloneDir, "*").replace(/'/g, "''");
    const escapedDest = zipPath.replace(/'/g, "''");
    run(
      `powershell.exe -NoProfile -NonInteractive -Command "Compress-Archive -Path '${escapedSource}' -DestinationPath '${escapedDest}' -Force"`
    );
  } else {
    run(`zip -r "${zipPath}" .`, {}, standaloneDir);
  }
  console.log(`\nCreated deployment archive: ${zipPath}`);
}

console.log("Step 1/7: Generating Prisma client...");
run("npm run db:generate");

console.log("\nStep 2/7: Building Next.js standalone bundle...");
run("npm run build", { NEXT_OUTPUT_STANDALONE: "true" });

console.log("\nStep 3/7: Patching standalone server.js for IIS/iisnode named pipes...");
patchServerJsForIisNode(standaloneServerPath);

console.log("\nStep 4/7: Copying static assets into .next/standalone...");
if (fs.existsSync(staticSrc)) {
  fs.mkdirSync(path.dirname(staticDest), { recursive: true });
  fs.cpSync(staticSrc, staticDest, { recursive: true, force: true });
  console.log("Copied .next/static -> .next/standalone/.next/static");
} else {
  throw new Error(`Missing .next/static directory: ${staticSrc}`);
}

if (fs.existsSync(publicSrc)) {
  fs.cpSync(publicSrc, publicDest, { recursive: true, force: true });
  console.log("Copied public -> .next/standalone/public");
}

// Turbopack/Next.js on Windows emits absolute NTFS junction points for serverExternalPackages
// (e.g. exceljs, mssql, @prisma/client). Replace them with real copies so FTPS deploys work on Plesk.
console.log("\nStep 5/7: Materializing symlinks/junctions inside .next/standalone...");
materializeSymlinksAndJunctions(standaloneDir);

// Never bundle local .env files into the deployment artifact; configure runtime vars in Plesk.
console.log("\nStep 6/7: Stripping copied .env files from .next/standalone...");
for (const entry of fs.readdirSync(standaloneDir)) {
  if (entry === ".env" || entry.startsWith(".env.")) {
    removeIfExists(path.join(standaloneDir, entry));
  }
}

console.log("\nStep 7/7: Writing Windows IIS/iisnode web.config into .next/standalone...");
fs.writeFileSync(webConfigDest, IIS_WEB_CONFIG, "utf8");
console.log("Wrote .next/standalone/web.config");

if (shouldZip) {
  console.log("\nOptional step: Creating plesk-deploy.zip...");
  createZipArchive();
}

console.log("\nPlesk standalone bundle is ready at .next/standalone/");

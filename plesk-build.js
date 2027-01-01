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
const zipPath = path.join(rootDir, "plesk-deploy.zip");
const shouldZip = process.argv.includes("--zip");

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

  if (patched) {
    fs.writeFileSync(filePath, content, "utf8");
    console.log("Patched .next/standalone/server.js for Windows IIS/iisnode named pipes.");
  } else if (content.includes("const currentPort = process.env.PORT || 3000")) {
    console.log(".next/standalone/server.js already patched for named pipes.");
  } else {
    throw new Error(
      "Could not find the expected currentPort parseInt(...) line in .next/standalone/server.js. " +
        "Inspect server.js and update patchServerJsForIisNode() before deploying to Windows Plesk."
    );
  }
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

console.log("Step 1/6: Generating Prisma client...");
run("npm run db:generate");

console.log("\nStep 2/6: Building Next.js standalone bundle...");
run("npm run build", { NEXT_OUTPUT_STANDALONE: "true" });

console.log("\nStep 3/6: Patching standalone server.js for IIS/iisnode named pipes...");
patchServerJsForIisNode(standaloneServerPath);

console.log("\nStep 4/6: Copying static assets into .next/standalone...");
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
console.log("\nStep 5/6: Materializing symlinks/junctions inside .next/standalone...");
materializeSymlinksAndJunctions(standaloneDir);

// Never bundle local .env files into the deployment artifact; configure runtime vars in Plesk.
console.log("\nStep 6/6: Stripping copied .env files from .next/standalone...");
for (const entry of fs.readdirSync(standaloneDir)) {
  if (entry === ".env" || entry.startsWith(".env.")) {
    removeIfExists(path.join(standaloneDir, entry));
  }
}

if (shouldZip) {
  console.log("\nOptional step: Creating plesk-deploy.zip...");
  createZipArchive();
}

console.log("\nPlesk standalone bundle is ready at .next/standalone/");

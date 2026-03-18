const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const sourceNodeModulesDir = path.join(projectRoot, 'node_modules');
const outputRootDir = path.join(projectRoot, 'dist', 'mcp-runtime');
const outputNodeModulesDir = path.join(outputRootDir, 'node_modules');
const ripgrepBinaryName = process.platform === 'win32' ? 'rg.exe' : 'rg';
const runtimeRoots = [
  '@modelcontextprotocol/sdk',
  'p-limit',
];

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function findPackageDirFromEntryPath(entryPath, packageName) {
  let currentDir = path.dirname(entryPath);

  while (true) {
    const packageJsonPath = path.join(currentDir, 'package.json');

    if (fs.existsSync(packageJsonPath)) {
      try {
        const manifest = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
        if (manifest.name === packageName) {
          return currentDir;
        }
      } catch (error) {
        // Ignore malformed manifest reads and continue walking up.
      }
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      break;
    }
    currentDir = parentDir;
  }

  throw new Error(`Unable to locate package directory for "${packageName}" from "${entryPath}".`);
}

function getPackageDir(packageName) {
  try {
    const entryPath = require.resolve(packageName, { paths: [projectRoot] });
    return findPackageDirFromEntryPath(entryPath, packageName);
  } catch (resolveError) {
    const directPackageDir = path.join(sourceNodeModulesDir, ...packageName.split('/'));
    const directPackageJsonPath = path.join(directPackageDir, 'package.json');

    if (fs.existsSync(directPackageJsonPath)) {
      return directPackageDir;
    }

    throw resolveError;
  }
}

function getOutputPackageDir(packageName) {
  return path.join(outputNodeModulesDir, ...packageName.split('/'));
}

function copyPackage(packageName) {
  const sourceDir = getPackageDir(packageName);
  const targetDir = getOutputPackageDir(packageName);

  ensureDir(path.dirname(targetDir));
  fs.cpSync(sourceDir, targetDir, {
    recursive: true,
    force: true,
  });

  return path.join(sourceDir, 'package.json');
}

function loadPackageManifest(packageJsonPath) {
  return JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
}

function removeDirWithRetries(targetDir, maxAttempts = 5) {
  if (!fs.existsSync(targetDir)) {
    return;
  }

  const renamedDir = `${targetDir}.old-${Date.now()}`;

  try {
    fs.renameSync(targetDir, renamedDir);
  } catch (error) {
    // Fall back to deleting the original directory in place.
  }

  const actualTarget = fs.existsSync(renamedDir) ? renamedDir : targetDir;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      fs.rmSync(actualTarget, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
      return;
    } catch (error) {
      if (attempt === maxAttempts) {
        throw error;
      }

      const waitUntil = Date.now() + attempt * 150;
      while (Date.now() < waitUntil) {
        // Simple synchronous backoff to avoid ENOTEMPTY races on Windows.
      }
    }
  }
}

function prepareRuntimeDependencies() {
  removeDirWithRetries(outputRootDir);
  ensureDir(outputNodeModulesDir);

  const queue = [...runtimeRoots];
  const visited = new Set();

  while (queue.length > 0) {
    const packageName = queue.shift();

    if (!packageName || visited.has(packageName)) {
      continue;
    }

    visited.add(packageName);

    const packageJsonPath = copyPackage(packageName);
    const manifest = loadPackageManifest(packageJsonPath);
    const dependencies = Object.keys(manifest.dependencies || {});

    for (const dependencyName of dependencies) {
      if (!visited.has(dependencyName)) {
        queue.push(dependencyName);
      }
    }
  }

  const ripgrepBinarySource = path.join(sourceNodeModulesDir, '@vscode', 'ripgrep', 'bin', ripgrepBinaryName);
  const ripgrepBinaryTarget = path.join(outputRootDir, ripgrepBinaryName);

  if (!fs.existsSync(ripgrepBinarySource)) {
    throw new Error(`ripgrep binary not found: ${ripgrepBinarySource}`);
  }

  fs.copyFileSync(ripgrepBinarySource, ripgrepBinaryTarget);

  console.log(`Prepared MCP runtime with ${visited.size} packages.`);
}

prepareRuntimeDependencies();

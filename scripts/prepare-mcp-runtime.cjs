const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const sourceNodeModulesDir = path.join(projectRoot, 'node_modules');
const outputRootDir = path.join(projectRoot, 'dist', 'mcp-runtime');
const outputNodeModulesDir = path.join(outputRootDir, 'node_modules');
const runtimeRoots = [
  '@modelcontextprotocol/sdk',
  'p-limit',
];

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function getPackageDir(packageName) {
  const packageJsonPath = require.resolve(path.join(packageName, 'package.json'), {
    paths: [projectRoot],
  });

  return path.dirname(packageJsonPath);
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

  const ripgrepBinarySource = path.join(sourceNodeModulesDir, '@vscode', 'ripgrep', 'bin', 'rg.exe');
  const ripgrepBinaryTarget = path.join(outputRootDir, 'rg.exe');
  fs.copyFileSync(ripgrepBinarySource, ripgrepBinaryTarget);

  console.log(`Prepared MCP runtime with ${visited.size} packages.`);
}

prepareRuntimeDependencies();

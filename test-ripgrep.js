#!/usr/bin/env node

/**
 * Simple test to verify ripgrep is working
 */

const { spawn } = require('child_process');
const path = require('path');

try {
  const rgPath = require('@vscode/ripgrep').rgPath;
  console.log('✅ ripgrep binary found at:', rgPath);

  // Test ripgrep
  const rg = spawn(rgPath, ['--version']);

  rg.stdout.on('data', (data) => {
    console.log('✅ ripgrep version:', data.toString().trim());
  });

  rg.on('close', (code) => {
    if (code === 0) {
      console.log('✅ ripgrep is working correctly!');

      // Test a simple search
      console.log('\n🔍 Testing search in current directory...');
      const search = spawn(rgPath, ['--files', '--max-count', '5', '.']);

      let fileCount = 0;
      search.stdout.on('data', (data) => {
        const files = data.toString().split('\n').filter(f => f.trim());
        fileCount += files.length;
        files.forEach(file => console.log('  📄', file));
      });

      search.on('close', () => {
        console.log(`\n✅ Found ${fileCount} files`);
        console.log('\n🎉 All tests passed! FasterSearch is ready to use.');
      });
    } else {
      console.error('❌ ripgrep test failed with code:', code);
    }
  });

} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}

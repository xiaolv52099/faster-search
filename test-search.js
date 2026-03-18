#!/usr/bin/env node

/**
 * Test script for FasterSearch core functionality
 * Run with: node test-search.js
 */

const { RipgrepSearchEngine } = require('./dist/main/index.js');
const path = require('path');

// Test configuration
const testConfig = {
  fileTypes: {
    include: ['*.js', '*.ts', '*.tsx', '*.json'],
    exclude: ['*.log', '*.bin'],
  },
  ignoreDirs: ['node_modules', '.git', 'dist'],
};

async function testContentSearch() {
  console.log('🔍 Testing content search...\n');

  const engine = new RipgrepSearchEngine(
    testConfig.fileTypes,
    testConfig.ignoreDirs
  );

  try {
    const results = await engine.searchContent({
      pattern: 'FasterSearch',
      path: process.cwd(),
      regex: false,
      caseSensitive: false,
      maxResults: 10,
    });

    console.log(`✅ Found ${results.length} results:`);
    results.slice(0, 5).forEach((result, index) => {
      console.log(`\n${index + 1}. ${result.file}:${result.line}`);
      console.log(`   ${result.match.trim()}`);
    });

    if (results.length > 5) {
      console.log(`\n... and ${results.length - 5} more results`);
    }
  } catch (error) {
    console.error('❌ Content search failed:', error.message);
  }
}

async function testFileSearch() {
  console.log('\n\n📁 Testing file search...\n');

  const engine = new RipgrepSearchEngine(
    testConfig.fileTypes,
    testConfig.ignoreDirs
  );

  try {
    const results = await engine.searchFiles({
      pattern: 'package',
      path: process.cwd(),
      regex: false,
    });

    console.log(`✅ Found ${results.length} files:`);
    results.slice(0, 10).forEach((file, index) => {
      console.log(`${index + 1}. ${file}`);
    });

    if (results.length > 10) {
      console.log(`... and ${results.length - 10} more files`);
    }
  } catch (error) {
    console.error('❌ File search failed:', error.message);
  }
}

async function runTests() {
  console.log('🚀 FasterSearch Core Functionality Test\n');
  console.log('=' .repeat(50));

  await testContentSearch();
  await testFileSearch();

  console.log('\n' + '='.repeat(50));
  console.log('\n✨ Tests completed!\n');
}

// Run tests
runTests().catch(console.error);

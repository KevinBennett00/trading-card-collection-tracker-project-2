'use strict';

const { spawnSync } = require('node:child_process');
const { readdirSync } = require('node:fs');
const path = require('node:path');

const ignoredDirectories = new Set(['coverage', 'data', 'node_modules']);

/**
 * Yields the source and test files to parse, excluding hidden and generated files.
 * @param {string} directory Absolute directory to inspect.
 * @yields {string} Absolute path to a JavaScript file.
 */
function* javascriptFiles(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory() && !ignoredDirectories.has(entry.name)) {
      yield* javascriptFiles(entryPath);
    } else if (entry.isFile() && /\.(js|cjs|mjs)$/.test(entry.name)) {
      yield entryPath;
    }
  }
}

let checked = 0;
for (const file of javascriptFiles(path.resolve(__dirname, '..'))) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = 1;
  checked += 1;
}
if (!process.exitCode) console.log(`Syntax check passed for ${checked} JavaScript files.`);

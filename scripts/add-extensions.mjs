#!/usr/bin/env node

/**
 * Post-build script: add .js extensions to all relative imports
 * Required for HTTP servers that don't support extensionless imports
 */

import { readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const jsDir = join(dirname(__dirname), 'site', 'js');

function processFile(filepath) {
  let content = readFileSync(filepath, 'utf-8');
  
  // Add .js extension to relative imports that don't already have it
  // This handles both ./ and ../ relative paths
  content = content.replace(/from ['"]([.\/]+[^'"]+)(?<!\.js)['"]/g, (match, path) => {
    return `from '${path}.js'`;
  });
  content = content.replace(/import ['"]([.\/]+[^'"]+)(?<!\.js)['"]/g, (match, path) => {
    return `import '${path}.js'`;
  });
  
  writeFileSync(filepath, content, 'utf-8');
}

function walkDir(dir) {
  const files = readdirSync(dir, { recursive: true });
  for (const file of files) {
    if (file.endsWith('.js')) {
      processFile(join(dir, file));
    }
  }
}

walkDir(jsDir);
console.log('✓ Added .js extensions to imports');

#!/usr/bin/env node

import { statSync, readdirSync } from 'fs';
import { join, extname } from 'path';

const siteDir = join(process.cwd(), 'site', 'js');
const maxBytes = 120 * 1024; // 120 KB

function getTotalSize(dir) {
  let total = 0;

  try {
    const entries = readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const path = join(dir, entry.name);

      if (entry.isFile() && extname(entry.name) === '.js') {
        const stats = statSync(path);
        total += stats.size;
      }
    }
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
    // Directory doesn't exist yet (first build)
    return 0;
  }

  return total;
}

const totalSize = getTotalSize(siteDir);
const totalKb = (totalSize / 1024).toFixed(1);

if (totalSize > maxBytes) {
  console.error(`❌ Budget exceeded: ${totalKb} KB > ${maxBytes / 1024} KB`);
  process.exit(1);
}

console.log(`✓ Budget check passed: ${totalKb} KB`);

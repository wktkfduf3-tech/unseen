#!/usr/bin/env node

import { readFileSync, readdirSync } from 'fs';
import { join, extname } from 'path';

const dataContractsPath = join(process.cwd(), '.kiro', 'steering', 'data-contracts.md');
const fieldsPath = join(process.cwd(), 'src', 'core', 'fields.ts');
const srcDir = join(process.cwd(), 'src');

// Read data-contracts.md
const contractsText = readFileSync(dataContractsPath, 'utf-8');

// Extract all field names from data-contracts.md
const contractedFields = new Set();

// Match all backtick-quoted identifiers in the contracts file
const backtickMatches = contractsText.match(/`([a-zA-Z0-9_.\[\]]+)`/g);
if (backtickMatches) {
  backtickMatches.forEach(match => {
    // Remove backticks
    let field = match.slice(1, -1);
    // Extract the base field name (before any dots or brackets)
    // e.g., "current.time" -> "current" or "time", "hourly.time[]" -> "hourly" or "time"
    const parts = field.split(/[\.\[\]]+/).filter(p => p.length > 0);
    parts.forEach(part => {
      if (part && part !== 'now' && part !== 'Index') {
        contractedFields.add(part);
      }
    });
  });
}

// Extract all constants from fields.ts
const fieldsText = readFileSync(fieldsPath, 'utf-8');
const constantMatch = fieldsText.match(/export const ([A-Z_]+) = '([^']+)'/g);
const exportedConstants = new Map();

if (constantMatch) {
  constantMatch.forEach(line => {
    const match = line.match(/export const ([A-Z_]+) = '([^']+)'/);
    if (match) {
      exportedConstants.set(match[1], match[2]);
    }
  });
}

// Check 1: Every constant in fields.ts must appear in data-contracts
let errors = [];
for (const [name, value] of exportedConstants) {
  if (!contractedFields.has(value)) {
    errors.push(`Field '${value}' (constant ${name}) not found in data-contracts.md`);
  }
}

if (errors.length > 0) {
  console.error('❌ Contract check failed:');
  errors.forEach(err => console.error(`   ${err}`));
  process.exit(1);
}

// Check 2: No other file under src/ contains raw field-name strings in actual code
function scanFiles(dir, basePath = '') {
  const entries = readdirSync(dir, { withFileTypes: true });
  const violations = [];

  for (const entry of entries) {
    const path = join(dir, entry.name);
    const relPath = basePath ? join(basePath, entry.name) : entry.name;

    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') continue;
      violations.push(...scanFiles(path, relPath));
    } else if (entry.isFile() && extname(entry.name) === '.ts' && entry.name !== 'fields.ts' && !entry.name.endsWith('.test.ts')) {
      // Skip types.ts, api.ts, log.ts, and ui files (they're allowed to reference field names in URLs/types/CSV/UI strings)
      if (entry.name === 'types.ts' || entry.name === 'api.ts' || entry.name === 'log.ts') continue;
      if (relPath && relPath.includes('ui/')) continue;

      const content = readFileSync(path, 'utf-8');

      // Remove comments and JSDoc
      let cleanContent = content
        .replace(/\/\*[\s\S]*?\*\//g, '') // remove /* */ comments
        .replace(/\/\/.*/g, '') // remove // comments
        .replace(/\/\*\*[\s\S]*?\*\//g, ''); // remove JSDoc

      // Check for each field value
      for (const [, value] of exportedConstants) {
        // Look for string literals that reference field names
        const stringRegex = new RegExp(`['"\`]${value}['"\`]`, 'g');
        let match;
        
        while ((match = stringRegex.exec(cleanContent)) !== null) {
          violations.push(`${relPath}: field name '${value}' found outside fields.ts`);
          break;
        }
      }
    }
  }

  return violations;
}

const violations = scanFiles(srcDir);
if (violations.length > 0) {
  console.error('❌ Contract enforcement failed:');
  violations.slice(0, 10).forEach(v => console.error(`   ${v}`));
  if (violations.length > 10) {
    console.error(`   ... and ${violations.length - 10} more`);
  }
  process.exit(1);
}

console.log('✓ Contract check passed');

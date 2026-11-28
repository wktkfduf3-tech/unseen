#!/usr/bin/env node

/**
 * UNSEEN Fixture MCP Server
 *
 * Tools:
 * - record_fixture: Record a live API response as a fixture file
 * - list_fixtures: List recorded fixture files
 * - diff_contract: Check if live response matches data-contracts.md
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixturesDir = join(__dirname, '../../site/fixtures');

// Ensure fixtures directory exists
if (!existsSync(fixturesDir)) {
  mkdirSync(fixturesDir, { recursive: true });
}

// Initialize MCP server
const server = new Server(
  {
    name: 'unseen-fixtures',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Register tools listing
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'record_fixture',
        description: 'Record a live API response as a fixture file',
        inputSchema: {
          type: 'object',
          properties: {
            latitude: { type: 'number', description: 'Latitude in decimal degrees' },
            longitude: { type: 'number', description: 'Longitude in decimal degrees' },
            name: { type: 'string', description: 'Fixture name (without .json)' },
          },
          required: ['latitude', 'longitude', 'name'],
        },
      },
      {
        name: 'list_fixtures',
        description: 'List all recorded fixture files',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'diff_contract',
        description: 'Check if live response matches data-contracts.md',
        inputSchema: {
          type: 'object',
          properties: {
            latitude: { type: 'number', description: 'Latitude in decimal degrees' },
            longitude: { type: 'number', description: 'Longitude in decimal degrees' },
          },
          required: ['latitude', 'longitude'],
        },
      },
    ],
  };
});

/**
 * Fetch the current forecast for a location
 */
async function fetchForecast(latitude, longitude) {
  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', latitude.toFixed(2));
  url.searchParams.set('longitude', longitude.toFixed(2));
  url.searchParams.set('current', 'pm2_5,pm10,nitrogen_dioxide,ozone,uv_index,european_aqi');
  url.searchParams.set('hourly', 'pm2_5,pm10,nitrogen_dioxide,ozone,uv_index');
  url.searchParams.set('past_days', '1');
  url.searchParams.set('forecast_days', '3');
  url.searchParams.set('timezone', 'auto');

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

/**
 * Handle tool requests
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const tool = request.params.name;
  const args = request.params.arguments || {};

  if (tool === 'record_fixture') {
    const { latitude, longitude, name } = args;

    if (latitude === undefined || longitude === undefined || !name) {
      return {
        content: [
          {
            type: 'text',
            text: 'Missing required arguments: latitude, longitude, name',
          },
        ],
        isError: true,
      };
    }

    try {
      const data = await fetchForecast(latitude, longitude);
      const fixtureFile = join(fixturesDir, `${name}.json`);

      writeFileSync(fixtureFile, JSON.stringify(data, null, 2));

      return {
        content: [
          {
            type: 'text',
            text: `✓ Recorded fixture: ${name}.json (${latitude}, ${longitude})`,
          },
        ],
      };
    } catch (err) {
      return {
        content: [
          {
            type: 'text',
            text: `✗ Error recording fixture: ${err.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  if (tool === 'list_fixtures') {
    try {
      const files = readdirSync(fixturesDir);
      const jsonFiles = files.filter(f => f.endsWith('.json'));

      const list = jsonFiles.map(f => {
        const stat = statSync(join(fixturesDir, f));
        const size = (stat.size / 1024).toFixed(1);
        return `${f} (${size} KB)`;
      });

      return {
        content: [
          {
            type: 'text',
            text: list.length > 0 
              ? `Found ${list.length} fixture(s):\n${list.join('\n')}`
              : 'No fixtures found',
          },
        ],
      };
    } catch (err) {
      return {
        content: [
          {
            type: 'text',
            text: `✗ Error listing fixtures: ${err.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  if (tool === 'diff_contract') {
    const { latitude, longitude } = args;

    if (latitude === undefined || longitude === undefined) {
      return {
        content: [
          {
            type: 'text',
            text: 'Missing required arguments: latitude, longitude',
          },
        ],
        isError: true,
      };
    }

    try {
      const data = await fetchForecast(latitude, longitude);

      // Load data-contracts.md
      const contractsPath = join(__dirname, '../../.kiro/steering/data-contracts.md');
      const contractsText = readFileSync(contractsPath, 'utf-8');

      // Extract field names from contracts
      const backtickMatches = contractsText.match(/`([a-zA-Z0-9_.\[\]]+)`/g) || [];
      const contractedFields = new Set();
      backtickMatches.forEach(match => {
        const field = match.slice(1, -1);
        const parts = field.split(/[\.\[\]]+/).filter(p => p.length > 0);
        parts.forEach(part => {
          if (part && part !== 'now' && part !== 'Index') {
            contractedFields.add(part);
          }
        });
      });

      // Extract fields from actual response
      function extractFields(obj, fields = new Set()) {
        if (obj && typeof obj === 'object') {
          if (Array.isArray(obj)) {
            if (obj.length > 0 && typeof obj[0] === 'object') {
              extractFields(obj[0], fields);
            }
          } else {
            Object.keys(obj).forEach(key => {
              fields.add(key);
              const val = obj[key];
              if (val && typeof val === 'object') {
                extractFields(val, fields);
              }
            });
          }
        }
        return fields;
      }

      const responseFields = extractFields(data);

      // Find differences
      const inResponseNotInContract = Array.from(responseFields).filter(f => !contractedFields.has(f));
      const inContractNotInResponse = Array.from(contractedFields).filter(f => !responseFields.has(f));

      let result = `✓ Diff check for (${latitude}, ${longitude}):\n\n`;

      if (inResponseNotInContract.length > 0) {
        result += `Fields in response but NOT in data-contracts.md:\n`;
        result += inResponseNotInContract.map(f => `  - ${f}`).join('\n') + '\n\n';
      } else {
        result += `✓ All response fields are in data-contracts.md\n\n`;
      }

      if (inContractNotInResponse.length > 0) {
        result += `Fields in data-contracts.md but NOT in response:\n`;
        result += inContractNotInResponse.map(f => `  - ${f}`).join('\n');
      } else {
        result += `✓ All contracted fields present in response`;
      }

      return {
        content: [
          {
            type: 'text',
            text: result,
          },
        ],
      };
    } catch (err) {
      return {
        content: [
          {
            type: 'text',
            text: `✗ Error checking contract: ${err.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  return {
    content: [
      {
        type: 'text',
        text: `Unknown tool: ${tool}`,
      },
    ],
    isError: true,
  };
});

// Connect stdio transport
const transport = new StdioServerTransport();
await server.connect(transport);
console.error('UNSEEN Fixture MCP Server running on stdio');

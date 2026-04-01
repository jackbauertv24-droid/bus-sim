#!/usr/bin/env node
// =============================================================================
// fetch-osm-data.js — Standalone OSM data fetcher for Route 608 Bus Simulator
// =============================================================================
//
// PURPOSE:
//   Downloads OpenStreetMap data for the Route 608 corridor from the Overpass
//   API and saves it as a JSON file (osm-data.json). This file can then be
//   used by generate-bus-sim.js on hosts without internet access.
//
// USAGE:
//   node fetch-osm-data.js                       # default output: osm-data.json
//   node fetch-osm-data.js --output mydata.json  # custom output path
//   node fetch-osm-data.js --buffer 500          # custom corridor buffer
//
// REQUIRES: Node.js 18+ (built-in fetch)
// OUTPUT:   osm-data.json with { roadsData, buildingsData, miscData }
// =============================================================================

const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
let outputPath = path.join(__dirname, 'osm-data.json');
let corridorBuffer = 300;

for (let i = 0; i < args.length; i++) {
  if ((args[i] === '--output' || args[i] === '-o') && args[i + 1]) {
    outputPath = path.resolve(args[++i]);
  } else if ((args[i] === '--buffer' || args[i] === '-b') && args[i + 1]) {
    corridorBuffer = parseInt(args[++i], 10);
  } else if (args[i] === '--help' || args[i] === '-h') {
    console.log(`
Usage: node fetch-osm-data.js [options]

Options:
  --output, -o <path>   Output file path (default: osm-data.json)
  --buffer, -b <meters> Corridor buffer in meters (default: 300)
  --help, -h            Show this help message
`);
    process.exit(0);
  }
}
const ROUTE_608_WAYPOINTS = [
  [22.3265, 114.1875], [22.3255, 114.1878], [22.3240, 114.1882],
  [22.3225, 114.1885], [22.3210, 114.1890], [22.3200, 114.1895],
  [22.3260, 114.1920], [22.3265, 114.1950], [22.3265, 114.1980],
  [22.3262, 114.2010], [22.3258, 114.2040], [22.3250, 114.2060],
  [22.3240, 114.2080], [22.3230, 114.2095], [22.3220, 114.2110],
  [22.3210, 114.2120], [22.3195, 114.2130], [22.3170, 114.2150],
  [22.3140, 114.2180], [22.3110, 114.2210], [22.3080, 114.2240],
  [22.3060, 114.2270], [22.3040, 114.2290], [22.2970, 114.2280],
  [22.2900, 114.2260], [22.2880, 114.2240], [22.2870, 114.2210],
  [22.2865, 114.2180], [22.2860, 114.2160], [22.2840, 114.2190],
  [22.2830, 114.2210], [22.2820, 114.2230], [22.2800, 114.2250],
  [22.2790, 114.2270], [22.2785, 114.2280],
];

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

async function overpassQuery(query, label) {
  console.log(`  [${label}] Querying Overpass API...`);
  const startTime = Date.now();

  const resp = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!resp.ok) {
    const body = await resp.text();
    throw new Error(`Overpass API returned ${resp.status}: ${body.substring(0, 200)}`);
  }

  const data = await resp.json();
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  const count = data.elements ? data.elements.length : 0;
  console.log(`  [${label}] Got ${count} elements in ${elapsed}s`);
  return data;
}
async function fetchOSMData() {
  const lats = ROUTE_608_WAYPOINTS.map(w => w[0]);
  const lons = ROUTE_608_WAYPOINTS.map(w => w[1]);
  const bufferDeg = corridorBuffer / 111000;
  const south = Math.min(...lats) - bufferDeg;
  const north = Math.max(...lats) + bufferDeg;
  const west = Math.min(...lons) - bufferDeg;
  const east = Math.max(...lons) + bufferDeg;
  const bbox = `${south},${west},${north},${east}`;

  console.log(`Bounding box: ${bbox}`);
  console.log(`Buffer: ${corridorBuffer}m (~${bufferDeg.toFixed(4)} degrees)`);

  console.log('\nFetching roads...');
  const roadsQuery = `
    [out:json][timeout:60];
    (
      way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|residential|unclassified|service|living_street)$"](${bbox});
    );
    out body; >; out skel qt;
  `;
  const roadsData = await overpassQuery(roadsQuery, 'roads');

  console.log('\nFetching buildings...');
  const buildingsQuery = `
    [out:json][timeout:60];
    (
      way["building"](${bbox});
    );
    out body; >; out skel qt;
  `;
  const buildingsData = await overpassQuery(buildingsQuery, 'buildings');

  console.log('\nFetching bus stops and water...');
  const miscQuery = `
    [out:json][timeout:60];
    (
      node["highway"="bus_stop"](${bbox});
      way["natural"="water"](${bbox});
      way["natural"="coastline"](${bbox});
      relation["natural"="water"](${bbox});
    );
    out body; >; out skel qt;
  `;
  const miscData = await overpassQuery(miscQuery, 'misc');

  return { roadsData, buildingsData, miscData };
}
async function main() {
  console.log('===========================================');
  console.log(' OSM Data Fetcher for Route 608 Bus Sim');
  console.log('===========================================');
  console.log(`Output: ${outputPath}`);
  console.log(`Corridor buffer: ${corridorBuffer}m\n`);

  try {
    const osmData = await fetchOSMData();

    const roadWays = osmData.roadsData.elements.filter(e => e.type === 'way').length;
    const roadNodes = osmData.roadsData.elements.filter(e => e.type === 'node').length;
    const bldgWays = osmData.buildingsData.elements.filter(e => e.type === 'way').length;
    const bldgNodes = osmData.buildingsData.elements.filter(e => e.type === 'node').length;
    const busStops = osmData.miscData.elements.filter(e => e.type === 'node' && e.tags && e.tags.highway === 'bus_stop').length;
    const waterWays = osmData.miscData.elements.filter(e => e.type === 'way').length;

    console.log('\n--- Summary ---');
    console.log(`Roads:     ${roadWays} ways, ${roadNodes} nodes`);
    console.log(`Buildings: ${bldgWays} ways, ${bldgNodes} nodes`);
    console.log(`Bus stops: ${busStops} nodes`);
    console.log(`Water:     ${waterWays} ways`);

    const json = JSON.stringify(osmData, null, 0);
    fs.writeFileSync(outputPath, json, 'utf8');

    const sizeMB = (Buffer.byteLength(json) / 1024 / 1024).toFixed(1);
    console.log(`\nWritten to: ${outputPath}`);
    console.log(`File size: ${sizeMB} MB`);

    console.log('\n===========================================');
    console.log(' Done! Now copy osm-data.json to the same');
    console.log(' directory as generate-bus-sim.js and run:');
    console.log('   node generate-bus-sim.js');
    console.log(' It will automatically detect and use it.');
    console.log('===========================================');

  } catch (err) {
    console.error('\nFailed to fetch OSM data:', err.message);
    console.error('\nTroubleshooting:');
    console.error('  - Check your internet connection');
    console.error('  - The Overpass API may be temporarily overloaded; try again later');
    console.error('  - Try a smaller buffer: node fetch-osm-data.js --buffer 150');
    process.exit(1);
  }
}

main();

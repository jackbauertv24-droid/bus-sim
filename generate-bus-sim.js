#!/usr/bin/env node
// =============================================================================
// Hong Kong Route 608 Bus Simulator — Roblox Place Generator
// =============================================================================
// Generates a complete .rbxlx place file containing:
//   - A detailed Citybus Enviro500 MMC double-decker bus model (~200+ parts)
//   - A real-world map along Route 608 corridor from OpenStreetMap
//   - Full game logic (driving, routes, passengers, currency, HUD)
//
// Usage: node generate-bus-sim.js
// Output: HongKongBusSim.rbxlx
// Requirements: Node.js 18+, xmlbuilder2
// =============================================================================

const { create } = require('xmlbuilder2');
const fs = require('fs');
const path = require('path');

// =============================================================================
// SECTION 1: CONSTANTS & CONFIGURATION
// =============================================================================

const OUTPUT_FILE = path.join(__dirname, 'HongKongBusSim.rbxlx');

// Map projection center (roughly the midpoint of Route 608)
const CENTER_LAT = 22.305;
const CENTER_LON = 114.210;

// Meters per degree at Hong Kong's latitude
const DEG_TO_M_LAT = 110540;
const DEG_TO_M_LON = Math.cos(CENTER_LAT * Math.PI / 180) * 111320; // ~103,000

// Route corridor buffer in meters
const CORRIDOR_BUFFER = 300;

// Building minimum area filter (m²)
const MIN_BUILDING_AREA = 120;

// Douglas-Peucker simplification tolerance (meters)
const SIMPLIFY_TOLERANCE = 3;

// Maximum buildings to include
const MAX_BUILDINGS = 6000;

// Road width multipliers (meters)
const ROAD_WIDTHS = {
  motorway: 16,
  motorway_link: 8,
  trunk: 14,
  trunk_link: 7,
  primary: 12,
  primary_link: 6,
  secondary: 10,
  secondary_link: 5,
  tertiary: 8,
  tertiary_link: 4,
  residential: 6,
  unclassified: 6,
  service: 4,
  living_street: 5,
};

// Color palette (RGB 0-1)
const COLORS = {
  yellowBody:    [1.0, 0.784, 0.0],
  whiteUpper:    [0.961, 0.961, 0.941],
  blueStripe:    [0.0, 0.235, 0.647],
  grayRoof:      [0.706, 0.706, 0.706],
  blackTrim:     [0.118, 0.118, 0.118],
  windowTint:    [0.392, 0.471, 0.549],
  redLight:      [1.0, 0.0, 0.0],
  orangeIndicator: [1.0, 0.647, 0.0],
  chrome:        [0.784, 0.784, 0.824],
  roadGray:      [0.314, 0.314, 0.333],
  sidewalkGray:  [0.55, 0.55, 0.53],
  buildingBeige: [0.784, 0.745, 0.667],
  buildingGray:  [0.65, 0.65, 0.67],
  buildingWhite: [0.88, 0.88, 0.86],
  waterBlue:     [0.196, 0.471, 0.706],
  grassGreen:    [0.314, 0.549, 0.235],
  groundBrown:   [0.45, 0.42, 0.35],
  busStopRed:    [0.8, 0.1, 0.1],
  seatBlue:      [0.2, 0.25, 0.55],
  handrailYellow:[0.9, 0.8, 0.1],
  dashGray:      [0.25, 0.25, 0.27],
  destBlack:     [0.05, 0.05, 0.05],
  destGreen:     [0.1, 0.9, 0.1],
  white:         [1, 1, 1],
  black:         [0, 0, 0],
};

// Route 608 waypoints (lat, lon) following the actual road path
// Ma Tau Wai Estate -> Shau Kei Wan direction
const ROUTE_608_WAYPOINTS = [
  // Ma Tau Wai Estate terminus
  [22.3265, 114.1875],
  // Ma Tau Wai Road southbound
  [22.3255, 114.1878],
  [22.3240, 114.1882],
  // To Kwa Wan Road
  [22.3225, 114.1885],
  [22.3210, 114.1890],
  [22.3200, 114.1895],
  // Sung Wong Toi area / Kai Tak approach
  [22.3260, 114.1920],
  [22.3265, 114.1950],
  //承啟道 Shing Kai Road into Kai Tak
  [22.3265, 114.1980],
  [22.3262, 114.2010],
  [22.3258, 114.2040],
  // Kai Tak development area
  [22.3250, 114.2060],
  [22.3240, 114.2080],
  // Approach to Kowloon Bay
  [22.3230, 114.2095],
  [22.3220, 114.2110],
  // Kowloon Bay commercial area
  [22.3210, 114.2120],
  [22.3195, 114.2130],
  // Kwun Tong Bypass approach
  [22.3170, 114.2150],
  [22.3140, 114.2180],
  [22.3110, 114.2210],
  // Kwun Tong Bypass expressway
  [22.3080, 114.2240],
  [22.3060, 114.2270],
  // Eastern Harbour Crossing - Kowloon portal
  [22.3040, 114.2290],
  // Tunnel midpoint (under harbour)
  [22.2970, 114.2280],
  // Eastern Harbour Crossing - HK Island portal
  [22.2900, 114.2260],
  // Quarry Bay / Kornhill area
  [22.2880, 114.2240],
  [22.2870, 114.2210],
  [22.2865, 114.2180],
  // Healthy Village
  [22.2860, 114.2160],
  // Sai Wan Ho area
  [22.2840, 114.2190],
  [22.2830, 114.2210],
  [22.2820, 114.2230],
  // Shau Kei Wan approach
  [22.2800, 114.2250],
  [22.2790, 114.2270],
  // Shau Kei Wan terminus
  [22.2785, 114.2280],
];

// Bus stops with names and approximate coordinates
const BUS_STOPS_TO_SKW = [
  { name_en: "Ma Tau Wai Estate", name_zh: "馬頭圍邨", lat: 22.3265, lon: 114.1875 },
  { name_en: "To Kwa Wan Market", name_zh: "土瓜灣街市", lat: 22.3225, lon: 114.1885 },
  { name_en: "Lok Shan Road", name_zh: "落山道", lat: 22.3210, lon: 114.1890 },
  { name_en: "Ma Tau Wai Rd / KC Rd", name_zh: "馬頭圍道/九龍城道", lat: 22.3200, lon: 114.1895 },
  { name_en: "Sung Wong Toi Stn", name_zh: "宋皇臺站", lat: 22.3260, lon: 114.1920 },
  { name_en: "Tak Long Estate", name_zh: "德朗邨停車場", lat: 22.3265, lon: 114.1980 },
  { name_en: "Muk Tai Street", name_zh: "沐泰街", lat: 22.3262, lon: 114.2010 },
  { name_en: "EMSD HQ", name_zh: "機電工程署總部", lat: 22.3258, lon: 114.2040 },
  { name_en: "Kai Yip Estate", name_zh: "啟業邨", lat: 22.3230, lon: 114.2095 },
  { name_en: "Kai Tai Court", name_zh: "啟泰苑", lat: 22.3220, lon: 114.2110 },
  { name_en: "EHC Interchange", name_zh: "東隧轉車站", lat: 22.2970, lon: 114.2280 },
  { name_en: "Healthy Village", name_zh: "健康村", lat: 22.2860, lon: 114.2160 },
  { name_en: "Tai On Building", name_zh: "太安樓", lat: 22.2830, lon: 114.2210 },
  { name_en: "Hoi Man Street", name_zh: "海晏街", lat: 22.2820, lon: 114.2230 },
  { name_en: "Oi Tsz Wan Road", name_zh: "愛秩序灣道", lat: 22.2800, lon: 114.2250 },
  { name_en: "Nam Hong Street", name_zh: "南康街", lat: 22.2790, lon: 114.2270 },
  { name_en: "Shau Kei Wan", name_zh: "筲箕灣", lat: 22.2785, lon: 114.2280 },
];

const BUS_STOPS_TO_MTW = [
  { name_en: "Shau Kei Wan", name_zh: "筲箕灣", lat: 22.2785, lon: 114.2280 },
  { name_en: "San Shing Street", name_zh: "新成街", lat: 22.2790, lon: 114.2270 },
  { name_en: "Hoi Man Street", name_zh: "海晏街", lat: 22.2820, lon: 114.2230 },
  { name_en: "SWH Civic Centre", name_zh: "西灣河文娛中心", lat: 22.2830, lon: 114.2210 },
  { name_en: "Healthy Village", name_zh: "健康村", lat: 22.2860, lon: 114.2160 },
  { name_en: "EHC Interchange", name_zh: "東隧轉車站", lat: 22.2970, lon: 114.2280 },
  { name_en: "Lam Wah Street", name_zh: "臨華街", lat: 22.3220, lon: 114.2110 },
  { name_en: "Sheung Yuet Road", name_zh: "常悅道", lat: 22.3210, lon: 114.2120 },
  { name_en: "Sheung Yee Road", name_zh: "常怡道", lat: 22.3195, lon: 114.2130 },
  { name_en: "Kai Yip Estate", name_zh: "啟業邨", lat: 22.3230, lon: 114.2095 },
  { name_en: "EMSD HQ", name_zh: "機電工程署總部", lat: 22.3258, lon: 114.2040 },
  { name_en: "CLP HQ", name_zh: "中電總部", lat: 22.3262, lon: 114.2010 },
  { name_en: "Tak Long Estate", name_zh: "德朗邨停車場", lat: 22.3265, lon: 114.1980 },
  { name_en: "Sung Wong Toi Stn", name_zh: "宋皇臺站", lat: 22.3260, lon: 114.1920 },
  { name_en: "Ma Tau Wai Rd / KC Rd", name_zh: "馬頭圍道/九龍城道", lat: 22.3200, lon: 114.1895 },
  { name_en: "Lok Shan Road", name_zh: "落山道", lat: 22.3210, lon: 114.1890 },
  { name_en: "To Kwa Wan Market", name_zh: "土瓜灣街市", lat: 22.3225, lon: 114.1885 },
  { name_en: "Ma Tau Wai Estate", name_zh: "馬頭圍邨", lat: 22.3265, lon: 114.1875 },
];

// Global ID counter for Roblox referenceables
let nextRefId = 0;
function newRef() {
  return `RBX${(nextRefId++).toString(16).toUpperCase().padStart(32, '0')}`;
}

// =============================================================================
// SECTION 2: GEOMETRY PROCESSING
// =============================================================================

/** Convert lat/lon to Roblox coordinates (studs). Y is up in Roblox. */
function projectToStuds(lat, lon) {
  const x = (lon - CENTER_LON) * DEG_TO_M_LON;
  const z = -(lat - CENTER_LAT) * DEG_TO_M_LAT; // negative because Roblox Z goes south
  return { x, z };
}

/** Distance between two points in studs */
function dist2D(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
}

/** Distance from point P to line segment AB */
function pointToSegmentDist(p, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) return dist2D(p, a);
  let t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return dist2D(p, { x: a.x + t * dx, z: a.z + t * dz });
}

/** Douglas-Peucker polyline simplification */
function simplifyPolyline(points, tolerance) {
  if (points.length <= 2) return points;
  let maxDist = 0, maxIdx = 0;
  const first = points[0], last = points[points.length - 1];
  for (let i = 1; i < points.length - 1; i++) {
    const d = pointToSegmentDist(points[i], first, last);
    if (d > maxDist) { maxDist = d; maxIdx = i; }
  }
  if (maxDist > tolerance) {
    const left = simplifyPolyline(points.slice(0, maxIdx + 1), tolerance);
    const right = simplifyPolyline(points.slice(maxIdx), tolerance);
    return left.slice(0, -1).concat(right);
  }
  return [first, last];
}

/** Check if a point is within the route corridor */
function isInCorridor(point, routeStuds, buffer) {
  for (let i = 0; i < routeStuds.length - 1; i++) {
    if (pointToSegmentDist(point, routeStuds[i], routeStuds[i + 1]) <= buffer) {
      return true;
    }
  }
  return false;
}

/** Calculate polygon area from array of {x, z} points (shoelace formula) */
function polygonArea(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    area += pts[i].x * pts[j].z;
    area -= pts[j].x * pts[i].z;
  }
  return Math.abs(area) / 2;
}

/** Get centroid of a polygon */
function polygonCentroid(pts) {
  let cx = 0, cz = 0;
  for (const p of pts) { cx += p.x; cz += p.z; }
  return { x: cx / pts.length, z: cz / pts.length };
}

/** Get bounding box of a polygon, returns {minX, maxX, minZ, maxZ} */
function polygonBBox(pts) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  return { minX, maxX, minZ, maxZ };
}

/** Angle between two 2D points (radians) */
function angleBetween(a, b) {
  return Math.atan2(b.z - a.z, b.x - a.x);
}

// Project all route waypoints to studs
const routeStuds = ROUTE_608_WAYPOINTS.map(([lat, lon]) => projectToStuds(lat, lon));

// =============================================================================
// SECTION 3: OSM DATA FETCHING
// =============================================================================

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

async function overpassQuery(query) {
  console.log('  Querying Overpass API...');
  const resp = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!resp.ok) throw new Error(`Overpass API error: ${resp.status} ${resp.statusText}`);
  return resp.json();
}

async function fetchOSMData() {
  // Calculate bounding box from route waypoints with buffer
  const lats = ROUTE_608_WAYPOINTS.map(w => w[0]);
  const lons = ROUTE_608_WAYPOINTS.map(w => w[1]);
  const bufferDeg = CORRIDOR_BUFFER / 111000; // rough conversion
  const south = Math.min(...lats) - bufferDeg;
  const north = Math.max(...lats) + bufferDeg;
  const west = Math.min(...lons) - bufferDeg;
  const east = Math.max(...lons) + bufferDeg;
  const bbox = `${south},${west},${north},${east}`;

  console.log(`Bounding box: ${bbox}`);

  // Fetch roads
  console.log('Fetching roads...');
  const roadsQuery = `
    [out:json][timeout:60];
    (
      way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|residential|unclassified|service|living_street)$"](${bbox});
    );
    out body; >; out skel qt;
  `;
  const roadsData = await overpassQuery(roadsQuery);

  // Fetch buildings
  console.log('Fetching buildings...');
  const buildingsQuery = `
    [out:json][timeout:60];
    (
      way["building"](${bbox});
    );
    out body; >; out skel qt;
  `;
  const buildingsData = await overpassQuery(buildingsQuery);

  // Fetch bus stops and water/coastline
  console.log('Fetching bus stops and water...');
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
  const miscData = await overpassQuery(miscQuery);

  return { roadsData, buildingsData, miscData };
}

/** Resolve OSM way node references to coordinate arrays */
function resolveWayNodes(data) {
  const nodeMap = {};
  for (const el of data.elements) {
    if (el.type === 'node') {
      nodeMap[el.id] = { lat: el.lat, lon: el.lon };
    }
  }

  const ways = [];
  for (const el of data.elements) {
    if (el.type === 'way' && el.nodes) {
      const coords = [];
      for (const nid of el.nodes) {
        if (nodeMap[nid]) {
          coords.push(nodeMap[nid]);
        }
      }
      if (coords.length >= 2) {
        ways.push({ tags: el.tags || {}, coords });
      }
    }
  }
  return ways;
}

/** Extract nodes from OSM data */
function extractNodes(data, filter) {
  const nodes = [];
  for (const el of data.elements) {
    if (el.type === 'node' && filter(el)) {
      nodes.push(el);
    }
  }
  return nodes;
}

// =============================================================================
// SECTION 4: RBXLX XML BUILDER HELPERS
// =============================================================================

/** Add a Vector3 property */
function addVector3(props, name, x, y, z) {
  const v = props.ele(name);
  v.ele('X').txt(x.toFixed(6));
  v.ele('Y').txt(y.toFixed(6));
  v.ele('Z').txt(z.toFixed(6));
}

/** Add a Color3 property (float 0-1) */
function addColor3(props, name, r, g, b) {
  const c = props.ele(name);
  c.ele('R').txt(r.toFixed(6));
  c.ele('G').txt(g.toFixed(6));
  c.ele('B').txt(b.toFixed(6));
}

/** Add a CoordinateFrame (CFrame) property */
function addCFrame(props, name, x, y, z, r00, r01, r02, r10, r11, r12, r20, r21, r22) {
  const cf = props.ele(name);
  cf.ele('X').txt(x.toFixed(6));
  cf.ele('Y').txt(y.toFixed(6));
  cf.ele('Z').txt(z.toFixed(6));
  cf.ele('R00').txt(r00.toFixed(6));
  cf.ele('R01').txt(r01.toFixed(6));
  cf.ele('R02').txt(r02.toFixed(6));
  cf.ele('R10').txt(r10.toFixed(6));
  cf.ele('R11').txt(r11.toFixed(6));
  cf.ele('R12').txt(r12.toFixed(6));
  cf.ele('R20').txt(r20.toFixed(6));
  cf.ele('R21').txt(r21.toFixed(6));
  cf.ele('R22').txt(r22.toFixed(6));
}

/** Add a simple CFrame with position and Y rotation */
function addCFrameYRot(props, name, x, y, z, angleRad) {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  addCFrame(props, name, x, y, z, c, 0, s, 0, 1, 0, -s, 0, c);
}

/** Add a bool property */
function addBool(props, name, val) {
  props.ele('bool', { name }).txt(val ? 'true' : 'false');
}

/** Add a string property */
function addString(props, name, val) {
  props.ele('string', { name }).txt(val);
}

/** Add a float property */
function addFloat(props, name, val) {
  props.ele('float', { name }).txt(val.toFixed(6));
}

/** Add an int property */
function addInt(props, name, val) {
  props.ele('int', { name }).txt(val.toString());
}

/** Add a double property */
function addDouble(props, name, val) {
  props.ele('double', { name }).txt(val.toFixed(6));
}

/** Add a token (enum) property */
function addToken(props, name, val) {
  props.ele('token', { name }).txt(val.toString());
}

/** Add a BrickColor property */
function addBrickColor(props, name, val) {
  props.ele('int', { name }).txt(val.toString());
}

/** Add Content property (for scripts etc.) */
function addContent(props, name, val) {
  props.ele('Content', { name }).ele('url').txt(val);
}

/** Add a ProtectedString (script source) */
function addProtectedString(props, name, val) {
  props.ele('ProtectedString', { name }).txt(val);
}

/** Add Color3uint8 property */
function addColor3uint8(props, name, r, g, b) {
  // Pack as 32-bit: 0x00RRGGBB
  const val = ((r & 0xFF) << 16) | ((g & 0xFF) << 8) | (b & 0xFF);
  props.ele('Color3uint8', { name }).txt(val.toString());
}

/** Create a Part Item and return it */
function createPart(parent, opts) {
  const {
    name = 'Part',
    className = 'Part',
    size = [4, 1, 2],
    position = [0, 0, 0],
    rotation = 0, // Y rotation in radians
    color = COLORS.white,
    transparency = 0,
    anchored = true,
    canCollide = true,
    shape = 1, // 1=Block, 2=Cylinder, 0=Ball
    material = 256, // SmoothPlastic
    castShadow = true,
    ref = null,
  } = opts;

  const item = parent.ele('Item', { class: className, referent: ref || newRef() });
  const props = item.ele('Properties');
  addString(props, 'Name', name);
  addVector3(props, 'size', size[0], size[1], size[2]);
  addCFrameYRot(props, 'CFrame', position[0], position[1], position[2], rotation);
  addColor3(props, 'Color3', color[0], color[1], color[2]);
  addFloat(props, 'Transparency', transparency);
  addBool(props, 'Anchored', anchored);
  addBool(props, 'CanCollide', canCollide);
  addToken(props, 'shape', shape);
  addToken(props, 'Material', material);
  addBool(props, 'CastShadow', castShadow);

  return item;
}

/** Create a WedgePart Item */
function createWedgePart(parent, opts) {
  return createPart(parent, { ...opts, className: 'WedgePart' });
}

/** Create a Model container */
function createModel(parent, name, primaryPartRef) {
  const ref = newRef();
  const item = parent.ele('Item', { class: 'Model', referent: ref });
  const props = item.ele('Properties');
  addString(props, 'Name', name);
  if (primaryPartRef) {
    props.ele('Ref', { name: 'PrimaryPart' }).txt(primaryPartRef);
  }
  return item;
}

/** Create a Folder container */
function createFolder(parent, name) {
  const item = parent.ele('Item', { class: 'Folder', referent: newRef() });
  const props = item.ele('Properties');
  addString(props, 'Name', name);
  return item;
}

/** Create a VehicleSeat */
function createVehicleSeat(parent, opts) {
  const {
    name = 'VehicleSeat',
    size = [2, 0.5, 2],
    position = [0, 0, 0],
    rotation = 0,
    color = COLORS.dashGray,
    anchored = false,
    maxSpeed = 50,
    torque = 80000,
    turnSpeed = 1.2,
    ref = null,
  } = opts;

  const item = parent.ele('Item', { class: 'VehicleSeat', referent: ref || newRef() });
  const props = item.ele('Properties');
  addString(props, 'Name', name);
  addVector3(props, 'size', size[0], size[1], size[2]);
  addCFrameYRot(props, 'CFrame', position[0], position[1], position[2], rotation);
  addColor3(props, 'Color3', color[0], color[1], color[2]);
  addFloat(props, 'Transparency', 0);
  addBool(props, 'Anchored', anchored);
  addBool(props, 'CanCollide', true);
  addToken(props, 'shape', 1);
  addToken(props, 'Material', 256);
  addInt(props, 'MaxSpeed', maxSpeed);
  addFloat(props, 'Torque', torque);
  addFloat(props, 'TurnSpeed', turnSpeed);

  return item;
}

/** Create a Seat */
function createSeat(parent, opts) {
  const {
    name = 'Seat',
    size = [1.5, 0.5, 1.5],
    position = [0, 0, 0],
    rotation = 0,
    color = COLORS.seatBlue,
    anchored = false,
    ref = null,
  } = opts;

  const item = parent.ele('Item', { class: 'Seat', referent: ref || newRef() });
  const props = item.ele('Properties');
  addString(props, 'Name', name);
  addVector3(props, 'size', size[0], size[1], size[2]);
  addCFrameYRot(props, 'CFrame', position[0], position[1], position[2], rotation);
  addColor3(props, 'Color3', color[0], color[1], color[2]);
  addFloat(props, 'Transparency', 0);
  addBool(props, 'Anchored', anchored);
  addBool(props, 'CanCollide', true);
  addToken(props, 'shape', 1);
  addToken(props, 'Material', 256);

  return item;
}

/** Create a WeldConstraint between two parts */
function createWeld(parent, part0Ref, part1Ref) {
  const item = parent.ele('Item', { class: 'WeldConstraint', referent: newRef() });
  const props = item.ele('Properties');
  props.ele('Ref', { name: 'Part0' }).txt(part0Ref);
  props.ele('Ref', { name: 'Part1' }).txt(part1Ref);
  return item;
}

/** Create a SurfaceGui with a TextLabel on a part */
function addSurfaceText(partItem, text, face, textColor, bgColor, textSize) {
  const gui = partItem.ele('Item', { class: 'SurfaceGui', referent: newRef() });
  const gp = gui.ele('Properties');
  addString(gp, 'Name', 'SurfaceGui');
  addToken(gp, 'Face', face); // 0=Front, 1=Bottom, 2=Left, 3=Back, 4=Top, 5=Right
  addBool(gp, 'Active', false);

  const label = gui.ele('Item', { class: 'TextLabel', referent: newRef() });
  const lp = label.ele('Properties');
  addString(lp, 'Name', 'Label');
  addString(lp, 'Text', text);
  addColor3(lp, 'TextColor3', textColor[0], textColor[1], textColor[2]);
  addColor3(lp, 'BackgroundColor3', bgColor[0], bgColor[1], bgColor[2]);
  addFloat(lp, 'BackgroundTransparency', 0);
  addFloat(lp, 'TextScaled', 1);
  // UDim2 Size = {1, 0, 1, 0}
  const size = lp.ele('UDim2', { name: 'Size' });
  const xs = size.ele('XS'); xs.ele('S').txt('1'); xs.ele('O').txt('0');
  const ys = size.ele('YS'); ys.ele('S').txt('1'); ys.ele('O').txt('0');

  return gui;
}

/** Create a PointLight inside a part */
function addPointLight(partItem, color, brightness, range) {
  const light = partItem.ele('Item', { class: 'PointLight', referent: newRef() });
  const lp = light.ele('Properties');
  addColor3(lp, 'Color', color[0], color[1], color[2]);
  addFloat(lp, 'Brightness', brightness);
  addFloat(lp, 'Range', range);
  return light;
}

// =============================================================================
// SECTION 5: BUS MODEL GENERATOR — Citybus Enviro500 MMC
// =============================================================================

function generateBusModel(parent) {
  console.log('Generating Citybus Enviro500 MMC bus model...');

  // Bus dimensions (in studs/meters, 1:1 scale)
  const BUS_LENGTH = 12.8;
  const BUS_WIDTH = 2.55;
  const BUS_HEIGHT = 4.4;
  const LOWER_DECK_H = 1.0;   // floor to lower deck ceiling
  const UPPER_FLOOR_Y = 2.6;  // upper deck floor height
  const LOWER_FLOOR_Y = 0.5;  // lower deck floor height (low floor)
  const WHEEL_RADIUS = 0.5;
  const WHEEL_WIDTH = 0.35;

  // The bus faces along positive Z in its local frame
  // Position: bus center at (0, BUS_HEIGHT/2, 0)

  const primaryRef = newRef();
  const busModel = createModel(parent, 'Bus_Enviro500MMC', primaryRef);

  const partRefs = []; // collect all part refs for welding to primary

  // Helper: add a part to the bus and track its ref
  function busPart(opts) {
    const ref = newRef();
    opts.ref = ref;
    opts.anchored = false;
    const item = createPart(busModel, opts);
    partRefs.push(ref);
    return { item, ref };
  }

  function busWedge(opts) {
    const ref = newRef();
    opts.ref = ref;
    opts.anchored = false;
    opts.className = 'WedgePart';
    const item = createPart(busModel, opts);
    partRefs.push(ref);
    return { item, ref };
  }

  function busSeat(opts) {
    const ref = newRef();
    opts.ref = ref;
    opts.anchored = false;
    const item = createSeat(busModel, opts);
    partRefs.push(ref);
    return { item, ref };
  }

  // ---- PRIMARY PART (chassis/base) ----
  const chassis = busPart({
    name: 'Chassis',
    size: [BUS_WIDTH, 0.3, BUS_LENGTH],
    position: [0, 0.3, 0],
    color: COLORS.blackTrim,
    ref: primaryRef,
  });
  // Override ref since we pre-set it
  partRefs.push(primaryRef);

  // ---- LOWER BODY (yellow) ----
  // Left wall
  busPart({
    name: 'LowerBodyLeft',
    size: [0.08, 1.6, BUS_LENGTH],
    position: [-BUS_WIDTH / 2, 1.3, 0],
    color: COLORS.yellowBody,
  });
  // Right wall
  busPart({
    name: 'LowerBodyRight',
    size: [0.08, 1.6, BUS_LENGTH],
    position: [BUS_WIDTH / 2, 1.3, 0],
    color: COLORS.yellowBody,
  });
  // Front wall (lower)
  busPart({
    name: 'LowerFront',
    size: [BUS_WIDTH, 1.6, 0.08],
    position: [0, 1.3, BUS_LENGTH / 2],
    color: COLORS.whiteUpper,
  });
  // Rear wall (lower)
  busPart({
    name: 'LowerRear',
    size: [BUS_WIDTH, 1.6, 0.08],
    position: [0, 1.3, -BUS_LENGTH / 2],
    color: COLORS.yellowBody,
  });
  // Lower floor
  busPart({
    name: 'LowerFloor',
    size: [BUS_WIDTH - 0.16, 0.1, BUS_LENGTH - 0.16],
    position: [0, 0.5, 0],
    color: COLORS.dashGray,
  });

  // ---- BLUE STRIPE ----
  busPart({
    name: 'BlueStripeLeft',
    size: [0.02, 0.15, BUS_LENGTH + 0.04],
    position: [-BUS_WIDTH / 2 - 0.01, 2.15, 0],
    color: COLORS.blueStripe,
  });
  busPart({
    name: 'BlueStripeRight',
    size: [0.02, 0.15, BUS_LENGTH + 0.04],
    position: [BUS_WIDTH / 2 + 0.01, 2.15, 0],
    color: COLORS.blueStripe,
  });

  // ---- UPPER BODY (white/cream) ----
  busPart({
    name: 'UpperBodyLeft',
    size: [0.08, 1.7, BUS_LENGTH],
    position: [-BUS_WIDTH / 2, 3.15, 0],
    color: COLORS.whiteUpper,
  });
  busPart({
    name: 'UpperBodyRight',
    size: [0.08, 1.7, BUS_LENGTH],
    position: [BUS_WIDTH / 2, 3.15, 0],
    color: COLORS.whiteUpper,
  });
  // Front wall (upper)
  busPart({
    name: 'UpperFront',
    size: [BUS_WIDTH, 1.7, 0.08],
    position: [0, 3.15, BUS_LENGTH / 2],
    color: COLORS.whiteUpper,
  });
  // Rear wall (upper)
  busPart({
    name: 'UpperRear',
    size: [BUS_WIDTH, 1.7, 0.08],
    position: [0, 3.15, -BUS_LENGTH / 2],
    color: COLORS.whiteUpper,
  });
  // Upper deck floor (also lower deck ceiling)
  busPart({
    name: 'UpperFloor',
    size: [BUS_WIDTH - 0.16, 0.12, BUS_LENGTH - 0.16],
    position: [0, 2.3, 0],
    color: COLORS.dashGray,
  });

  // ---- ROOF ----
  busPart({
    name: 'Roof',
    size: [BUS_WIDTH, 0.1, BUS_LENGTH],
    position: [0, 4.05, 0],
    color: COLORS.grayRoof,
  });

  // ---- A/C UNITS ON ROOF ----
  for (let i = -1; i <= 1; i++) {
    busPart({
      name: `AC_Unit_${i + 2}`,
      size: [1.8, 0.25, 2.5],
      position: [0, 4.27, i * 3.5],
      color: COLORS.grayRoof,
    });
  }

  // ---- DESTINATION BOARD (front, above windshield) ----
  const destBoard = busPart({
    name: 'DestinationBoard',
    size: [2.2, 0.5, 0.06],
    position: [0, 3.9, BUS_LENGTH / 2 + 0.04],
    color: COLORS.destBlack,
  });
  addSurfaceText(destBoard.item, '608 筲箕灣\nShau Kei Wan', 0, COLORS.destGreen, COLORS.destBlack, 24);

  // ---- ROUTE NUMBER (rear) ----
  const rearBoard = busPart({
    name: 'RearRouteBoard',
    size: [1.0, 0.4, 0.06],
    position: [0, 3.9, -BUS_LENGTH / 2 - 0.04],
    color: COLORS.destBlack,
  });
  addSurfaceText(rearBoard.item, '608', 3, COLORS.destGreen, COLORS.destBlack, 36);

  // ---- WINDSHIELD (lower deck) ----
  busPart({
    name: 'WindshieldLower',
    size: [BUS_WIDTH - 0.3, 1.2, 0.04],
    position: [0, 1.5, BUS_LENGTH / 2 + 0.04],
    color: COLORS.windowTint,
    transparency: 0.5,
  });

  // ---- WINDSHIELD (upper deck - panoramic) ----
  busPart({
    name: 'WindshieldUpper',
    size: [BUS_WIDTH - 0.2, 1.3, 0.04],
    position: [0, 3.2, BUS_LENGTH / 2 + 0.04],
    color: COLORS.windowTint,
    transparency: 0.5,
  });

  // ---- REAR WINDOW (upper) ----
  busPart({
    name: 'RearWindowUpper',
    size: [BUS_WIDTH - 0.4, 0.8, 0.04],
    position: [0, 3.3, -BUS_LENGTH / 2 - 0.04],
    color: COLORS.windowTint,
    transparency: 0.5,
  });

  // ---- ENGINE GRILLE (rear, lower) ----
  busPart({
    name: 'EngineGrille',
    size: [BUS_WIDTH - 0.2, 0.8, 0.06],
    position: [0, 0.9, -BUS_LENGTH / 2 - 0.04],
    color: COLORS.blackTrim,
  });

  // ---- SIDE WINDOWS ----
  const windowH = 0.8;
  const windowSpacing = 1.3;
  const numWindows = 8;

  for (let deck = 0; deck < 2; deck++) {
    const baseY = deck === 0 ? 1.5 : 3.2;
    const wH = deck === 0 ? 0.7 : 0.8;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < numWindows; i++) {
        const zPos = -BUS_LENGTH / 2 + 1.5 + i * windowSpacing;
        busPart({
          name: `Window_D${deck}_S${side > 0 ? 'R' : 'L'}_${i}`,
          size: [0.04, wH, 1.0],
          position: [side * (BUS_WIDTH / 2 + 0.02), baseY, zPos],
          color: COLORS.windowTint,
          transparency: 0.5,
          canCollide: false,
        });
      }
    }
  }

  // ---- HEADLIGHTS ----
  for (let side = -1; side <= 1; side += 2) {
    const hl = busPart({
      name: `Headlight_${side > 0 ? 'R' : 'L'}`,
      size: [0.4, 0.25, 0.06],
      position: [side * 0.9, 0.8, BUS_LENGTH / 2 + 0.04],
      color: COLORS.white,
      transparency: 0.1,
    });
    addPointLight(hl.item, COLORS.white, 1, 40);
  }

  // ---- TAILLIGHTS ----
  for (let side = -1; side <= 1; side += 2) {
    busPart({
      name: `Taillight_${side > 0 ? 'R' : 'L'}`,
      size: [0.3, 0.2, 0.06],
      position: [side * 0.9, 0.8, -BUS_LENGTH / 2 - 0.04],
      color: COLORS.redLight,
      transparency: 0.1,
    });
  }

  // ---- INDICATORS ----
  for (let side = -1; side <= 1; side += 2) {
    busPart({
      name: `Indicator_F_${side > 0 ? 'R' : 'L'}`,
      size: [0.25, 0.12, 0.06],
      position: [side * 1.15, 0.7, BUS_LENGTH / 2 + 0.04],
      color: COLORS.orangeIndicator,
      transparency: 0.2,
    });
    busPart({
      name: `Indicator_R_${side > 0 ? 'R' : 'L'}`,
      size: [0.25, 0.12, 0.06],
      position: [side * 1.15, 0.7, -BUS_LENGTH / 2 - 0.04],
      color: COLORS.orangeIndicator,
      transparency: 0.2,
    });
  }

  // ---- SIDE MIRRORS ----
  for (let side = -1; side <= 1; side += 2) {
    // Mirror arm
    busPart({
      name: `MirrorArm_${side > 0 ? 'R' : 'L'}`,
      size: [0.4, 0.05, 0.05],
      position: [side * (BUS_WIDTH / 2 + 0.2), 2.0, BUS_LENGTH / 2 - 0.3],
      color: COLORS.blackTrim,
    });
    // Mirror face
    busPart({
      name: `Mirror_${side > 0 ? 'R' : 'L'}`,
      size: [0.02, 0.25, 0.2],
      position: [side * (BUS_WIDTH / 2 + 0.4), 2.0, BUS_LENGTH / 2 - 0.3],
      color: COLORS.chrome,
    });
  }

  // ---- FRONT BUMPER ----
  busPart({
    name: 'FrontBumper',
    size: [BUS_WIDTH + 0.1, 0.2, 0.15],
    position: [0, 0.35, BUS_LENGTH / 2 + 0.05],
    color: COLORS.chrome,
  });

  // ---- REAR BUMPER ----
  busPart({
    name: 'RearBumper',
    size: [BUS_WIDTH + 0.1, 0.2, 0.15],
    position: [0, 0.35, -BUS_LENGTH / 2 - 0.05],
    color: COLORS.chrome,
  });

  // ---- WHEELS (3 axles) ----
  // Front axle: 2 single wheels
  // Middle axle: 2 double wheels
  // Rear axle: 2 double wheels
  const axlePositions = [
    { z: BUS_LENGTH / 2 - 1.5, double: false },   // front
    { z: -BUS_LENGTH / 2 + 3.0, double: true },    // middle
    { z: -BUS_LENGTH / 2 + 1.0, double: true },    // rear
  ];

  for (const axle of axlePositions) {
    for (let side = -1; side <= 1; side += 2) {
      const wheelX = side * (BUS_WIDTH / 2 - 0.15);
      busPart({
        name: `Wheel_${axle.z > 0 ? 'F' : 'R'}_${side > 0 ? 'R' : 'L'}`,
        size: [WHEEL_WIDTH, WHEEL_RADIUS * 2, WHEEL_RADIUS * 2],
        position: [wheelX, WHEEL_RADIUS, axle.z],
        color: COLORS.blackTrim,
        shape: 2, // Cylinder
      });
      // Wheel arch (cosmetic cover)
      busPart({
        name: `WheelArch_${axle.z > 0 ? 'F' : 'R'}_${side > 0 ? 'R' : 'L'}`,
        size: [0.1, WHEEL_RADIUS * 2 + 0.2, WHEEL_RADIUS * 2 + 0.3],
        position: [side * (BUS_WIDTH / 2 - 0.01), WHEEL_RADIUS + 0.1, axle.z],
        color: COLORS.yellowBody,
      });
    }
  }

  // ---- INTERIOR: DRIVER AREA ----
  const driverSeatRef = newRef();
  const driverSeat = createVehicleSeat(busModel, {
    name: 'DriverSeat',
    size: [1.2, 0.4, 1.2],
    position: [-0.6, 0.9, BUS_LENGTH / 2 - 1.5],
    color: COLORS.dashGray,
    maxSpeed: 50,
    torque: 80000,
    turnSpeed: 1.2,
    ref: driverSeatRef,
  });
  partRefs.push(driverSeatRef);

  // Dashboard
  busPart({
    name: 'Dashboard',
    size: [BUS_WIDTH - 0.5, 0.8, 0.5],
    position: [0, 1.0, BUS_LENGTH / 2 - 0.5],
    color: COLORS.dashGray,
  });

  // Steering wheel (simplified as a small cylinder)
  busPart({
    name: 'SteeringWheel',
    size: [0.5, 0.5, 0.08],
    position: [-0.6, 1.5, BUS_LENGTH / 2 - 0.8],
    color: COLORS.blackTrim,
    shape: 2,
  });

  // Driver partition
  busPart({
    name: 'DriverPartition',
    size: [0.08, 1.5, 0.8],
    position: [0.1, 1.3, BUS_LENGTH / 2 - 1.2],
    color: COLORS.windowTint,
    transparency: 0.4,
  });

  // ---- INTERIOR: LOWER DECK SEATS ----
  const seatRows = 6;
  for (let row = 0; row < seatRows; row++) {
    const zPos = BUS_LENGTH / 2 - 3.5 - row * 1.4;
    // Left pair
    busSeat({
      name: `LowerSeat_L_${row}`,
      size: [1.0, 0.4, 0.8],
      position: [-0.7, 0.9, zPos],
      color: COLORS.seatBlue,
    });
    // Seat back left
    busPart({
      name: `LowerSeatBack_L_${row}`,
      size: [1.0, 0.6, 0.1],
      position: [-0.7, 1.3, zPos - 0.35],
      color: COLORS.seatBlue,
      canCollide: false,
    });
    // Right pair
    busSeat({
      name: `LowerSeat_R_${row}`,
      size: [1.0, 0.4, 0.8],
      position: [0.7, 0.9, zPos],
      color: COLORS.seatBlue,
    });
    busPart({
      name: `LowerSeatBack_R_${row}`,
      size: [1.0, 0.6, 0.1],
      position: [0.7, 1.3, zPos - 0.35],
      color: COLORS.seatBlue,
      canCollide: false,
    });
  }

  // ---- INTERIOR: STAIRCASE ----
  const stairX = 0.8;
  const stairStartZ = -BUS_LENGTH / 2 + 1.5;
  const stairSteps = 6;
  const stepHeight = (UPPER_FLOOR_Y - LOWER_FLOOR_Y) / stairSteps;
  for (let s = 0; s < stairSteps; s++) {
    busPart({
      name: `Stair_${s}`,
      size: [0.8, stepHeight * 0.9, 0.5],
      position: [stairX, LOWER_FLOOR_Y + stepHeight * (s + 0.5), stairStartZ + s * 0.5],
      color: COLORS.dashGray,
    });
  }

  // ---- HANDRAILS (lower deck) ----
  for (let side = -1; side <= 1; side += 2) {
    busPart({
      name: `Handrail_Lower_${side > 0 ? 'R' : 'L'}`,
      size: [0.04, 1.5, 0.04],
      position: [side * 0.15, 1.5, BUS_LENGTH / 2 - 2.5],
      color: COLORS.handrailYellow,
      canCollide: false,
      shape: 2,
    });
  }
  // Horizontal rail
  busPart({
    name: 'Handrail_Lower_Top',
    size: [0.04, 0.04, BUS_LENGTH - 4],
    position: [0, 2.15, -1],
    color: COLORS.handrailYellow,
    canCollide: false,
    shape: 2,
  });

  // ---- INTERIOR: UPPER DECK SEATS ----
  const upperSeatRows = 10;
  for (let row = 0; row < upperSeatRows; row++) {
    const zPos = BUS_LENGTH / 2 - 1.2 - row * 1.1;
    // Left pair
    busSeat({
      name: `UpperSeat_L_${row}`,
      size: [1.0, 0.4, 0.7],
      position: [-0.7, UPPER_FLOOR_Y + 0.4, zPos],
      color: COLORS.seatBlue,
    });
    busPart({
      name: `UpperSeatBack_L_${row}`,
      size: [1.0, 0.5, 0.08],
      position: [-0.7, UPPER_FLOOR_Y + 0.7, zPos - 0.3],
      color: COLORS.seatBlue,
      canCollide: false,
    });
    // Right pair
    busSeat({
      name: `UpperSeat_R_${row}`,
      size: [1.0, 0.4, 0.7],
      position: [0.7, UPPER_FLOOR_Y + 0.4, zPos],
      color: COLORS.seatBlue,
    });
    busPart({
      name: `UpperSeatBack_R_${row}`,
      size: [1.0, 0.5, 0.08],
      position: [0.7, UPPER_FLOOR_Y + 0.7, zPos - 0.3],
      color: COLORS.seatBlue,
      canCollide: false,
    });
  }

  // ---- HANDRAILS (upper deck) ----
  busPart({
    name: 'Handrail_Upper_Top',
    size: [0.04, 0.04, BUS_LENGTH - 2],
    position: [0, 3.85, 0],
    color: COLORS.handrailYellow,
    canCollide: false,
    shape: 2,
  });

  // ---- DOOR FRAMES (left side — HK drives on left, doors on left) ----
  // Front door
  busPart({
    name: 'FrontDoorFrame_Top',
    size: [0.08, 0.1, 1.2],
    position: [-BUS_WIDTH / 2, 2.1, BUS_LENGTH / 2 - 1.0],
    color: COLORS.yellowBody,
  });
  // Centre door
  busPart({
    name: 'CentreDoorFrame_Top',
    size: [0.08, 0.1, 1.2],
    position: [-BUS_WIDTH / 2, 2.1, 0],
    color: COLORS.yellowBody,
  });

  // ---- CITYBUS BRANDING (side text panels) ----
  // We'll add a subtle panel on each side for the Citybus logo area
  for (let side = -1; side <= 1; side += 2) {
    const brandPanel = busPart({
      name: `BrandPanel_${side > 0 ? 'R' : 'L'}`,
      size: [0.02, 0.4, 2.0],
      position: [side * (BUS_WIDTH / 2 + 0.01), 1.8, 2.0],
      color: COLORS.whiteUpper,
      canCollide: false,
    });
    addSurfaceText(brandPanel.item, 'Citybus 城巴', side > 0 ? 5 : 2, COLORS.blueStripe, COLORS.whiteUpper, 28);
  }

  // ---- WELD ALL PARTS TO PRIMARY ----
  console.log(`[BusBuilder] Welding ${allParts.length} parts to PrimaryPart...`);
  for (const p of allParts) {
    if (p !== chassis) {
      weldTo(chassis, p);
    }
  }

  // Set PrimaryPart
  busModel.primaryPart = chassis;

  return busModel;
}
  console.log('Generating map from OSM data...');

  const { roadsData, buildingsData, miscData } = osmData;

  const mapFolder = createFolder(workspace, 'Map');
  let totalParts = 0;

  // ---- GROUND PLANE ----
  console.log('  Creating ground plane...');
  const groundFolder = createFolder(mapFolder, 'Ground');
  // Calculate extent from route
  const allX = routeStuds.map(p => p.x);
  const allZ = routeStuds.map(p => p.z);
  const mapMinX = Math.min(...allX) - CORRIDOR_BUFFER;
  const mapMaxX = Math.max(...allX) + CORRIDOR_BUFFER;
  const mapMinZ = Math.min(...allZ) - CORRIDOR_BUFFER;
  const mapMaxZ = Math.max(...allZ) + CORRIDOR_BUFFER;
  const mapCenterX = (mapMinX + mapMaxX) / 2;
  const mapCenterZ = (mapMinZ + mapMaxZ) / 2;
  const mapWidth = mapMaxX - mapMinX;
  const mapDepth = mapMaxZ - mapMinZ;

  createPart(groundFolder, {
    name: 'GroundPlane',
    size: [mapWidth + 200, 1, mapDepth + 200],
    position: [mapCenterX, -0.5, mapCenterZ],
    color: COLORS.groundBrown,
    material: 288, // Grass
  });
  totalParts++;

  // ---- ROADS ----
  console.log('  Processing roads...');
  const roadsFolder = createFolder(mapFolder, 'Roads');
  const roads = resolveWayNodes(roadsData);
  let roadPartCount = 0;

  const useOSMRoads = roads.length > 0;

  if (useOSMRoads) {
    // === OSM-based roads ===
    for (const road of roads) {
      const highway = road.tags.highway || 'residential';
      const width = ROAD_WIDTHS[highway] || 6;
      let pts = road.coords.map(c => projectToStuds(c.lat, c.lon));
      const anyInCorridor = pts.some(p => isInCorridor(p, routeStuds, CORRIDOR_BUFFER));
      if (!anyInCorridor) continue;
      pts = simplifyPolyline(pts, SIMPLIFY_TOLERANCE);
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const mx = (a.x + b.x) / 2;
        const mz = (a.z + b.z) / 2;
        const len = dist2D(a, b);
        if (len < 0.5) continue;
        const angle = angleBetween(a, b);
        createPart(roadsFolder, {
          name: `Road_${roadPartCount}`,
          size: [width, 0.15, len],
          position: [mx, 0.075, mz],
          rotation: -angle + Math.PI / 2,
          color: COLORS.roadGray,
          material: 816,
          castShadow: false,
        });
        roadPartCount++;
      }
    }
  } else {
    // === Procedural roads from route waypoints ===
    console.log('  Using procedural road generation...');

    // Seeded pseudo-random for deterministic output
    let _seed = 608;
    function seededRandom() {
      _seed = (_seed * 16807 + 0) % 2147483647;
      return (_seed & 0x7FFFFFFF) / 2147483647;
    }

    // Main route road segments (dual carriageway: 2 lanes each side + median)
    const mainRoadWidth = 14; // meters — trunk road width
    const sidewalkWidth = 3;
    const sidewalkOffset = mainRoadWidth / 2 + sidewalkWidth / 2 + 0.5;

    for (let i = 0; i < routeStuds.length - 1; i++) {
      const a = routeStuds[i];
      const b = routeStuds[i + 1];
      const mx = (a.x + b.x) / 2;
      const mz = (a.z + b.z) / 2;
      const len = dist2D(a, b);
      if (len < 0.5) continue;
      const angle = angleBetween(a, b);
      const rot = -angle + Math.PI / 2;

      // Skip tunnel section (waypoints 22-24 are undersea)
      const latA = ROUTE_608_WAYPOINTS[i][0];
      const latB = ROUTE_608_WAYPOINTS[i + 1][0];
      const isTunnel = (latA < 22.306 && latA > 22.288) && (latB < 22.306 && latB > 22.288)
        && ROUTE_608_WAYPOINTS[i][1] > 114.224;
      if (isTunnel) continue;

      // Main road surface
      createPart(roadsFolder, {
        name: `MainRoad_${roadPartCount}`,
        size: [mainRoadWidth, 0.15, len + 0.5],
        position: [mx, 0.075, mz],
        rotation: rot,
        color: COLORS.roadGray,
        material: 816,
        castShadow: false,
      });
      roadPartCount++;

      // Center lane divider (median strip)
      createPart(roadsFolder, {
        name: `Median_${roadPartCount}`,
        size: [0.3, 0.2, len + 0.3],
        position: [mx, 0.1, mz],
        rotation: rot,
        color: [0.9, 0.85, 0.2], // yellow line
        material: 816,
        castShadow: false,
      });
      roadPartCount++;

      // Lane dashes (white) — left side
      const perpX = -Math.sin(angle);
      const perpZ = Math.cos(angle);
      for (const laneOff of [-3.5, 3.5]) {
        const dashSpacing = 8;
        const dashLen = 3;
        const numDashes = Math.floor(len / dashSpacing);
        for (let d = 0; d < numDashes; d++) {
          const t = (d + 0.5) / numDashes;
          const dx = a.x + (b.x - a.x) * t + perpX * laneOff;
          const dz = a.z + (b.z - a.z) * t + perpZ * laneOff;
          createPart(roadsFolder, {
            name: `Dash_${roadPartCount}`,
            size: [0.15, 0.16, dashLen],
            position: [dx, 0.08, dz],
            rotation: rot,
            color: COLORS.white,
            material: 816,
            castShadow: false,
            canCollide: false,
          });
          roadPartCount++;
        }
      }

      // Sidewalks on both sides
      for (const side of [-1, 1]) {
        const swX = mx + perpX * sidewalkOffset * side;
        const swZ = mz + perpZ * sidewalkOffset * side;
        createPart(roadsFolder, {
          name: `Sidewalk_${roadPartCount}`,
          size: [sidewalkWidth, 0.25, len + 0.5],
          position: [swX, 0.125, swZ],
          rotation: rot,
          color: COLORS.sidewalkGray,
          material: 816,
          castShadow: false,
        });
        roadPartCount++;

        // Curb
        createPart(roadsFolder, {
          name: `Curb_${roadPartCount}`,
          size: [0.2, 0.3, len + 0.5],
          position: [
            mx + perpX * (mainRoadWidth / 2 + 0.1) * side,
            0.15,
            mz + perpZ * (mainRoadWidth / 2 + 0.1) * side,
          ],
          rotation: rot,
          color: COLORS.sidewalkGray,
          material: 816,
          castShadow: false,
        });
        roadPartCount++;
      }
    }

    // Cross streets / side roads at regular intervals
    const crossStreetInterval = 120; // meters apart
    let accumulatedDist = 0;
    for (let i = 0; i < routeStuds.length - 1; i++) {
      const a = routeStuds[i];
      const b = routeStuds[i + 1];
      const segLen = dist2D(a, b);
      accumulatedDist += segLen;

      // Skip tunnel area
      const latA = ROUTE_608_WAYPOINTS[i][0];
      if (latA < 22.306 && latA > 22.288 && ROUTE_608_WAYPOINTS[i][1] > 114.224) continue;

      if (accumulatedDist >= crossStreetInterval) {
        accumulatedDist -= crossStreetInterval;

        const angle = angleBetween(a, b);
        const perpX = -Math.sin(angle);
        const perpZ = Math.cos(angle);

        // Cross street perpendicular to the main road
        const crossLen = 40 + seededRandom() * 80; // 40-120m side streets
        const crossWidth = 6 + seededRandom() * 4; // 6-10m

        for (const side of [-1, 1]) {
          const cx = b.x + perpX * (mainRoadWidth / 2 + crossLen / 2) * side;
          const cz = b.z + perpZ * (mainRoadWidth / 2 + crossLen / 2) * side;

          createPart(roadsFolder, {
            name: `CrossStreet_${roadPartCount}`,
            size: [crossLen, 0.15, crossWidth],
            position: [cx, 0.075, cz],
            rotation: -angle + Math.PI / 2,
            color: COLORS.roadGray,
            material: 816,
            castShadow: false,
          });
          roadPartCount++;
        }
      }
    }
  }
  totalParts += roadPartCount;
  console.log(`  Roads: ${roadPartCount} parts (${useOSMRoads ? 'OSM' : 'procedural'})`);

  // ---- BUILDINGS ----
  console.log('  Processing buildings...');
  const buildingsFolder = createFolder(mapFolder, 'Buildings');
  const buildings = resolveWayNodes(buildingsData);
  let buildingPartCount = 0;

  // Building color rotation for variety
  const buildingColors = [
    COLORS.buildingBeige, COLORS.buildingGray, COLORS.buildingWhite,
    [0.75, 0.72, 0.68], [0.7, 0.73, 0.75], [0.82, 0.8, 0.76],
  ];

  const useOSMBuildings = buildings.length > 0;

  if (useOSMBuildings) {
    // === OSM-based buildings ===
    for (const bldg of buildings) {
      if (buildingPartCount >= MAX_BUILDINGS) break;
      const pts = bldg.coords.map(c => projectToStuds(c.lat, c.lon));
      const centroid = polygonCentroid(pts);
      if (!isInCorridor(centroid, routeStuds, CORRIDOR_BUFFER)) continue;
      const area = polygonArea(pts);
      if (area < MIN_BUILDING_AREA) continue;
      const bbox = polygonBBox(pts);
      const bWidth = bbox.maxX - bbox.minX;
      const bDepth = bbox.maxZ - bbox.minZ;
      let height = 30;
      if (bldg.tags.height) {
        height = parseFloat(bldg.tags.height) || 30;
      } else if (bldg.tags['building:levels']) {
        height = parseFloat(bldg.tags['building:levels']) * 3.2 || 30;
      } else {
        height = 20 + Math.min(area / 50, 150) + Math.random() * 30;
      }
      height = Math.min(height, 250);
      height = Math.max(height, 5);
      const color = buildingColors[buildingPartCount % buildingColors.length];
      createPart(buildingsFolder, {
        name: `Building_${buildingPartCount}`,
        size: [Math.max(bWidth, 2), height, Math.max(bDepth, 2)],
        position: [centroid.x, height / 2, centroid.z],
        color,
        material: 816,
      });
      buildingPartCount++;
    }
  } else {
    // === Procedural buildings from route waypoints ===
    console.log('  Using procedural building generation...');

    // Seeded pseudo-random for deterministic output
    let _bldgSeed = 2024;
    function bldgRandom() {
      _bldgSeed = (_bldgSeed * 16807 + 0) % 2147483647;
      return (_bldgSeed & 0x7FFFFFFF) / 2147483647;
    }

    // Define district types along the route for height variety
    // Each waypoint gets a character: residential, commercial, industrial, public housing
    const districtTypes = [
      'residential', 'residential', 'residential',   // Ma Tau Wai area (0-2)
      'residential', 'residential', 'residential',   // To Kwa Wan (3-5)
      'mixed', 'mixed',                               // Sung Wong Toi / Kai Tak transition (6-7)
      'newdev', 'newdev', 'newdev',                   // Kai Tak new development (8-10)
      'newdev', 'industrial',                          // Kai Tak / Kowloon Bay (11-12)
      'industrial', 'commercial',                      // Kowloon Bay (13-14)
      'commercial', 'commercial',                      // Kowloon Bay / Kwun Tong (15-16)
      'highway', 'highway', 'highway',                // Kwun Tong Bypass (17-19)
      'highway', 'highway',                            // EHC approach (20-21)
      'tunnel', 'tunnel', 'tunnel',                    // EHC tunnel (22-24)
      'residential', 'residential',                    // Quarry Bay (25-26)
      'residential', 'residential',                    // Healthy Village area (27-28)
      'mixed', 'mixed',                                // Sai Wan Ho (29-30)
      'residential', 'residential',                    // Shau Kei Wan approach (31-32)
      'residential',                                   // Shau Kei Wan terminus (33/34)
    ];

    const heightRanges = {
      residential:  { min: 25, max: 80, floors: '8-25' },
      commercial:   { min: 40, max: 150, floors: '12-45' },
      industrial:   { min: 15, max: 50, floors: '5-15' },
      mixed:        { min: 20, max: 100, floors: '6-30' },
      newdev:       { min: 60, max: 180, floors: '20-55' },
      highway:      { min: 15, max: 60, floors: '5-18' },
      tunnel:       null, // no buildings
    };

    const buildingSpacing = 25; // meters between building centers along the route
    const minSetback = 15; // meters from road center to nearest building edge
    const maxSetback = 80; // meters from road center to farthest building

    for (let i = 0; i < routeStuds.length - 1; i++) {
      const a = routeStuds[i];
      const b = routeStuds[i + 1];
      const segLen = dist2D(a, b);
      const angle = angleBetween(a, b);
      const perpX = -Math.sin(angle);
      const perpZ = Math.cos(angle);

      const district = districtTypes[Math.min(i, districtTypes.length - 1)];
      if (district === 'tunnel') continue;
      const hRange = heightRanges[district];
      if (!hRange) continue;

      const numAlongSegment = Math.max(1, Math.floor(segLen / buildingSpacing));

      for (let s = 0; s < numAlongSegment; s++) {
        const t = (s + 0.5) / numAlongSegment;
        const baseX = a.x + (b.x - a.x) * t;
        const baseZ = a.z + (b.z - a.z) * t;

        // Buildings on both sides of the road
        for (const side of [-1, 1]) {
          // First row of buildings (close to road)
          const setback1 = minSetback + bldgRandom() * 15;
          const bWidth1 = 12 + bldgRandom() * 25;
          const bDepth1 = 12 + bldgRandom() * 20;
          const height1 = hRange.min + bldgRandom() * (hRange.max - hRange.min);

          const bx1 = baseX + perpX * setback1 * side;
          const bz1 = baseZ + perpZ * setback1 * side;

          const color1 = buildingColors[buildingPartCount % buildingColors.length];
          createPart(buildingsFolder, {
            name: `Building_${buildingPartCount}`,
            size: [bWidth1, height1, bDepth1],
            position: [bx1, height1 / 2, bz1],
            color: color1,
            material: 816,
          });
          buildingPartCount++;

          // Add windows to taller buildings (decorative dark strips)
          if (height1 > 30 && bldgRandom() > 0.3) {
            const winRows = Math.floor(height1 / 3.5);
            const winStripHeight = Math.min(winRows * 3.5, height1 - 2);
            // Window strip on the road-facing side
            const winOffX = bx1 - perpX * side * (bDepth1 / 2 - 0.05);
            const winOffZ = bz1 - perpZ * side * (bDepth1 / 2 - 0.05);
            createPart(buildingsFolder, {
              name: `Windows_${buildingPartCount}`,
              size: [bWidth1 * 0.85, winStripHeight, 0.1],
              position: [winOffX, height1 / 2, winOffZ],
              rotation: -angle + Math.PI / 2,
              color: COLORS.windowTint,
              transparency: 0.3,
              material: 272, // Glass
              canCollide: false,
              castShadow: false,
            });
            buildingPartCount++;
          }

          // Second row (farther from road, 50% chance)
          if (bldgRandom() > 0.5) {
            const setback2 = setback1 + bDepth1 / 2 + 8 + bldgRandom() * 20;
            if (setback2 < maxSetback) {
              const bWidth2 = 10 + bldgRandom() * 30;
              const bDepth2 = 10 + bldgRandom() * 25;
              const height2 = hRange.min + bldgRandom() * (hRange.max - hRange.min) * 0.8;

              const bx2 = baseX + perpX * setback2 * side;
              const bz2 = baseZ + perpZ * setback2 * side;

              const color2 = buildingColors[buildingPartCount % buildingColors.length];
              createPart(buildingsFolder, {
                name: `Building_${buildingPartCount}`,
                size: [bWidth2, height2, bDepth2],
                position: [bx2, height2 / 2, bz2],
                color: color2,
                material: 816,
              });
              buildingPartCount++;
            }
          }

          // Occasional third row for dense areas
          if ((district === 'residential' || district === 'mixed') && bldgRandom() > 0.7) {
            const setback3 = 60 + bldgRandom() * 30;
            if (setback3 < maxSetback + 20) {
              const bWidth3 = 15 + bldgRandom() * 20;
              const bDepth3 = 15 + bldgRandom() * 15;
              const height3 = hRange.min * 0.8 + bldgRandom() * (hRange.max - hRange.min) * 0.6;

              const bx3 = baseX + perpX * setback3 * side;
              const bz3 = baseZ + perpZ * setback3 * side;

              createPart(buildingsFolder, {
                name: `Building_${buildingPartCount}`,
                size: [bWidth3, height3, bDepth3],
                position: [bx3, height3 / 2, bz3],
                color: buildingColors[buildingPartCount % buildingColors.length],
                material: 816,
              });
              buildingPartCount++;
            }
          }
        }
      }
    }

    // Add some landmark-like taller buildings at key points
    const landmarks = [
      { name: 'Kai Tak Tower', idx: 9, height: 180, w: 30, d: 30 },
      { name: 'KB Commercial', idx: 15, height: 120, w: 25, d: 25 },
      { name: 'Quarry Bay Tower', idx: 26, height: 140, w: 28, d: 22 },
      { name: 'SWH Tower', idx: 30, height: 100, w: 20, d: 20 },
    ];
    for (const lm of landmarks) {
      if (lm.idx >= routeStuds.length) continue;
      const p = routeStuds[lm.idx];
      const angle = lm.idx < routeStuds.length - 1
        ? Math.atan2(routeStuds[lm.idx + 1][2] - p[2], routeStuds[lm.idx + 1][0] - p[0])
        : Math.atan2(p[2] - routeStuds[lm.idx - 1][2], p[0] - routeStuds[lm.idx - 1][0]);
      const perpX = -Math.sin(angle);
      const perpZ = Math.cos(angle);
      const landmarkOffset = 80;

      createPart(buildingsFolder, {
        name: lm.name,
        size: [lm.w, lm.height, lm.d],
        position: [p[0] + perpX * landmarkOffset, lm.height / 2, p[2] + perpZ * landmarkOffset],
        color: [200, 200, 210],
        material: 816,
      });
      buildingPartCount++;
    }

    console.log(`Created ${buildingPartCount} building parts`);
  }
  totalParts += buildingPartCount;
  console.log(`  Buildings: ${buildingPartCount} parts (${useOSMBuildings ? 'OSM' : 'procedural'})`);

  // ---- BUS STOP MARKERS ----
  console.log('  Creating bus stop markers...');
  const stopsFolder = createFolder(mapFolder, 'BusStops');
  let stopPartCount = 0;

  const allStops = [...BUS_STOPS_TO_SKW, ...BUS_STOPS_TO_MTW];
  const seenStops = new Set();

  for (const stop of allStops) {
    const key = `${stop.lat.toFixed(4)}_${stop.lon.toFixed(4)}`;
    if (seenStops.has(key)) continue;
    seenStops.add(key);

    const pos = projectToStuds(stop.lat, stop.lon);

    // Pole
    createPart(stopsFolder, {
      name: `StopPole_${stop.name_en}`,
      size: [0.15, 3.0, 0.15],
      position: [pos.x + 3, 1.5, pos.z],
      color: COLORS.chrome,
      shape: 2,
    });
    stopPartCount++;

    // Sign board
    const signPart = createPart(stopsFolder, {
      name: `StopSign_${stop.name_en}`,
      size: [1.2, 0.6, 0.08],
      position: [pos.x + 3, 2.8, pos.z],
      color: COLORS.busStopRed,
      material: 816,
    });
    stopPartCount++;

    // Add SurfaceGui for stop name
    addSurfaceGui(signPart, {
      text: stop.name_en,
      textColor: [255, 255, 255],
      textSize: 18,
      face: 'Front',
    });

    // Shelter roof
    createPart(stopsFolder, {
      name: `Shelter_${stop.name_en}`,
      size: [5, 0.15, 3],
      position: [pos.x + 3, 2.5, pos.z + 1.5],
      color: [180, 180, 190],
      material: 272,
      transparency: 0.3,
    });
    stopPartCount++;
  }
  // ---- VICTORIA HARBOUR (water) ----
  console.log('  Creating Victoria Harbour...');
  const waterFolder = createFolder(mapFolder, 'Water');

  // The tunnel section runs approximately between these studs:
  const kowloonPortal = projectToStuds(22.3040, 114.2290);
  const hkPortal = projectToStuds(22.2900, 114.2260);
  const harbourCenter = {
    x: (kowloonPortal.x + hkPortal.x) / 2,
    z: (kowloonPortal.z + hkPortal.z) / 2,
  };

  createPart(waterFolder, {
    name: 'VictoriaHarbour',
    size: [800, 0.5, 400],
    position: [harbourCenter.x, -0.5, harbourCenter.z],
    color: COLORS.waterBlue,
    transparency: 0.3,
    material: 512, // Water? Use SmoothPlastic
    castShadow: false,
  });
  totalParts++;

  // ---- EASTERN HARBOUR CROSSING TUNNEL ----
  console.log('  Creating Eastern Harbour Crossing tunnel...');
  const tunnelFolder = createFolder(mapFolder, 'EHCTunnel');
  let tunnelPartCount = 0;

  const tunnelLen = dist2D(kowloonPortal, hkPortal);
  const tunnelAngle = angleBetween(kowloonPortal, hkPortal);
  const tunnelWidth = 14;
  const tunnelHeight = 6;

  // Tunnel floor
  createPart(tunnelFolder, {
    name: 'TunnelFloor',
    size: [tunnelWidth, 0.3, tunnelLen],
    position: [harbourCenter.x, -3, harbourCenter.z],
    rotation: [0, tunnelAngle, 0],
    color: COLORS.asphalt,
  });
  tunnelPartCount++;

  // Tunnel ceiling
  createPart(tunnelFolder, {
    name: 'TunnelCeiling',
    size: [tunnelWidth + 2, 0.5, tunnelLen],
    position: [harbourCenter.x, -3 + tunnelHeight, harbourCenter.z],
    rotation: [0, tunnelAngle, 0],
    color: [120, 120, 120],
  });
  tunnelPartCount++;

  // Tunnel walls
  for (const wallSide of [-1, 1]) {
    const perpX = -Math.sin(tunnelAngle);
    const perpZ = Math.cos(tunnelAngle);
    const wallOffset = (tunnelWidth / 2 + 0.25) * wallSide;

    createPart(tunnelFolder, {
      name: `TunnelWall_${wallSide > 0 ? 'R' : 'L'}`,
      size: [0.5, tunnelHeight, tunnelLen],
      position: [
        harbourCenter.x + perpX * wallOffset,
        -3 + tunnelHeight / 2,
        harbourCenter.z + perpZ * wallOffset,
      ],
      rotation: [0, tunnelAngle, 0],
      color: [150, 150, 150],
    });
    tunnelPartCount++;
  }
    const wallOffsetX = side * (tunnelWidth / 2) * Math.cos(tunnelAngle);
    const wallOffsetZ = side * (tunnelWidth / 2) * Math.sin(tunnelAngle);
    createPart(tunnelFolder, {
      name: `TunnelWall_${side > 0 ? 'R' : 'L'}`,
      size: [0.5, tunnelHeight, tunnelLen],
      position: [
        harbourCenter.x - wallOffsetX,
        -3 + tunnelHeight / 2,
        harbourCenter.z + wallOffsetZ,
      ],
      rotation: -tunnelAngle + Math.PI / 2,
      color: COLORS.sidewalkGray,
    });
    tunnelPartCount++;
  }

  // Tunnel portals (entry/exit ramps)
  for (const portal of [kowloonPortal, hkPortal]) {
    createPart(tunnelFolder, {
      name: 'TunnelPortal',
      size: [tunnelWidth + 2, tunnelHeight + 2, 2],
      position: [portal.x, -3 + tunnelHeight / 2, portal.z],
      rotation: -tunnelAngle + Math.PI / 2,
      color: COLORS.sidewalkGray,
    });
    tunnelPartCount++;
  }

  // Tunnel lights
  const lightCount = Math.floor(tunnelLen / 20);
  for (let i = 0; i < lightCount; i++) {
    const t = (i + 0.5) / lightCount;
    const lx = kowloonPortal.x + (hkPortal.x - kowloonPortal.x) * t;
    const lz = kowloonPortal.z + (hkPortal.z - kowloonPortal.z) * t;

    createPart(tunnelFolder, {
      name: `TunnelLight_${i}`,
      size: [0.5, 0.3, 0.5],
      position: [lx, -3 + tunnelHeight - 0.5, lz],
      color: [255, 255, 200],
      material: 288,
    });
    tunnelPartCount++;
  }
  totalParts += tunnelPartCount;
  console.log(`  Tunnel: ${tunnelPartCount} parts`);
// =============================================================================

function getConfigModuleSource() {
  // Build bus stop arrays as Lua tables
  function stopsToLua(stops) {
    const lines = stops.map(s => {
      const pos = projectToStuds(s.lat, s.lon);
      return `    {name_en = "${s.name_en}", name_zh = "${s.name_zh}", x = ${pos.x.toFixed(1)}, z = ${pos.z.toFixed(1)}}`;
    });
    return `{\n${lines.join(',\n')}\n  }`;
  }

  // Build route waypoints as Lua table
  const wpLines = routeStuds.map(p => `    Vector3.new(${p.x.toFixed(1)}, 1, ${p.z.toFixed(1)})`);

  return `
local Config = {}

Config.ROUTE_NUMBER = "608"
Config.FARE = 12.2
Config.MAX_SPEED = 50
Config.BUS_SPAWN_HEIGHT = 2

Config.STOPS_TO_SKW = ${stopsToLua(BUS_STOPS_TO_SKW)}

Config.STOPS_TO_MTW = ${stopsToLua(BUS_STOPS_TO_MTW)}

Config.ROUTE_WAYPOINTS = {
${wpLines.join(',\n')}
}

Config.STOP_ARRIVAL_RADIUS = 15
Config.PASSENGER_SPAWN_RADIUS = 8
Config.MAX_PASSENGERS_PER_STOP = 6
Config.BOARDING_TIME = 2
Config.EARNING_PER_PASSENGER = Config.FARE
Config.ROUTE_COMPLETION_BONUS = 100

return Config
`;
}

function getGameManagerSource() {
  return `
-- GameManager: Server-side game orchestrator
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(script.Parent:WaitForChild("Config"))

local GameManager = {}
GameManager.__index = GameManager

function GameManager.new()
  local self = setmetatable({}, GameManager)
  self.activeBuses = {}
  self.playerData = {}
  self.remoteEvents = {}
  return self
end
`;
}
notifyPlayer.Parent = ReplicatedStorage

-- Player data store
local DataStoreService = game:GetService("DataStoreService")
local playerDataStore
pcall(function()
  playerDataStore = DataStoreService:GetDataStore("BusSimData")
end)

local playerData = {}

local function loadPlayerData(player)
  local data = {money = 0, tripsCompleted = 0}
  if playerDataStore then
    pcall(function()
      local saved = playerDataStore:GetAsync("player_" .. player.UserId)
      if saved then
        data.money = saved.money or 0
        data.tripsCompleted = saved.tripsCompleted or 0
      end
    end)
  end
  playerData[player.UserId] = data

  -- Set up leaderstats
  local leaderstats = Instance.new("Folder")
  leaderstats.Name = "leaderstats"
  leaderstats.Parent = player

  local moneyStat = Instance.new("NumberValue")
  moneyStat.Name = "HK$ Earned"
  moneyStat.Value = data.money
  moneyStat.Parent = leaderstats

  local tripsStat = Instance.new("IntValue")
  tripsStat.Name = "Trips"
  tripsStat.Value = data.tripsCompleted
  tripsStat.Parent = leaderstats
end

local function savePlayerData(player)
  local data = playerData[player.UserId]
  if data and playerDataStore then
    pcall(function()
      playerDataStore:SetAsync("player_" .. player.UserId, data)
    end)
  end
end

local function spawnBusForPlayer(player, direction)
  -- direction: "toSKW" or "toMTW"
  local stops = direction == "toSKW" and Config.STOPS_TO_SKW or Config.STOPS_TO_MTW
  local waypoints = Config.ROUTE_WAYPOINTS

  -- Find bus model
  local busModel = ReplicatedStorage:FindFirstChild("BusModel")
  if not busModel then
    warn("No BusModel found in ReplicatedStorage!")
    return
  end

  local bus = busModel:Clone()
  bus.Name = "Bus_" .. player.Name

  -- Position at first waypoint
  local startPos = waypoints[1] + Vector3.new(0, Config.BUS_SPAWN_HEIGHT, 0)
  if bus.PrimaryPart then
    bus:SetPrimaryPartCFrame(CFrame.new(startPos))
  end
  bus.Parent = workspace
`;
}
  local stops = direction == "SKW" and Config.STOPS_TO_SKW or Config.STOPS_TO_MTW
  local firstStop = stops[1]
  local spawnPos = Vector3.new(firstStop.x, Config.BUS_SPAWN_HEIGHT, firstStop.z)

  -- Calculate facing direction towards second stop
  local secondStop = stops[2]
  local dir = Vector3.new(secondStop.x - firstStop.x, 0, secondStop.z - firstStop.z).Unit
  local lookAt = spawnPos + dir

  if bus.PrimaryPart then
    bus:SetPrimaryPartCFrame(CFrame.lookAt(spawnPos, lookAt))
  end

  bus.Parent = workspace

  -- Seat the player in the driver seat
  local driverSeat = bus:FindFirstChild("DriverSeat", true)
  if driverSeat and player.Character then
    local humanoid = player.Character:FindFirstChild("Humanoid")
    if humanoid then
      wait(0.5)
      driverSeat:Sit(humanoid)
    end
  end

  -- Initialize route tracking
  local routeData = {
    direction = direction,
    currentStopIndex = 1,
    passengersOnBoard = 0,
    earningsThisTrip = 0,
    stops = stops,
  }

  -- Store on player
  player:SetAttribute("Direction", direction)
  player:SetAttribute("CurrentStop", 1)
  player:SetAttribute("Passengers", 0)
  player:SetAttribute("TripEarnings", 0)

  notifyPlayer:FireClient(player, "Route 608 " ..
    (direction == "SKW" and "往筲箕灣 To Shau Kei Wan" or "往馬頭圍 To Ma Tau Wai"))
end

-- Stop detection loop
local function checkStopArrival(player)
  local bus = workspace:FindFirstChild("Bus_" .. player.Name)
  if not bus or not bus.PrimaryPart then return end

  local direction = player:GetAttribute("Direction")
  local currentStop = player:GetAttribute("CurrentStop")
  if not direction or not currentStop then return end

  local stops = direction == "SKW" and Config.STOPS_TO_SKW or Config.STOPS_TO_MTW
  if currentStop > #stops then return end

  local stop = stops[currentStop]
  local busPos = bus.PrimaryPart.Position
  local dist = (Vector3.new(stop.x, busPos.Y, stop.z) - busPos).Magnitude

  if dist < Config.STOP_ARRIVAL_RADIUS then
    -- Arrived at stop
    local passengers = math.random(1, Config.MAX_PASSENGERS_PER_STOP)
    local earning = passengers * Config.EARNING_PER_PASSENGER
`;
}
        routeNumber = "608",
        direction = direction == "SKW" and "往筲箕灣" or "往馬頭圍邨",
        nextStop_en = stop.name_en,
        nextStop_zh = stop.name_zh,
        stopIndex = currentIdx,
        totalStops = #stops,
        passengers = player:GetAttribute("Passengers") or 0,
        earnings = player:GetAttribute("TripEarnings") or 0,
        totalMoney = playerData[player.UserId] and playerData[player.UserId].money or 0,
        speed = bus.PrimaryPart and math.floor(bus.PrimaryPart.Velocity.Magnitude * 3.6) or 0,
      })

      -- Check arrival at stop
      if dist < Config.STOP_ARRIVAL_RADIUS then
        -- Passengers alight
        local passengers = player:GetAttribute("Passengers") or 0
        local alighting = math.random(0, math.min(passengers, 3))
        passengers = passengers - alighting

        -- Passengers board
        local boarding = math.random(0, Config.MAX_PASSENGERS_PER_STOP)
        passengers = passengers + boarding

        -- Earn money for alighting passengers
        local earned = alighting * Config.EARNING_PER_PASSENGER
        local tripEarnings = (player:GetAttribute("TripEarnings") or 0) + earned

        player:SetAttribute("Passengers", passengers)
        player:SetAttribute("CurrentStop", currentIdx + 1)
        player:SetAttribute("TripEarnings", tripEarnings)

        -- Update persistent data
        if playerData[player.UserId] then
          playerData[player.UserId].money = playerData[player.UserId].money + earned
          local ls = player:FindFirstChild("leaderstats")
          if ls then
            local ms = ls:FindFirstChild("HK$ Earned")
            if ms then ms.Value = playerData[player.UserId].money end
          end
        end

        notifyPlayer:FireClient(player, "🚏 Arrived: " .. stop.name_en ..
          " | +" .. boarding .. " boarded, -" .. alighting .. " alighted")
`;
}
          stop.name_zh, stop.name_en, alighting, boarding, earned
        ))

        currentIdx = currentIdx + 1
        player:SetAttribute("CurrentStop", currentIdx)

        -- Route complete?
        if currentIdx > #stops then
          -- Bonus!
          local bonus = Config.ROUTE_COMPLETION_BONUS
          if playerData[player.UserId] then
            playerData[player.UserId].money = playerData[player.UserId].money + bonus
            playerData[player.UserId].tripsCompleted = playerData[player.UserId].tripsCompleted + 1
            savePlayerData(player)

            local leaderstats = player:FindFirstChild("leaderstats")
            if leaderstats then
              local moneyStat = leaderstats:FindFirstChild("HK$ Earned")
              if moneyStat then moneyStat.Value = playerData[player.UserId].money end
              local tripsStat = leaderstats:FindFirstChild("Trips")
              if tripsStat then tripsStat.Value = playerData[player.UserId].tripsCompleted end
            end
          end

          notifyPlayer:FireClient(player, string.format(
            "Route complete! Trip earnings: $%.1f + $%d bonus!",
            player:GetAttribute("TripEarnings") or 0, bonus
          ))

          -- Clean up bus
          local bus = workspace:FindFirstChild("Bus_" .. player.Name)
          if bus then
            game:GetService("Debris"):AddItem(bus, 3)
          end
        end
      end
    end
  end)
end
`;
}
  savePlayerData(player)
  playerData[player.UserId] = nil
  -- Clean up bus
  local bus = workspace:FindFirstChild("Bus_" .. player.Name)
  if bus then bus:Destroy() end
end)

-- Auto-save periodically
spawn(function()
  while true do
    wait(120)
    for _, player in ipairs(Players:GetPlayers()) do
      savePlayerData(player)
    end
  end
end)

print("[GameManager] Initialized")
`;
}

function getDirectionSelectorSource() {
  return `
-- DirectionSelector: Client-side UI for choosing route direction
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

local selectDirection = ReplicatedStorage:WaitForChild("SelectDirection")

-- Create selection UI
local screenGui = Instance.new("ScreenGui")
screenGui.Name = "DirectionSelector"
screenGui.ResetOnSpawn = true
screenGui.Parent = playerGui

local frame = Instance.new("Frame")
frame.Name = "SelectFrame"
frame.Size = UDim2.new(0, 500, 0, 350)
frame.Position = UDim2.new(0.5, -250, 0.5, -175)
frame.BackgroundColor3 = Color3.fromRGB(20, 20, 30)
frame.BackgroundTransparency = 0.1
frame.BorderSizePixel = 0
frame.Parent = screenGui

local corner = Instance.new("UICorner")
corner.CornerRadius = UDim.new(0, 12)
corner.Parent = frame

local title = Instance.new("TextLabel")
title.Name = "Title"
title.Size = UDim2.new(1, 0, 0, 60)
title.Position = UDim2.new(0, 0, 0, 10)
title.BackgroundTransparency = 1
title.Text = "路線 Route 608"
title.TextColor3 = Color3.fromRGB(255, 200, 50)
title.TextSize = 32
title.Font = Enum.Font.GothamBold
title.Parent = frame

local subtitle = Instance.new("TextLabel")
subtitle.Name = "Subtitle"
subtitle.Size = UDim2.new(1, 0, 0, 30)
subtitle.Position = UDim2.new(0, 0, 0, 65)
subtitle.BackgroundTransparency = 1
subtitle.Text = "Select Direction 選擇方向"
subtitle.TextColor3 = Color3.fromRGB(200, 200, 200)
subtitle.TextSize = 20
subtitle.Font = Enum.Font.Gotham
subtitle.Parent = frame
`;
}
subtitle.Position = UDim2.new(0, 0, 0, 65)
subtitle.BackgroundTransparency = 1
subtitle.Text = "Select your direction 請選擇方向"
subtitle.TextColor3 = Color3.fromRGB(200, 200, 200)
subtitle.TextSize = 18
subtitle.Font = Enum.Font.Gotham
subtitle.Parent = frame

-- Button: To Shau Kei Wan
local btnSKW = Instance.new("TextButton")
btnSKW.Name = "BtnSKW"
btnSKW.Size = UDim2.new(0, 420, 0, 80)
btnSKW.Position = UDim2.new(0.5, -210, 0, 120)
btnSKW.BackgroundColor3 = Color3.fromRGB(0, 60, 165)
btnSKW.Text = "往筲箕灣  To Shau Kei Wan  →"
btnSKW.TextColor3 = Color3.fromRGB(255, 255, 255)
btnSKW.TextSize = 22
btnSKW.Font = Enum.Font.GothamBold
btnSKW.Parent = frame

local cornerSKW = Instance.new("UICorner")
cornerSKW.CornerRadius = UDim.new(0, 8)
cornerSKW.Parent = btnSKW

-- Button: To Ma Tau Wai
local btnMTW = Instance.new("TextButton")
btnMTW.Name = "BtnMTW"
btnMTW.Size = UDim2.new(0, 420, 0, 80)
btnMTW.Position = UDim2.new(0.5, -210, 0, 220)
btnMTW.BackgroundColor3 = Color3.fromRGB(165, 60, 0)
btnMTW.Text = "←  往馬頭圍邨  To Ma Tau Wai Estate"
btnMTW.TextColor3 = Color3.fromRGB(255, 255, 255)
btnMTW.TextSize = 22
btnMTW.Font = Enum.Font.GothamBold
btnMTW.Parent = frame

local cornerMTW = Instance.new("UICorner")
cornerMTW.CornerRadius = UDim.new(0, 8)
cornerMTW.Parent = btnMTW

btnSKW.MouseButton1Click:Connect(function()
    selectedDirection = "SKW"
    screenGui:Destroy()
end)

btnMTW.MouseButton1Click:Connect(function()
    selectedDirection = "MTW"
    screenGui:Destroy()
end)

repeat task.wait(0.1) until selectedDirection ~= nil

return selectedDirection
local playerGui = player:WaitForChild("PlayerGui")

local updateHUD = ReplicatedStorage:WaitForChild("UpdateHUD")
local notifyPlayer = ReplicatedStorage:WaitForChild("NotifyPlayer")

-- Create HUD
local screenGui = Instance.new("ScreenGui")
screenGui.Name = "BusHUD"
screenGui.ResetOnSpawn = true
screenGui.Parent = playerGui

-- Top bar
local topBar = Instance.new("Frame")
topBar.Name = "TopBar"
topBar.Size = UDim2.new(1, 0, 0, 80)
topBar.Position = UDim2.new(0, 0, 0, 0)
topBar.BackgroundColor3 = Color3.fromRGB(15, 15, 25)
topBar.BackgroundTransparency = 0.2
topBar.BorderSizePixel = 0
topBar.Parent = screenGui

-- Route number badge
local routeBadge = Instance.new("TextLabel")
routeBadge.Name = "RouteBadge"
routeBadge.Size = UDim2.new(0, 80, 0, 50)
routeBadge.Position = UDim2.new(0, 15, 0, 15)
routeBadge.BackgroundColor3 = Color3.fromRGB(255, 200, 0)
routeBadge.Text = "608"
routeBadge.TextColor3 = Color3.fromRGB(0, 0, 0)
routeBadge.TextSize = 32
routeBadge.Font = Enum.Font.GothamBold
routeBadge.Parent = topBar

local badgeCorner = Instance.new("UICorner")
badgeCorner.CornerRadius = UDim.new(0, 6)
badgeCorner.Parent = routeBadge

-- Direction label
local dirLabel = Instance.new("TextLabel")
dirLabel.Name = "Direction"
dirLabel.Size = UDim2.new(0, 200, 0, 25)
dirLabel.Position = UDim2.new(0, 110, 0, 10)
dirLabel.BackgroundTransparency = 1
dirLabel.Text = "往筲箕灣"
dirLabel.TextColor3 = Color3.fromRGB(255, 200, 0)
dirLabel.TextSize = 20
dirLabel.Font = Enum.Font.GothamBold
dirLabel.TextXAlignment = Enum.TextXAlignment.Left
dirLabel.Parent = topBar

-- Next stop label
local nextStopLabel = Instance.new("TextLabel")
nextStopLabel.Name = "NextStop"
nextStopLabel.Size = UDim2.new(0, 400, 0, 30)
nextStopLabel.Position = UDim2.new(0, 110, 0, 38)
nextStopLabel.BackgroundTransparency = 1
nextStopLabel.Text = "Next: 土瓜灣街市 To Kwa Wan Market"
nextStopLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
nextStopLabel.TextSize = 16
nextStopLabel.Font = Enum.Font.Gotham
nextStopLabel.TextXAlignment = Enum.TextXAlignment.Left
nextStopLabel.Parent = topBar

-- Stop progress
local progressLabel = Instance.new("TextLabel")
progressLabel.Name = "Progress"
progressLabel.Size = UDim2.new(0, 100, 0, 30)
progressLabel.Position = UDim2.new(1, -115, 0, 10)
progressLabel.BackgroundTransparency = 1
progressLabel.Text = "Stop 1/17"
progressLabel.TextColor3 = Color3.fromRGB(180, 180, 180)
progressLabel.TextSize = 16
progressLabel.Font = Enum.Font.Gotham
progressLabel.Parent = topBar

-- Speed
local speedLabel = Instance.new("TextLabel")
speedLabel.Name = "Speed"
speedLabel.Size = UDim2.new(0, 100, 0, 25)
speedLabel.Position = UDim2.new(1, -115, 0, 40)
speedLabel.BackgroundTransparency = 1
speedLabel.Text = "0 km/h"
speedLabel.TextColor3 = Color3.fromRGB(100, 255, 100)
speedLabel.TextSize = 18
speedLabel.Font = Enum.Font.GothamBold
speedLabel.Parent = topBar

-- Bottom info bar
local bottomBar = Instance.new("Frame")
bottomBar.Name = "BottomBar"
bottomBar.Size = UDim2.new(0, 400, 0, 50)
bottomBar.Position = UDim2.new(0.5, -200, 1, -60)
bottomBar.BackgroundColor3 = Color3.fromRGB(15, 15, 25)
bottomBar.BackgroundTransparency = 0.2
bottomBar.BorderSizePixel = 0
bottomBar.Parent = screenGui

local bottomCorner = Instance.new("UICorner")
bottomCorner.CornerRadius = UDim.new(0, 8)
bottomCorner.Parent = bottomBar

-- Passengers
local passLabel = Instance.new("TextLabel")
passLabel.Name = "Passengers"
passLabel.Size = UDim2.new(0.33, 0, 1, 0)
passLabel.Position = UDim2.new(0, 0, 0, 0)
passLabel.BackgroundTransparency = 1
passLabel.Text = "Passengers: 0"
passLabel.TextColor3 = Color3.fromRGB(100, 200, 255)
passLabel.TextSize = 16
passLabel.Font = Enum.Font.GothamBold
passLabel.Parent = bottomBar

-- Trip earnings
local earnLabel = Instance.new("TextLabel")
earnLabel.Name = "Earnings"
earnLabel.Size = UDim2.new(0.33, 0, 1, 0)
earnLabel.Position = UDim2.new(0.33, 0, 0, 0)
earnLabel.BackgroundTransparency = 1
earnLabel.Text = "Trip: $0.0"
earnLabel.TextColor3 = Color3.fromRGB(255, 200, 100)
earnLabel.TextSize = 16
earnLabel.Font = Enum.Font.GothamBold
earnLabel.Parent = bottomBar

-- Total money
local totalLabel = Instance.new("TextLabel")
totalLabel.Name = "Total"
totalLabel.Size = UDim2.new(0.33, 0, 1, 0)
totalLabel.Position = UDim2.new(0.66, 0, 0, 0)
totalLabel.BackgroundTransparency = 1
totalLabel.Text = "Total: $0.0"
totalLabel.TextColor3 = Color3.fromRGB(100, 255, 100)
totalLabel.TextSize = 16
totalLabel.Font = Enum.Font.GothamBold
totalLabel.Parent = bottomBar

-- Notification label
local notifLabel = Instance.new("TextLabel")
notifLabel.Name = "Notification"
notifLabel.Size = UDim2.new(0, 600, 0, 40)
notifLabel.Position = UDim2.new(0.5, -300, 0, 90)
notifLabel.BackgroundColor3 = Color3.fromRGB(0, 60, 165)
notifLabel.BackgroundTransparency = 0.3
notifLabel.Text = ""
notifLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
notifLabel.TextSize = 16
notifLabel.Font = Enum.Font.Gotham
notifLabel.Visible = false
notifLabel.Parent = screenGui

local notifCorner = Instance.new("UICorner")
notifCorner.CornerRadius = UDim.new(0, 6)
notifCorner.Parent = notifLabel

-- Controls help
local helpLabel = Instance.new("TextLabel")
helpLabel.Name = "Controls"
helpLabel.Size = UDim2.new(0, 300, 0, 60)
helpLabel.Position = UDim2.new(1, -310, 1, -130)
helpLabel.BackgroundColor3 = Color3.fromRGB(15, 15, 25)
helpLabel.BackgroundTransparency = 0.3
helpLabel.Text = "W/S: Accelerate/Brake\\nA/D: Steer Left/Right\\nDrive to the next bus stop!"
helpLabel.TextColor3 = Color3.fromRGB(160, 160, 160)
helpLabel.TextSize = 14
helpLabel.Font = Enum.Font.Gotham
helpLabel.TextXAlignment = Enum.TextXAlignment.Left
helpLabel.Parent = screenGui

local helpCorner = Instance.new("UICorner")
helpCorner.CornerRadius = UDim.new(0, 6)
helpCorner.Parent = helpLabel

-- Handle HUD updates
updateHUD.OnClientEvent:Connect(function(data)
  if data.direction then dirLabel.Text = data.direction end
  if data.nextStop_zh and data.nextStop_en then
    nextStopLabel.Text = "Next: " .. data.nextStop_zh .. " " .. data.nextStop_en
  end
  if data.stopIndex and data.totalStops then
    progressLabel.Text = string.format("Stop %d/%d", data.stopIndex, data.totalStops)
  end
  if data.speed then
    speedLabel.Text = data.speed .. " km/h"
  end
  if data.passengers then
    passLabel.Text = "Passengers: " .. data.passengers
  end
  if data.earnings then
    earnLabel.Text = string.format("Trip: $%.1f", data.earnings)
  end
  if data.totalMoney then
    totalLabel.Text = string.format("Total: $%.1f", data.totalMoney)
  end
end)

-- Handle notifications
notifyPlayer.OnClientEvent:Connect(function(msg)
  notifLabel.Text = msg
  notifLabel.Visible = true
  delay(4, function()
    notifLabel.Visible = false
  end)
end)

print("[BusHUD] Initialized")
`;
}

// =============================================================================
// SECTION 8: RBXLX DOCUMENT BUILDER
// =============================================================================

function buildRBXLX(osmData) {
  console.log('Building RBXLX document...');

  const doc = create({ version: '1.0', encoding: 'UTF-8' });
  const root = doc.ele('roblox', {
    'xmlns:xmime': 'http://www.w3.org/2005/05/xmlmime',
    version: '4',
  });

  // ---- Workspace ----
  const workspace = root.ele('Item', { class: 'Workspace', referent: newRef() });
  const wsProps = workspace.ele('Properties');
  addString(wsProps, 'Name', 'Workspace');
  addBool(wsProps, 'StreamingEnabled', true);
  addInt(wsProps, 'StreamingMinRadius', 256);
  addInt(wsProps, 'StreamingTargetRadius', 512);

  // SpawnLocation
  const spawnPos = projectToStuds(BUS_STOPS_TO_SKW[0].lat, BUS_STOPS_TO_SKW[0].lon);
  const spawnItem = workspace.ele('Item', { class: 'SpawnLocation', referent: newRef() });
  const spawnProps = spawnItem.ele('Properties');
  addString(spawnProps, 'Name', 'SpawnLocation');
  addVector3(spawnProps, 'size', 10, 1, 10);
  addCFrameYRot(spawnProps, 'CFrame', spawnPos.x, 0.5, spawnPos.z, 0);
  addColor3(spawnProps, 'Color3', 0.3, 0.3, 0.3);
  addBool(spawnProps, 'Anchored', true);
  addToken(spawnProps, 'Material', 816);
  addFloat(spawnProps, 'Transparency', 0);
  addBool(spawnProps, 'CanCollide', true);
  addToken(spawnProps, 'shape', 1);
  addBool(spawnProps, 'AllowTeamChangeOnTouch', false);
  addFloat(spawnProps, 'Duration', 0);

  // Generate bus model (template — will be cloned by game scripts)
  generateBusModel(workspace);

  // Generate map
  const mapParts = generateMap(workspace, osmData);

  // ---- Lighting ----
  const lighting = root.ele('Item', { class: 'Lighting', referent: newRef() });
  const lightProps = lighting.ele('Properties');
  addString(lightProps, 'Name', 'Lighting');
  addString(lightProps, 'TimeOfDay', '14:00:00');
  addColor3(lightProps, 'Ambient', 0.5, 0.5, 0.5);
  addColor3(lightProps, 'OutdoorAmbient', 0.5, 0.5, 0.5);
  addFloat(lightProps, 'Brightness', 2);
  addFloat(lightProps, 'EnvironmentDiffuseScale', 1);
  addFloat(lightProps, 'EnvironmentSpecularScale', 1);
  addFloat(lightProps, 'GlobalShadows', 1);

  // Atmosphere
  const atmo = lighting.ele('Item', { class: 'Atmosphere', referent: newRef() });
  const atmoProps = atmo.ele('Properties');
  addFloat(atmoProps, 'Density', 0.3);
  addFloat(atmoProps, 'Offset', 0.25);
  addColor3(atmoProps, 'Color', 0.75, 0.82, 0.9);
  addColor3(atmoProps, 'Decay', 0.85, 0.87, 0.9);
  addFloat(atmoProps, 'Glare', 0);
  addFloat(atmoProps, 'Haze', 1.5);

  // ---- ServerScriptService ----
  const sss = root.ele('Item', { class: 'ServerScriptService', referent: newRef() });
  const sssProps = sss.ele('Properties');
  addString(sssProps, 'Name', 'ServerScriptService');

  // GameManager script
  const gmScript = sss.ele('Item', { class: 'Script', referent: newRef() });
  const gmProps = gmScript.ele('Properties');
  addString(gmProps, 'Name', 'GameManager');
  addProtectedString(gmProps, 'Source', getGameManagerSource());
  addBool(gmProps, 'Disabled', false);

  // ---- ReplicatedStorage ----
  const rs = root.ele('Item', { class: 'ReplicatedStorage', referent: newRef() });
  const rsProps = rs.ele('Properties');
  addString(rsProps, 'Name', 'ReplicatedStorage');

  // Config ModuleScript
  const configScript = rs.ele('Item', { class: 'ModuleScript', referent: newRef() });
  const configProps = configScript.ele('Properties');
  addString(configProps, 'Name', 'Config');
  addProtectedString(configProps, 'Source', getConfigModuleSource());

  // ---- StarterPlayer > StarterPlayerScripts ----
  const sp = root.ele('Item', { class: 'StarterPlayer', referent: newRef() });
  const spProps = sp.ele('Properties');
  addString(spProps, 'Name', 'StarterPlayer');

  const sps = sp.ele('Item', { class: 'StarterPlayerScripts', referent: newRef() });
  const spsProps = sps.ele('Properties');
  addString(spsProps, 'Name', 'StarterPlayerScripts');

  // DirectionSelector LocalScript
  const dsScript = sps.ele('Item', { class: 'LocalScript', referent: newRef() });
  const dsProps = dsScript.ele('Properties');
  addString(dsProps, 'Name', 'DirectionSelector');
  addProtectedString(dsProps, 'Source', getDirectionSelectorSource());
  addBool(dsProps, 'Disabled', false);

  // BusHUD LocalScript
  const hudScript = sps.ele('Item', { class: 'LocalScript', referent: newRef() });
  const hudProps = hudScript.ele('Properties');
  addString(hudProps, 'Name', 'BusHUD');
  addProtectedString(hudProps, 'Source', getBusHUDSource());
  addBool(hudProps, 'Disabled', false);

  // ---- StarterGui ----
  const sg = root.ele('Item', { class: 'StarterGui', referent: newRef() });
  const sgProps = sg.ele('Properties');
  addString(sgProps, 'Name', 'StarterGui');

  console.log('RBXLX document built.');
  return doc;
}

// =============================================================================
// SECTION 9: MAIN ORCHESTRATOR
// =============================================================================

async function main() {
  console.log('===========================================');
  console.log(' Hong Kong Route 608 Bus Simulator');
  console.log(' Roblox Place Generator');
  console.log('===========================================');
  console.log('');

  // Step 1: Load or fetch OSM data
  console.log('Step 1: Loading map data for Route 608 corridor...');
  let osmData;
  const osmJsonPath = path.join(__dirname, 'osm-data.json');

  // Try loading pre-fetched OSM data first
  if (fs.existsSync(osmJsonPath)) {
    console.log('  Found osm-data.json — loading pre-fetched OSM data...');
    try {
      osmData = JSON.parse(fs.readFileSync(osmJsonPath, 'utf-8'));
      const roadWays = osmData.roadsData.elements.filter(e => e.type === 'way').length;
      const bldgWays = osmData.buildingsData.elements.filter(e => e.type === 'way').length;
      console.log(`  Loaded: ${roadWays} road ways, ${bldgWays} building ways`);
    } catch (err) {
      console.error('  Failed to parse osm-data.json:', err.message);
      osmData = null;
    }
  }

  // If no pre-fetched data, try live Overpass API
  if (!osmData) {
    try {
      console.log('  No osm-data.json found, trying Overpass API...');
      osmData = await fetchOSMData();
      console.log('  OSM data fetched successfully.');
    } catch (err) {
      console.log('  Overpass API unavailable:', err.message);
      console.log('  Using procedural map generation (no OSM data).');
      osmData = {
        roadsData: { elements: [] },
        buildingsData: { elements: [] },
        miscData: { elements: [] },
      };
    }
  }

  // Step 2: Build RBXLX
  console.log('');
  console.log('Step 2: Building Roblox place file...');
  const doc = buildRBXLX(osmData);

  // Step 3: Write to file
  console.log('');
  console.log('Step 3: Writing output file...');
  const xml = doc.end({ prettyPrint: true });
  fs.writeFileSync(OUTPUT_FILE, xml, 'utf-8');
  const fileSizeMB = (fs.statSync(OUTPUT_FILE).size / (1024 * 1024)).toFixed(1);
  console.log(`  Written to: ${OUTPUT_FILE}`);
  console.log(`  File size: ${fileSizeMB} MB`);

  console.log('');
  console.log('===========================================');
  console.log(' Generation complete!');
  console.log('');
  console.log(' To use:');
  console.log(' 1. Open Roblox Studio');
  console.log(' 2. File > Open from File');
  console.log(` 3. Select: ${OUTPUT_FILE}`);
  console.log(' 4. Press Play to test');
  console.log('===========================================');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});


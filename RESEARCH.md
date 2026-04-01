# Hong Kong Route 608 Bus Simulator — Research Findings

## Date: April 1, 2026

---

## 1. Route 608 Overview

### Basic Information
- **Route Number:** 608
- **Operator:** Citybus (城巴), sole operator
- **Type:** Cross-harbour route via Eastern Harbour Crossing (東區海底隧道)
- **Terminals:** Ma Tau Wai Estate (馬頭圍邨) <-> Shau Kei Wan (筲箕灣)
- **Full Fare:** HK$12.2
- **Segment Fare:** HK$6.1 (from Healthy Village towards Shau Kei Wan / from EHC interchange towards Ma Tau Wai)

### Route Length & Duration
- To Shau Kei Wan: 16.4 km, ~65 minutes
- To Ma Tau Wai Estate: 19.1 km, ~78 minutes

### Areas Served (in order, towards Shau Kei Wan)
1. **Ma Tau Wai Estate (馬頭圍邨)** — Starting terminus, Kowloon City District
2. **To Kwa Wan (土瓜灣)** — Dense residential area along Ma Tau Wai Road / To Kwa Wan Road
3. **Kai Tak (啟德)** — Former airport site, now a major development area with new residential estates (e.g., Tak Long Estate/德朗邨)
4. **Kowloon Bay (九龍灣)** — Commercial/industrial area, passes near MegaBox shopping center
5. **Kwun Tong Bypass (觀塘繞道)** — Expressway section
6. **Eastern Harbour Crossing (東區海底隧道)** — Underwater tunnel to Hong Kong Island
7. **Quarry Bay (鰂魚涌)** — Eastern corridor area
8. **Sai Wan Ho (西灣河)** — Along Shau Kei Wan Road
9. **Shau Kei Wan (筲箕灣)** — End terminus, near Shau Kei Wan MTR station
### Route Variations
- **Weekday AM Peak (before 09:00):** Buses from Ma Tau Wai go via Kai Cheung Road and Kai Fuk Road (through the industrial area)
- **All other times:** Buses go via Sheung Yee Road, Sheung Yuet Road area (via MegaBox commercial area)

---

## 2. Bus Stops (Route 608)

### Towards Shau Kei Wan (往筲箕灣)
1. Ma Tau Wai Estate (馬頭圍邨) — terminus
2. To Kwa Wan Market (土瓜灣街市)
3. Lok Shan Road (落山道)
4. Ma Tau Wai Road / Kowloon City Road (馬頭圍道/九龍城道)
5. Sung Wong Toi Station (宋皇臺站)
6. Tak Long Estate Car Park (德朗邨停車場)
7. Muk Tai Street (沐泰街)
8. Electrical and Mechanical Services Department HQ (機電工程署總部)
9. Kai Yip Estate (啟業邨)
10. Kai Tai Court (啟泰苑)
11. [AM Peak: via Kai Cheung Road / Otherwise: via Sheung Yee Road area]
12. Kwun Tong Bypass — expressway
13. Eastern Harbour Crossing Bus Interchange (東區海底隧道巴士轉乘站)
14. Healthy Village (健康村)
15. Hong Kong Baptist Church Henrietta Secondary School area
16. Tai On Building (太安樓) [on Shau Kei Wan Road]
17. Hoi Ming Court (海明苑)
18. Sai Wan Ho Civic Centre (西灣河文娛中心)
19. Hong Kong Film Archive (香港電影資料館)
20. Shau Kei Wan (筲箕灣) — terminus

### Towards Ma Tau Wai Estate (往馬頭圍邨)
1. Shau Kei Wan (筲箕灣) — terminus
2. Aldrich Garden (愛蔭苑)
3. Sai Wan Ho Station (西灣河站)
4. Tai On Building (太安樓)
5. Quarry Bay Park (鰂魚涌公園)
6. Healthy Village (健康村)
7. Eastern Harbour Crossing Interchange
8. [Expressway section]
9. Kai Tai Court (啟泰苑)
10. Kai Yip Estate (啟業邨)
11. EMSD HQ (機電工程署總部)
12. Muk Tai Street (沐泰街)
13. Sung Wong Toi Station (宋皇臺站)
14. Kowloon City Road / Ma Tau Wai Road
15. Lok Shan Road (落山道)
16. To Kwa Wan Market (土瓜灣街市)
17. Ma Tau Wai Estate (馬頭圍邨) — terminus
## 3. Bus Vehicle — Citybus Alexander Dennis Enviro500 MMC

### Fleet Numbers on Route 608
- 6426-6443 (Enviro500 MMC Facelift)
- 521XX series

### Physical Dimensions
- **Length:** 12.8 meters (42 ft 0 in) — the long 3-axle version
- **Width:** 2.55 meters (8 ft 4 in)
- **Height:** ~4.4 meters (14 ft 5 in) including rooftop A/C
- **Axles:** 3 (front steering + 2 rear)
- **Wheels:** 6 total (2 front singles + 4 rear doubles)
- **Doors:** 2 on the left side (Hong Kong drives on the left)
  - Front door: Entry (near driver)
  - Center door: Exit

### Powertrain
- **Engine:** Cummins ISL Euro V/VI (rear-mounted)
- **Transmission:** ZF Ecomat 6-speed or Voith DIWA
- **Power:** ~340 hp
- **Drive:** Rear axle drive

### Capacity
- Total: ~130 passengers (seated + standing)
- Lower deck: ~25 seated + standees
- Upper deck: ~55 seated
- Wheelchair accessible: Yes, lower deck front area

### Livery — Citybus Standard (Post-2023 Merger)
The current Citybus livery (after NWFB merger in July 2023):
- **Upper body:** White/cream
- **Lower body:** Bright yellow band
- **Accent stripe:** Blue horizontal stripe between upper and lower body
- **Roof:** Silver/light gray
- **Front:** 
  - Large electronic destination display at top (shows route number + destination in Chinese and English)
  - Large two-piece windshield
  - Modern rounded headlights (LED)
  - Bumper area is dark gray/black
- **Rear:**
  - Engine grille at bottom
  - Rectangular taillights
  - Route number display
- **Side:**
  - Large windows on both decks
  - Yellow lower band wraps around
  - Side destination display above front door

### Interior Features
- **Lower Deck:**
  - Low floor entry (step-free from front door)
  - Priority seating near front
  - Wheelchair bay (folds up to accommodate)
  - Fare payment area near front door (Octopus card reader + coin box)
  - Staircase to upper deck (typically near center)
  - Air conditioned
- **Upper Deck:**
  - Front panoramic window (great views)
  - Rows of forward-facing seats (2+2 configuration)
  - Emergency exit window(s)
  - CCTV cameras
  - Next stop announcement displays
  - Spiral or straight staircase connecting decks
  - Next stop announcement displays
  - Spiral or straight staircase connecting decks

### Key Visual Features for Model
1. Flat front face (not curved like some UK buses)
2. Panoramic upper deck front window (large, wraps slightly)
3. Destination board integrated into front above windshield
4. 3-axle configuration with visible wheel wells
5. A/C unit visible on roof
6. Step-free low-floor entry at front door

---

## 4. Roblox Technical Findings

### .rbxlx File Format
- XML-based, human-readable
- Root element: `<roblox>` with schema version
- Objects are `<Item>` elements with `class` attribute
- Properties are nested `<Properties>` elements
- Property types include:
  - `Vector3`: `<X>`, `<Y>`, `<Z>` child elements
  - `Color3`: RGB float values (0-1 range)
  - `Color3uint8`: RGB integer values (0-255 range)
  - `CoordinateFrame`: 12 values (position + rotation matrix)
  - `BinaryString`: Base64 encoded data
  - `string`: Plain text (used for script Source)
  - `bool`: true/false
  - `float`: decimal number
  - `int`: integer
  - `token`: enum values (integer)
  - `Ref`: Reference to another item

### Key Roblox Classes Used
- `Part` — Basic box primitive
- `WedgePart` — Triangular wedge shape
- `CylinderMesh` — Makes a Part render as a cylinder
- `SpecialMesh` — Various mesh types (Sphere, Cylinder, Head, Torso)
- `Model` — Container for grouping parts
- `Folder` — Organizational container (no visual)
- `SpawnLocation` — Where players spawn
- `VehicleSeat` — Drivable seat with throttle/steering
- `Seat` — Sittable seat (passengers)
- `Script` — Server-side Luau script
- `LocalScript` — Client-side Luau script
- `ModuleScript` — Shared module (returns a table)
- `RemoteEvent` — Server-client communication
- `SurfaceGui` — GUI rendered on a part's surface
- `ScreenGui` — GUI rendered on player's screen
- `TextLabel` — Text display element
- `TextButton` — Clickable button
- `Frame` — GUI container
- `Terrain` — Voxel-based terrain
- `WeldConstraint` — Joins two parts rigidly
- `HingeConstraint` — Rotational joint (for steering)
- `CylindricalConstraint` — Sliding + rotation (for suspension)
- `Attachment` — Connection point on a part
- `PointLight` / `SpotLight` — Light sources
- `PointLight` / `SpotLight` — Light sources

### Roblox Services Structure
- Max response size: ~256MB (more than enough)

### Bounding Box for Route 608 Corridor
The route runs approximately:
- **Start (Ma Tau Wai):** 22.3265°N, 114.1875°E
- **Kai Tak area:** 22.3260°N, 114.2000°E
- **Kowloon Bay:** 22.3230°N, 114.2100°E
- **EHC Kowloon entrance:** 22.3060°N, 114.2300°E
- **EHC HK exit:** 22.2880°N, 114.2250°E
- **Quarry Bay:** 22.2870°N, 114.2170°E
- **Sai Wan Ho:** 22.2820°N, 114.2220°E
- **End (Shau Kei Wan):** 22.2790°N, 114.2280°E

Overall bounding box (for tile queries):
- SW: 22.275, 114.180
- NE: 22.330, 114.235

### Data to Fetch
1. **Roads:** `highway` tag — motorway, trunk, primary, secondary, tertiary, residential
2. **Buildings:** `building` tag — filter by area > 100m²
3. **Bus stops:** `highway=bus_stop` nodes
4. **Water/coastline:** `natural=water`, `natural=coastline`, `waterway=*`
5. **Railway:** `railway=*` (for visual reference, MTR lines)

### Coordinate Projection
- OSM uses WGS84 (EPSG:4326) — latitude/longitude in degrees
- Need to convert to local Cartesian coordinates (meters/studs)
- Simple Mercator projection centered on route midpoint:
  - `x = (lon - center_lon) * cos(center_lat) * 111320`
  - `z = (lat - center_lat) * 110540`
  - (Roblox Y is up, so lat→Z, lon→X)
- At Hong Kong's latitude (~22.3°N):
  - 1° longitude ≈ 103,000 meters
  - 1° latitude ≈ 110,540 meters

---

## 6. Feasibility Assessment

### What is Feasible
| Feature | Approach | Priority |
|---------|----------|----------|
| City map from OSM | Pre-generated into .rbxlx | Critical |
| Bus model (Enviro500) | ~200-250 primitive parts | Critical |
| Driving mechanics | VehicleSeat with tuned physics | High |
| Route guidance system | Waypoint-based, proximity detection | High |
| Passenger pickup/dropoff | Simple NPC humanoids at stops | High |
| Driving mechanics | VehicleSeat with tuned physics | High |
| Route guidance system | Waypoint-based, proximity detection | High |
| Passenger pickup/dropoff | Simple NPC humanoids at stops | High |
| In-game currency | Server-side tracking with DataStore | High |
| HUD with Chinese/English | ScreenGui with TextLabels | High |
| Eastern Harbour Crossing | Enclosed box tunnel section | Medium-High |
| Both directions | Player choice on spawn | High |

### What is NOT Feasible
| Feature | Why |
|---------|-----|
| Smooth mesh bus model | Requires binary mesh upload to Roblox CDN |
| Live OSM data in-game | Roblox HTTP restrictions, performance |
| Photorealistic textures | Requires uploaded image assets |
| Full Hong Kong map | Part count would exceed limits |
| Real-time traffic simulation | Too complex for this scope |

### Part Count Budget
| Component | Estimated Parts |
|-----------|----------------|
| Bus model | 200-250 |
| Roads | 3,000-5,000 |
| Buildings | 5,000-8,000 |
| Bus stops (markers) | 100-200 |
| Water/harbour | 50-100 |
| Tunnel section | 100-200 |
| Ground plane | 50-100 |
| Lighting/decorations | 100-200 |
| **Total** | **~8,600-14,050** |

### Performance Mitigation
1. `StreamingEnabled = true` — only loads nearby parts
2. Merge road segments where possible
3. Skip buildings far from route corridor
4. Use simple box shapes for distant buildings
5. Limit detail to bus stops area

---

## 7. Citybus Company Details

### Official Information
- **Full Name:** Citybus Limited (城巴有限公司)
- **Parent Company:** Bravo Transport Holdings
- **Fleet Size:** ~1,700 buses (all double-decker)
- **Routes:** ~200 routes
- **Depots:** Chai Wan, Siu Ho Wan, West Kowloon, Wong Chuk Hang, Tseung Kwan O, Tuen Mun, Tung Chung
- **Depots:** Chai Wan, Siu Ho Wan, West Kowloon, Wong Chuk Hang, Tseung Kwan O, Tuen Mun, Tung Chung
- **Route 608 Depots:** Chai Wan (E), Wong Chuk Hang/Ocean Park (S), West Kowloon (N)
- **NWFB Merger:** Completed July 1, 2023 — all former NWFB routes now under Citybus brand
- **Franchises:** 
  - Franchise 1: Hong Kong Island & Cross Harbour & Urban & NT (expires June 30, 2033)
  - Franchise 2: Airport & North Lantau (expires April 30, 2033)

---

## 8. Technical Implementation Notes

### Node.js Generator Architecture
- Single file `generate-bus-sim.js` (~3,000+ lines)
- Uses `xmlbuilder2` for XML generation
- Uses built-in `fetch` (Node 18+) for Overpass API
- Output: Single `.rbxlx` file (~30-60MB)

### Key Design Decisions
1. **1:1 Scale** — 1 Roblox stud = 1 real meter. This makes the world feel correct but requires StreamingEnabled.
2. **Corridor Approach** — Only generate map within ~300m of the route path. This keeps part count manageable while covering all visible areas.
3. **Primitive-Based Bus** — Using ~200-250 Roblox primitive parts (Box, Wedge, Cylinder) to create a recognizable Enviro500 MMC shape with correct proportions and Citybus livery colors.
4. **Embedded Scripts** — All game logic is Luau code embedded as string properties in Script/LocalScript objects within the .rbxlx XML.
5. **Both Directions** — Player can choose to drive either direction at spawn.

### Color Palette (RGB and Roblox float)
| Element | RGB (0-255) | Float (0-1) |
|---------|-----------|-----------|
| Citybus yellow | 255, 200, 0 | 1.0, 0.784, 0.0 |
| Citybus blue | 0, 80, 160 | 0.0, 0.314, 0.627 |
| Bus body white | 240, 240, 240 | 0.941, 0.941, 0.941 |
| Roof silver | 190, 190, 195 | 0.745, 0.745, 0.765 |
| Headlight white | 255, 255, 220 | 1.0, 1.0, 0.863 |
| Black trim | 30, 30, 30 | 0.118, 0.118, 0.118 |
| Black trim | 30, 30, 30 | 0.118, 0.118, 0.118 |
| Window tint | 100, 120, 140 | 0.392, 0.471, 0.549 |
| Red taillight | 255, 0, 0 | 1.0, 0.0, 0.0 |
| Orange indicator | 255, 165, 0 | 1.0, 0.647, 0.0 |
| Chrome/silver | 200, 200, 210 | 0.784, 0.784, 0.824 |
| Road gray | 80, 80, 85 | 0.314, 0.314, 0.333 |
| Building beige | 200, 190, 170 | 0.784, 0.745, 0.667 |
| Water blue | 50, 120, 180 | 0.196, 0.471, 0.706 |
| Grass green | 80, 140, 60 | 0.314, 0.549, 0.235 |


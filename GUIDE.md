# Hong Kong Route 608 Bus Simulator — Usage Guide

## Overview

This project generates a complete Roblox place file (`.rbxlx`) containing a bus simulator for **Citybus Route 608** in Hong Kong. The generated game features:

- A detailed **Citybus Enviro500 MMC** double-decker bus model (~164 parts)
- A **17km route** from Ma Tau Wai Estate to Shau Kei Wan via the Eastern Harbour Crossing
- Procedurally generated Hong Kong streetscape with ~1,500 buildings and ~2,400 road parts
- Full driving mechanics with speed, steering, and braking
- Direction selection (Ma Tau Wai Estate → Shau Kei Wan or reverse)
- Route tracking with bus stop announcements
- Passenger boarding/alighting and earnings system
- HUD showing speed, route info, passengers, and earnings

## Requirements

- **Node.js 18+** (for built-in `fetch`)
- **npm** (for installing dependencies)
- **Roblox Studio** (to open and play the generated file)

## Quick Start
If the script cannot reach the Overpass API (no internet access) and no `osm-data.json` is present, it **procedurally generates** roads and buildings from the hardcoded route waypoints. This produces a good-looking streetscape with:

- Main route road with dual carriageway, lane markings, medians, curbs, and sidewalks
- Cross streets at regular intervals
- Buildings with district-appropriate heights (residential, commercial, industrial, new development)
- Window strips on taller buildings
- Landmark towers at key locations (Kai Tak, Kowloon Bay, Quarry Bay, Sai Wan Ho)

This is fully self-contained — no internet needed.

### Approach 2: Real OpenStreetMap Data

For a more accurate map based on real-world data, you can pre-fetch OSM data on a host with internet access:
3. **Procedural generation** — Deterministic fallback using route waypoints (always works)

## In Roblox Studio

After opening the file in Roblox Studio:

### Playing the Game
1. Press **Play** (or F5)
2. A direction selector UI appears — choose your route direction
3. You spawn in the driver's seat of the bus
4. **W/Up Arrow** = accelerate, **S/Down Arrow** = brake, **A/D** = steer
5. Drive to each bus stop along the route. Passengers board when you stop nearby.
6. The HUD shows your current stop, next stop, speed, passenger count, and earnings.

### Exploring the Place
- **Workspace > Enviro500_6430** — The bus model
- **Workspace > Map** — Ground, Roads, Buildings, Bus Stops, Water, Tunnel
- **ServerScriptService > GameManager** — Server-side game logic
- **ReplicatedStorage > Config** — Route configuration module
- **StarterGui > DirectionSelector** — Direction choice UI
- **StarterGui > BusHUD** — In-game HUD

### Publishing
To publish as a Roblox game:
1. File > Publish to Roblox
2. Set Game Settings as desired
3. Note: `StreamingEnabled` is already set to `true` in Workspace for performance with the large map

## Customization

### Adjusting the Map

In `generate-bus-sim.js`, key constants you can change:

| Constant | Default | Description |
|---|---|---|
| `CORRIDOR_BUFFER` | 300 | How far from the route (meters) to include map data |
| `MAX_BUILDINGS` | 6000 | Maximum building parts to generate |
| `MIN_BUILDING_AREA` | 120 | Minimum building footprint area (m²) for OSM buildings |
| `SIMPLIFY_TOLERANCE` | 3 | Road polyline simplification tolerance (meters) |

### Adjusting the Bus

The bus model is generated in the `generateBusModel()` function (~lines 654-1200). Key specs:
- Length: 12.8m, Width: 2.55m, Height: 4.4m
- 3 axles, 6 wheels
- Doors on left side (Hong Kong drives on the left)
- Citybus livery: yellow lower body, white upper, blue stripe, gray roof

### Adding/Changing Stops

Edit the `BUS_STOPS_TO_SKW` and `BUS_STOPS_TO_MTW` arrays. Each stop needs:

# Deployment Guide — Running on Another Host

## What You Need to Copy

Only 3 files are required:
2. Live Overpass API (if internet available)
3. Procedural generation (always works, no network needed)

### 5. Open in Roblox Studio

Transfer `HongKongBusSim.rbxlx` to a machine with Roblox Studio, then:
1. File > Open from File
2. Select `HongKongBusSim.rbxlx`
3. Press Play (F5) to test

## Workflow: Split Across Two Machines

If your build host has internet but no Roblox Studio, and your gaming machine has Studio but restricted build tools:
| `.rbxlx` file too large | Reduce `CORRIDOR_BUFFER` or `MAX_BUILDINGS` in the script |


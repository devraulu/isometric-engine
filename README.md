# Blockwork

![City demo](preview.png)

The browser engine lives in `src/engine`. Its TypeScript source has no imports from React or either game. The optional `iso.ts` module provides diamond projection and square-footprint depth ordering.

## Arcade

The default game starts with a 512×512 buildable grid. Rounds start in Pan mode. Select a building tool to enter Architect mode. Architect mode highlights available tiles in green, stripes blocked tiles and marks selections in blue. Press 1 and drag to route a road with one bend. Press 2 and drag a rectangle to select individual roadside homes, or choose a 2×2 house and select its origin. A large home occupies four tiles, costs 60 materials, takes eight seconds and houses 48 residents. Only one edge needs road access. Tap selected tiles to deselect. Changing tools or house size clears the draft.

Choose Build to commit the whole plan and immediately return to Pan, or Clear to discard it. Until confirmation no materials are spent. Shift-drag or use Pan to move without losing the draft. Scroll to zoom. Trees clear automatically. The first road starts a ten-minute real-time round, including time spent in other tabs. You start with 100 materials and receive 2 per second after starting. Roads cost 5 materials and take 2 seconds. Homes cost 15 and take 8 seconds. Each home must share an edge with a completed road and adds 12 residents on completion. Construction sites reserve tiles and consume materials immediately. Multiple sites can build simultaneously. Only projects that can finish by the deadline are accepted. When time expires, the score locks. Play again clears the board. Rounds are in memory and reloading starts over.

Choose a visual region at any time. Temperate draws on New York brick apartments, Desert on Moroccan courtyard buildings, and Alpine on Swiss timber construction. The Simulation Lab link opens the populated city. Its traffic follows timed bidirectional lanes without collision detection. Choose **Play Star Run** there to try a second game using ordinary 2D coordinates and arrow keys.

To build another game, implement the `Scene` interface and give the canvas a CSS size.

```ts
import { Engine, type Scene } from "./src/engine/index.ts"

let x = 0
const scene: Scene = {
  background: "#122137",
  update(seconds) { x = (x + seconds * 50) % 200 },
  draw({ c, clock }) {
    c.fillStyle = "#8edfc7"
    c.fillRect(x - 100, 10 * Math.sin(clock.animation), 20, 20)
  },
}
const engine = new Engine(scene)
const stop = engine.start(document.querySelector("canvas")!)
 // Call stop() when unmounting the canvas.
```

 Use Node 24+ and pnpm 11 for a fresh install.

```sh
pnpm install --frozen-lockfile
npm run dev
```

Drag to pan, scroll to zoom around the pointer, and use Reset view to recenter. Pause stops development and walking. Rooftop indicators still blink. Speed changes travel and growth while walking cadence stays on real time. Simulation deltas are capped at 100 ms to avoid jumps after tab suspension.

Run `npm test` for logic and mock canvas tests and `npm run build` for type checking and the production bundle.

- src/city/world.ts defines projection, clocks, depth order and growth. Each step selects one lot every two simulated seconds. Each residential floor represents 12 residents. Walkers are a separate sample.
- src/city/art.ts draws 128×128 cells with a 128×64 diamond and 64 pixels of headroom. All identical 5×5 blocks share one ground bitmap. Buildings use separate cached sprites.
- src/city/game.ts culls chunks and sprites before drawing. It uses inverse projection to visit nearby blocks, including partial edge chunks. Grounded square footprints allow center depth ordering. Rectangular lots, bridges and overhangs need separate depth tests and ordering work.
- src/main.tsx owns the React controls and statistics.

Next benchmark a known physical map area at 70,000 residents per square mile. Specify active pedestrian fraction, viewport, hardware and refresh rate, then measure frame-time percentiles while panning and zooming. The current FPS counter is a rolling sample only.

## Simulation lab

Expand or collapse the panel below the city statistics. Switch between Temperate, Desert and Alpine to change the ground, roads, backdrop and park vegetation across the entire city. Biomes are visual presets, so comparisons keep the same lots and growth rules.

Adjust growth independently of playback speed or vary the pedestrian sample from 0 to 1,080 per 36 blocks. Pause and use +1 min or +5 min to inspect future states without waiting. Restart restores the initial city and simulation time while retaining the camera, settings and playback state. The ambient animation clock runs continuously.

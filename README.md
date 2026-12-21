# Desire Path

[Open the park](https://desire-path-simulation.vercel.app/) · [Original research simulator](https://desire-path-simulation.vercel.app/research)

A desire path is a route worn into the ground by people repeatedly taking it. In this browser sandbox you can change the park as they walk, then compare the result against the same starting conditions.

[![A crowd makes a new path beside the ball fields in Trinity Bellwoods](public/bellwoods.png)](https://desire-path-simulation.vercel.app/?map=trinity)

## Try it

* **The fence** starts on fresh grass at 1×. Drag a fence across the trail or choose **Build a fence**. Watch who notices first, then open a gap. The report counts trips through the opening. You can intervene at any time.
* **Sidewalk** adds ten tiles along one edge of the upper sidewalk before anyone arrives. Try the inside and the outside. The counter measures trips that stepped on the new pavement at least once. Finish each preset to keep the two results together.
* **The lawn** asks when to put up a keep-off sign. Compare the same 100 arrivals with a sign from the beginning, after the 50th person enters, or never. The comparison keeps completed preset runs while you switch timings. Editing the map or changing behavior settings makes a custom run.
* **[Trinity Bellwoods](https://desire-path-simulation.vercel.app/?map=trinity)** has four entrances and three destinations. Let the crowd walk before choosing **Reveal real trails**. See which shortcuts the city mapped, then try moving an entrance.
* **[Central Park](https://desire-path-simulation.vercel.app/?map=central)** focuses on the Pond and Gapstow Bridge. Close the bridge, watch walkers react and compare their paths with two mapped walks.
* **[Urban plaza](https://desire-path-simulation.vercel.app/?map=plaza)** is a fictional station forecourt. Close the west approach, then watch commuters disperse around the fountain.
* **[Campus](https://desire-path-simulation.vercel.app/?map=campus)** is a fictional quad with two entries and two destinations. Class changes start at 80% time pressure and 20% regrowth. Turn on trail wear, then pave a route and compare the remaining worn tiles and average distance.
* **Blank map** starts with grass. Add a blue entry and a gold destination to start traffic. Restart on this map to use it as the new baseline.

## Comparing real places

The two parks are hand-built interpretations on a 32 × 32 grid. Entrances, goals and demand are simplified. Every preset gate is connected by a continuous walk. Street exits lead off the bottom of the Toronto scene. The renderer follows the bends of the mapped walks, splits them at obstacles and draws worn ground along actual steps. The [comparison overlay](lib/comparison.ts) has no input into route choice. The blue lines are approximate samples placed by hand on the game grid. The view can be revealed at any time.

* Toronto uses the [City’s 2026 Access & Circulation Study, page 18](https://www.toronto.ca/wp-content/uploads/2026/12/94e6-Trinity-Bellwoods-Park-Access-Circulation-Study.pdf#page=18) and [2025 field observations, page 83](https://www.toronto.ca/wp-content/uploads/2025/11/8fe1-trinity-bellwoods-park-access-circulation-study-public-life-study-report-may-jul-2025.pdf#page=83). East is up, as in the study. Two selected informal lines along Gore Vale and the eastern field are withheld from the pavement layout. Gold represents actual simulated visits on grass.
* New York uses the [Central Park Conservancy’s South End map, page 2](https://assets.centralparknyc.org/pdfs/tours/Self-Guided-South-End-Tour-EN.pdf#page=2) and [Gapstow Bridge description](https://www.centralparknyc.org/locations/gapstow-bridge). Blue follows existing built walks, including the bridge. Gold uses all simulated visits. This comparison measures use of paths already in the layout. There are no observed crowd counts for this map.

A gold tile has been entered by at least three trips. A trip counts once per tile. Each row counts blue samples on or one horizontal or vertical tile away from gold. Counts survive grass regrowth and edits. Restart on the edited map for a fresh measurement. Results depend on the grid and gate choices. They are illustrative and have no statistical interpretation. Links share a starting map only.

## Controls

Tap or drag to edit. Draw paths, place signs, plant trees or paint water. Drag an existing flag with the matching tool to move it. Only Erase can remove a flag. **Inspect** pauses on the nearest walker. Bright tiles are in view, dots show the plan and small gold marks identify remembered fence tiles. Follow a walker and draw across their route to catch the moment they notice. Undo removes a whole brush stroke. After the final arrival, **Send 100 more** or draw on the map to bring back the same people with memories of their previous route.

Focus the park and use the arrow keys to move, Enter to apply a tool, and Space to play or pause. The park starts at 1× and starts paused with reduced motion enabled. Choose 2× or 4× to speed it up. That choice stays in effect through edits, following walkers, switching maps and replaying until you change it or reload. Playback speeds change wall time only.

**Crowd & terrain** changes time pressure, sensitivity to rules, risk aversion, the influence of worn ground and nearby people, regrowth and the interval between arrivals. **Replay & reset** offers three choices. Replay repeats timed edits from the beginning. Editing during replay starts a new branch. Restart keeps the edited layout and current settings but clears traffic and tracks. Restore returns to the preset. Changing experiments or reloading discards the session.

## How it works

The [model](lib/park.ts) runs at 30 simulation ticks per second on a 20 × 20 grid for Pinewood and Blank map, or a 32 × 32 grid for larger settings. Each trip gets deterministic preferences. A* searches eight directions and prevents diagonal travel across a blocked corner. Grass has a variable extra cost. Pressure reduces that cost, while risk aversion and sensitivity to rules increase it. A known sign discourages lawn use. Nearby signs reinforce each other with diminishing returns. Trees, buildings, courts, rinks, water and fences are impassable.

**Local view** gives each person a copy of the starting map. They see changes within three tiles unless an obstacle hides them. On noticing new pavement they can trace a straight strip to its first bend or break. They still have to discover what blocks it. They estimate distant trail wear from nearby ground. A newly spotted obstruction can make them hesitate and replan. Each walker can follow one other person onto a shortcut, through a gap or onto new pavement. A nearby walker can call out a gap from up to five tiles away. Walkers finish a safe step before turning, and ease back if the next tile is blocked during that step. Gate changes are public. Someone who knows no way out gets directions to reopened crossings. A fully closed park leaves walkers waiting.

**Whole map** replays the same edits to the current time with immediate knowledge of all terrain and trail wear. The [session](lib/session.ts) records edits at their simulation ticks. The Original column runs an unedited copy of the initial map with the selected information rule. A tile closed under a walker allows exit. Only actual footsteps leave wear. Abandoned trails recover.

Distances are in tiles with diagonal steps counting as √2. Used grass counts trips that have stepped onto grass at least once, including those still in progress. Worn tiles have more than 15% wear. Surprised counts first encounters with unexpected barriers on planned routes. Followed others counts trips where a nearby person changed the route.

The sidewalk price, names and ages are fictional. Route choices are illustrative and have no calibration against observed pedestrians. There is no congestion or collision model. People can overlap. A disconnected map may never finish. Compare the arrival counts alongside other measurements while a run is active.

The [research view](app/research/page.tsx) retains the earlier utility and Q-learning experiments. Those agents choose between two predefined routes. Their rewards, training and decision statistics are separate from the sandbox.

## Run locally

Use Node.js 24 and npm. No credentials are required.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The app uses Next.js, TypeScript, React and a Canvas renderer.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The browser suite defaults to a local server on port 3348. Set `PARK_URL` to exercise a running build. It runs desktop Chromium and a touch-enabled phone viewport. For a usability check, give someone the link without a walkthrough and see whether they try a second idea of their own after two minutes.

## License

[MIT](LICENSE)

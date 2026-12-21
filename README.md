# Desire Path

[Open the park](https://desire-path-simulation.vercel.app/) · [Original research simulator](https://desire-path-simulation.vercel.app/research)

A desire path is a route worn into the ground by people repeatedly taking it. In this browser sandbox you can change the park as they walk, then compare the result against the same starting conditions.

[![A fence interrupts a shortcut at Pinewood Nature Reserve](public/park.png)](https://desire-path-simulation.vercel.app/)

## Try it

* **The fence** opens on a live run 14 simulated seconds in. Drag a fence across the shortcut, or choose **Build a fence**. Watch the detour, then open a gap. Close every route and the stranded walkers will wait until you open one.
* **The lawn** asks when to put up a keep-off sign. Compare the same 100 arrivals with a sign from the beginning, after the 50th person enters, or never. The comparison keeps completed preset runs while you switch timings. Editing the map or changing behavior settings makes a custom run.
* **Campus** has two entries and two destinations. Turn on trail wear, then pave a route and compare the remaining worn tiles and average distance.
* **Blank map** starts with grass. Add a blue entry and a gold destination to start traffic. Restart on this map to use it as the new baseline.

## Controls

Tap or drag to edit. Draw paths, place signs, plant trees or paint water. Drag an existing flag with the matching tool to move it. Only Erase can remove a flag. Inspect pauses on the nearest walker and marks their intended route. Undo removes a whole brush stroke.

Focus the park and use the arrow keys to move, Enter to apply a tool, and Space to play or pause. With reduced motion enabled the simulation starts paused. Playback speeds change wall time only.

**Crowd & terrain** changes time pressure, sensitivity to rules, risk aversion, the influence of worn ground, regrowth and the interval between arrivals. **Replay & reset** offers three choices. Replay repeats timed edits from the beginning. Editing during replay starts a new branch. Restart keeps the edited layout and current settings but clears traffic and tracks. Restore returns to the preset. Changing experiments or reloading discards the session.

## How it works

The [model](lib/park.ts) runs at 30 simulation ticks per second on a 20 × 20 grid. Each trip gets deterministic preferences. A* searches eight directions and prevents diagonal travel across a blocked corner. Grass has a variable extra cost. Pressure reduces that cost, while risk aversion and sensitivity to rules increase it. Signs affect the lawn, with a stronger effect close to each sign. Trees, water and fences are impassable.

Walkers plan at departure and reconsider when the map or preferences change. A tile closed under a walker allows exit. Only actual arrivals on grass leave wear. Later trips can prefer worn ground and abandoned trails recover. The [session](lib/session.ts) records edits at their simulation ticks and runs an unedited comparison. Distances are grid units, with diagonal steps counting as √2. Crossings count finished trips that touched grass at least once. Worn tiles have more than 15% wear.

These are illustrative assumptions. There is no calibration against observed pedestrians, congestion model or collision avoidance. People can overlap. A disconnected map may never finish. While a run is active, compare arrival counts alongside the other measurements. Results for completed runs are easiest to compare.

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

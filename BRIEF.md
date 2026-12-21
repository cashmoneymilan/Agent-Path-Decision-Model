# Desire Path

**Goal** — A visitor from a short video sees a shortcut appear, interrupts it and tries another idea on their own.

**Status** — This release opens on fresh grass with four experiments, a blank map, live editing, walker inspection, repeat visits and replay. The public park is https://desire-path-simulation.vercel.app/. The original utility and Q-learning models are at /research.

**Decisions** — Keep the 20 × 20 pixel park and a fixed clock. Run at 4× until someone steps off the sidewalk, slow briefly, then speed back up. The opening cost is fictional. Walkers know the initial plan, learn changes up close, can copy one nearby walker and remember their last route. Whole map replays the same edits with immediate knowledge. The park stays editable throughout. Drawing after the last arrival calls the crowd back.

**What to try** — In the unedited local run, June, walker 10, steps onto grass first at 7.2 simulated seconds. With 100 walkers, 88 touch grass without a sign, 61 with a sign after 50 arrivals and 27 with a sign from the start. Widening the inside edge by ten tiles attracts 23 trips. Widening the outside attracts none. These are model outputs only.

**Lower sidewalk playtest** — After 100 unedited trips, add the lower sidewalk and six signs before the same people return. At the park midpoint, 13 of 100 took the lower sidewalk. Giving walkers only the new pavement layout in advance raised that to 100. A single sign and six signs yielded the same midpoint split, though 50 versus 46 trips touched grass. In the six-sign run, 66 changed their intended midpoint. Two immediately retraced a step. Disabling following removed both reversals while 58 still changed plans. In Whole map, 67 cut the right corner by one grass tile. Paving it reduced that to zero. These runs reconstruct the layout with controlled timing.

**Parked**

- Keep Pinewood as the opener. Try one more complex setting based on northeast Trinity Bellwoods in Toronto. Give walkers multiple entrances, destinations and forks. Hide the informal trail until the player can compare their run with the [City’s observations](https://www.toronto.ca/city-government/planning-development/construction-new-facilities/park-facility-projects/trinity-bellwoods-park-access-circulation-study/). Test rerouting after rain. No claim of accurate prediction.
- Preserve course changes. Explore how walkers recognize continuous pavement, respond to repeated signs and finish a step before following someone.
- Further maps, congestion, collisions, scoring and campaigns.

# Desire Path

**Goal** — A visitor from a short video sees a shortcut appear, interrupts it and tries another idea on their own.

**Status** — This release opens on fresh grass with four experiments, a blank map, live editing, walker inspection, repeat visits and replay. The public park is https://desire-path-simulation.vercel.app/. The original utility and Q-learning models are at /research.

**Decisions** — Keep the 20 × 20 pixel park and a fixed clock. Run at 4× until someone steps off the sidewalk, slow briefly, then speed back up. The opening cost is fictional. Walkers know the initial plan, learn changes up close, can copy one nearby walker and remember their last route. Whole map replays the same edits with immediate knowledge. The park stays editable throughout. Drawing after the last arrival calls the crowd back.

**What to try** — In the unedited local run, June, walker 10, steps onto grass first at 7.2 simulated seconds. With 100 walkers, 88 touch grass without a sign, 61 with a sign after 50 arrivals and 27 with a sign from the start. Widening the inside edge by ten tiles attracts 23 trips. Widening the outside attracts none. These are model outputs only.

**Parked** — More maps, congestion, collisions, scoring and campaigns. First watch an uncoached visitor play for two minutes and see if they invent a second experiment.

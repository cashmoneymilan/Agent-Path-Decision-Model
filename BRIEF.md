# Desire Path

**Goal** — Someone arriving from a short video can interrupt a shortcut, reopen it and try a second experiment of their own.

**Status** — The sandbox includes three experiments, a blank map, live editing, walker inspection, repeatable crowds and comparisons. The original utility and Q-learning views live at /research.

**Decisions** — Keep the 20 × 20 world, fixed clock and pixel park. Use deterministic individual route costs and actual footsteps. Preserve the original research separately. The public demo is https://desire-path-simulation.vercel.app/.

**Opening test** — In the original Fence run, the first nine walkers stayed on pavement. Walker 10 stepped onto grass at 7.2 simulated seconds. The current 14-second opening skips that moment. All 100 used some pavement and 88 also crossed the lawn.

**Sidewalk test** — With the same 100 walkers in The Fence, adding ten tiles along the outside of the upper sidewalk before the first arrival attracted zero walkers. The inside edge attracted 28. Adding that same inside strip at the opening frame (14 simulated seconds in) attracted seven, starting with walker 40. These are counts of people stepping on the added pavement.

**Parked for playtesting** — Proposals pending a build decision.

- Start on untouched grass at 4×, then slow as the shortcut forms. Keep editing available immediately.
- Let walkers discover a new fence or gap as it comes into view. Use the same crowd with instant knowledge for comparison. Inspect one walker to see which changes they know about.
- Try widening either edge before the first arrival. Keep more scenarios on hold until an uncoached visitor tries a second idea after two minutes.

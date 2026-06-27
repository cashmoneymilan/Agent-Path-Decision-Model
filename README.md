# Agent Path Decision Model

An interactive visualization of reinforcement learning agents navigating a grid — comparing utility-based decision making against Q-learning trained agents in real time.

## What This Is

Agent Path Decision Model is a browser-based simulation that lets you watch and compare two types of AI agents solve the same pathfinding problem:

- **Utility Agent** — follows a path scored by a hand-crafted utility function (balancing risk, norms, and safety levels)
- **Q-Learning Agent** — learns the optimal path through trial and error using a trainable Q-table

You can run training episodes, adjust hyperparameters, and see the agent's learned behavior reflected in Q-value heatmaps and learning curves — all without leaving the browser.

## Features

- Side-by-side agent comparison (utility vs. Q-learning)
- Interactive grid canvas with thermal cursor visualization
- Configurable training: learning rate, discount factor, epsilon, batch size, training speed
- Live Q-value heatmap across the grid
- Learning curve chart (episode reward over time)
- Pixel-minimap for grid navigation
- Help accordion with explanation of each mode

## How It Works

The grid has a start position, a goal, and an "official" path. The utility agent scores each possible action using configurable norm and safety levels. The Q-learning agent starts random and improves through `runEpisode()` calls — its Q-table updates are visualized as a heatmap so you can watch it learn.

## Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS + custom pixel UI components
- No external ML libraries — Q-learning implemented from scratch

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## License

MIT

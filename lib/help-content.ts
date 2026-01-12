// Shared documentation content for all help format prototypes

export interface HelpSection {
  id: string
  title: string
  content: string
  subsections?: { title: string; content: string }[]
}

export const HELP_SECTIONS: HelpSection[] = [
  {
    id: "overview",
    title: "What is This?",
    content: `A "desire path" is an informal trail created by foot traffic - like that worn patch across a lawn where people cut corners instead of following the sidewalk.

This simulation models the decision-making process: should an agent take the shortcut (desire path) or follow the official route?

Two different AI approaches compete:
• Utility Model: Uses fixed psychological parameters to calculate decision probability
• Q-Learning: Learns optimal behavior through trial-and-error over many episodes`,
  },
  {
    id: "utility-model",
    title: "Utility Model",
    content: `The utility model calculates a "decision drive" score that determines the probability of taking the shortcut.

The core equation:
  U(shortcut) - U(official) = κ·ΔT - η·N - ρ·S + h·H

Where:
• κ (kappa) = Time Sensitivity: How much the agent values saving time
• η (eta) = Norm Aversion: How much the agent cares about breaking rules
• ρ (rho) = Risk Aversion: How much the agent avoids danger
• h = Habit Strength: Boost from having taken shortcuts before`,
    subsections: [
      {
        title: "Parameters",
        content: `κ (Time Sensitivity): 0-1
Higher values make the agent prioritize time savings. At κ=1, even small shortcuts are tempting.

η (Norm Aversion): 0-1
How much "No Trespassing" signs matter. At η=1, the agent strongly avoids rule-breaking.

ρ (Risk Aversion): 0-1
Sensitivity to physical danger. At ρ=1, any risk makes the shortcut unappealing.

h (Habit Strength): 0-1
If the agent took a shortcut before, this boosts the next shortcut probability.`,
      },
      {
        title: "Environment Factors",
        content: `ΔT (Time Advantage): How many steps shorter the shortcut is (2/5/8)

Norm Level:
• None: No signs, no penalty
• Soft: "Please use sidewalk" - small penalty
• Strict: "No Trespassing" - large penalty

Safety Level:
• Safe: Clear path, no penalty
• Some Risk: Uneven ground, small penalty
• Dangerous: Hazards present, large penalty`,
      },
    ],
  },
  {
    id: "q-learning",
    title: "Q-Learning Model",
    content: `Q-Learning is a reinforcement learning algorithm. Instead of using fixed parameters, the agent learns which states lead to good outcomes through experience.

The agent maintains a "Q-table" mapping each state-action pair to an expected value. Over time, it learns which situations favor shortcuts vs official paths.`,
    subsections: [
      {
        title: "State Space",
        content: `The agent observes 4 variables:
• ΔT Level: small / medium / large (3 values)
• Norm Level: none / soft / strict (3 values)
• Safety Level: safe / some_risk / dangerous (3 values)
• Last Action: took shortcut / followed official (2 values)

Total: 3 × 3 × 3 × 2 = 54 unique states`,
      },
      {
        title: "Actions & Rewards",
        content: `Two possible actions:
• take_shortcut: Go via desire path
• follow_official: Stay on sidewalk

Reward structure:
+ Time bonus: Proportional to steps saved
- Norm penalty: Based on signage level
- Safety penalty: Based on hazard level
+ Goal bonus: Fixed reward for reaching destination

The agent learns to maximize cumulative reward over episodes.`,
      },
      {
        title: "Parameters",
        content: `α (Learning Rate): 0-1
How quickly new experiences override old knowledge. High α = fast but unstable learning.

γ (Discount Factor): 0-1
How much future rewards matter vs immediate rewards. High γ = more forward-thinking.

ε (Exploration Rate): 0-1
Probability of trying random actions vs exploiting known best actions. Decays over time.`,
      },
    ],
  },
  {
    id: "compare-mode",
    title: "Compare Mode",
    content: `Compare mode runs both models on the same state to see if they agree.

Use "Compare Episode" to:
1. Run the utility model with current parameter settings
2. Query the Q-learning agent's learned policy
3. Compare their decisions

The Statistics tab tracks agreement rate over multiple comparisons. The History tab shows the last 10 decisions side-by-side.

Disagreements reveal where learned experience differs from fixed psychological assumptions.`,
  },
  {
    id: "visualizations",
    title: "Understanding the Visualizations",
    content: `Grid Canvas: Shows the environment with official path (gray) and shortcut (green). After running an episode, the chosen path is highlighted.

Decision Components: Shows how each factor contributes to the decision:
• Bar = relative weight (proportion of total influence)
• [abs] badge = raw contribution value
• Positive values favor shortcut, negative favor official

Q-Value Heatmap: In Q-Learning mode, shows which states the agent prefers shortcuts (green) vs official paths (red).

Learning Curve: Tracks reward and shortcut rate over training episodes.`,
  },
]

// Helper to get a single section
export function getSection(id: string): HelpSection | undefined {
  return HELP_SECTIONS.find((s) => s.id === id)
}

// Helper to get all section titles for navigation
export function getSectionTitles(): { id: string; title: string }[] {
  return HELP_SECTIONS.map((s) => ({ id: s.id, title: s.title }))
}

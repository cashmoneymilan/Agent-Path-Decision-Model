import { line } from "./atlas"
import { grid } from "./grid"
import type { MapName, Park } from "./park"

// These are manually registered samples on a stylized grid. Keep them
// outside route planning, social cues and the wear calculation.
const references = {
  trinity: {
    title: "Toronto’s informal trails",
    source: "City of Toronto · p. 18",
    url: "https://www.toronto.ca/wp-content/uploads/2026/12/94e6-Trinity-Bellwoods-Park-Access-Circulation-Study.pdf#page=18",
    note: "Two informal trails from the city’s 2026 study. East is up. Locations are approximate.",
    rows: [
      // East is up. Sample between the top gates, and between the
      // bowl and the circular walk immediately below the ball diamonds.
      { label: "Gore Vale edge", tiles: line([6, 2], [29, 2]) },
      { label: "East field", tiles: line([16, 10], [23, 10]) },
    ],
  },
  central: {
    title: "Central Park walkways",
    source: "Central Park Conservancy · p. 2",
    url: "https://assets.centralparknyc.org/pdfs/tours/Self-Guided-South-End-Tour-EN.pdf#page=2",
    note: "Selected paths on the Conservancy’s South End map. These are built walkways, with no visitor counts.",
    rows: [
      { label: "Gapstow crossing", tiles: line([17, 14], [22, 14]) },
      { label: "Pond’s south bank", tiles: line([11, 27], [14, 29], [21, 29], [24, 28]) },
    ],
  },
}
export const referenceFor = (name: MapName) =>
  name === "trinity" || name === "central" ? references[name] : null
export const footfalls = (p: Park) => (p.name === "trinity" ? p.grassVisits : p.visits)
export const MIN_TRIPS = 3
export function compareRoutes(p: Park) {
  const ref = referenceFor(p.name)
  if (!ref) return []
  const traffic = footfalls(p),
    { edges } = grid(p.size)
  return ref.rows.map(({ label, tiles }) => {
    const hits = tiles.filter(
      (i) => traffic[i] >= MIN_TRIPS || edges[i].some((e) => e.d === 1 && traffic[e.to] >= MIN_TRIPS),
    )
    return { label, matched: hits.length, samples: tiles.length }
  })
}

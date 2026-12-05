export type Mission = { id: string; title: string; category: string; brief: string; materials: string; test: string; idea: string }
export const missions: Mission[] = [
  { id: 'shade', title: 'Build a cooler block', category: 'Urban heat', brief: 'Give a sunny patch of pavement some shade. Make a model canopy from scraps and see where its shadow falls.', materials: 'Corrugated cardboard, scrap paper, wooden offcuts', test: 'Mark the shadow with the light in two different positions. Which design shades the most pavement?', idea: 'Offline design prompt: Pick a scrap that already holds a curve. Where could the curve act as both a roof and its own support? Compare how far its shadow moves against a flat piece of the same size.' },
  { id: 'seed', title: 'Give seedlings a second home', category: 'Community gardens', brief: 'Make a seedling pot that drains easily and can survive the trip from a classroom windowsill to a garden bed.', materials: 'Clean bottles, cartons, used nursery pots', test: 'Pour the same amount of water into two pots and compare how quickly each drains.', idea: 'Offline design prompt: Look for pieces that already nest together. Could the inside piece carry a seedling while the outside one catches drainage on a windowsill?' },
  { id: 'water', title: 'Catch the next rainfall', category: 'Water conservation', brief: 'Build a miniature roof and catch the runoff before it reaches the gutter. Use the collected water on plants.', materials: 'Clean bottles, containers, tubing', test: 'Pour a measured amount onto the model roof. Compare what goes in with what the collector catches.', idea: 'Offline design prompt: Find an existing seam, channel, or rim in the materials. Could it guide the first trickle into a small collector before a larger one fills? Test with a measured pour.' },
  { id: 'class', title: 'Keep supplies in circulation', category: 'School reuse', brief: 'Turn leftover packaging into a shared station for pencil stubs, spare rulers and half-used notebooks.', materials: 'Packaging, damaged folders, stationery', test: 'Ask a classmate to find and return three items. Change any compartment that makes the task harder.', idea: 'Offline design prompt: Choose a scrap with an existing slot or fold. Could the organizer change shape when the class runs low on one kind of supply? Try a three-item retrieval test.' },
  { id: 'public-space', title: 'Make a shared space work harder', category: 'Sustainable public spaces', brief: 'Prototype a small improvement for a park, bus stop or public square using clean reclaimed materials. Keep it lightweight and test it as a tabletop model.', materials: 'Clean packaging, fabric offcuts, cardboard, reusable containers', test: 'Ask a peer to use the model for its intended purpose and note one change that would make it clearer or more useful.', idea: 'Offline design prompt: Reuse a material feature such as a fold, pocket or reflective surface to solve a small comfort or wayfinding problem in a shared place.' },
]
export type Entry = { id: string; mission: string; author: string; title: string; description: string; scores: number[] }
export function score(description: string, previous: string[], checks: boolean[]) {
  const terms = (value: string) => new Set((value.toLowerCase().match(/[a-z]{4,}/g) || []).filter(word => !['with', 'from', 'this', 'that', 'will', 'then', 'using', 'into'].includes(word)))
  const current = terms(description)
  const similarity = previous.map(value => {
    const other = terms(value)
    return [...current].filter(word => other.has(word)).length / Math.max(1, new Set([...current, ...other]).size)
  })
  return [Math.round(100 * (1 - Math.max(0, ...similarity))), ...checks.map(checked => checked ? 100 : 0)]
}
export function total(scores: number[]) {
  return Math.round(scores.reduce((sum, value, index) => sum + value * [0.4, 0.25, 0.2, 0.15][index], 0))
}

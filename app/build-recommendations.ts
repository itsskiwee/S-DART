export type BuildRecommendation = { id: string; objects: string[]; title: string; idea: string; test: string; theme: string }

// Synthetic example recipes power transparent local matching. They are not model training data.
export const buildExamples: BuildRecommendation[] = [
  { id: 'bottle-planter', objects: ['bottle', 'cup', 'potted plant'], title: 'Window-sill seedling station', idea: 'Use a clean bottle or cup as a removable outer catch tray around a small planter.', test: 'Add the same measured pour to two versions and compare how much drains into the tray.', theme: 'Community gardens' },
  { id: 'bottle-water-guide', objects: ['bottle', 'cup'], title: 'Rainwater pour guide', idea: 'Shape a clean bottle into a tabletop channel that guides water into a cup-sized collector.', test: 'Pour the same small amount from two directions and see whether it reaches the collector.', theme: 'Water conservation' },
  { id: 'bottle-canopy', objects: ['bottle', 'umbrella', 'chair'], title: 'Mini shade canopy', idea: 'Use a curved bottle surface or umbrella fabric as a canopy over a model resting spot.', test: 'Move a light source and compare the shaded area at two angles.', theme: 'Urban heat' },
  { id: 'book-display', objects: ['book', 'chair'], title: 'Pop-up reading display', idea: 'Turn a sturdy book cover or seat-shaped object into a small tilted display stand for a shared space.', test: 'Ask someone to place and retrieve a book without the stand sliding.', theme: 'Sustainable public spaces' },
  { id: 'box-organizer', objects: ['book', 'backpack', 'suitcase'], title: 'Portable supply sorter', idea: 'Use a bag or case as the outer shell and book-sized dividers to sort shared classroom supplies.', test: 'Ask a classmate to find and return three items, then adjust confusing sections.', theme: 'Circular schools' },
  { id: 'cup-seedling', objects: ['cup', 'bowl', 'potted plant'], title: 'Nested seedling carrier', idea: 'Nest a small plant cup inside a wider bowl so it stays upright and catches drips during a short move.', test: 'Carry the empty model along a short route and check whether it tips or leaks.', theme: 'Community gardens' },
  { id: 'umbrella-sign', objects: ['umbrella', 'book'], title: 'Weather-aware notice hood', idea: 'Reuse a curved waterproof surface as a small hood over a paper notice in a scale model.', test: 'Use a gentle fan and a light sprinkle to see whether the paper stays readable.', theme: 'Sustainable public spaces' },
  { id: 'scissors-paper', objects: ['scissors', 'book'], title: 'Scrap-paper reuse kit', idea: 'Create a small organizer for reusable paper pieces, with a safe storage slot for classroom scissors.', test: 'Have a peer sort three paper sizes and return the scissors safely.', theme: 'Circular schools' },
  { id: 'bowl-watering', objects: ['bowl', 'cup', 'potted plant'], title: 'Measured watering set', idea: 'Use a bowl as a catch basin and a cup as a repeatable measure for a classroom plant test.', test: 'Pour equal cupfuls into two model pots and compare drainage.', theme: 'Water conservation' },
  { id: 'chair-wayfinding', objects: ['chair', 'backpack', 'suitcase'], title: 'Portable event marker', idea: 'Combine a stable base shape with a visible panel to make a small reusable direction marker.', test: 'Show it from two directions and ask a peer which way it points.', theme: 'Sustainable public spaces' },
  { id: 'vase-planter', objects: ['vase', 'bottle', 'potted plant'], title: 'Self-catching planter sleeve', idea: 'Use a vessel as a decorative outer sleeve around a smaller pot, leaving room to catch runoff.', test: 'Pour a measured amount and check whether water stays inside the outer sleeve.', theme: 'Community gardens' },
  { id: 'clock-shadow', objects: ['clock', 'book', 'umbrella'], title: 'Sun-and-shadow study model', idea: 'Make a simple display that pairs a reused upright surface with a marked base to observe shadow movement.', test: 'Record where the shadow falls at two different light positions.', theme: 'Urban heat' },
  { id: 'sports-ball-seat', objects: ['sports ball', 'chair'], title: 'Soft-seat comfort study', idea: 'Use a ball shape as a scale model to test how a rounded support changes a seat concept.', test: 'Compare two paper seat models for stability and comfort using a small object as a load.', theme: 'Sustainable public spaces' },
  { id: 'handbag-toolkit', objects: ['handbag', 'backpack', 'scissors'], title: 'Garden tool return kit', idea: 'Turn a small bag into a portable organizer with marked places for shared lightweight tools.', test: 'Ask a peer to return each tool to its marked place after a pretend garden task.', theme: 'Community gardens' },
  { id: 'bottle-shade-screen', objects: ['bottle', 'umbrella', 'book'], title: 'Reflect-and-shade screen', idea: 'Compare a curved or light-colored reclaimed surface as a model screen for a sunny desk or window.', test: 'Place the model between a lamp and paper, then compare light and shade positions.', theme: 'Urban heat' },
  { id: 'cup-sorting', objects: ['cup', 'bowl', 'book'], title: 'Reusable sorting station', idea: 'Arrange cups or bowls into compartments on a flat reused base for sorting small classroom items.', test: 'Have someone sort and retrieve a few mixed items without instructions.', theme: 'Circular schools' },
  { id: 'suitcase-garden', objects: ['suitcase', 'bottle', 'potted plant'], title: 'Mobile garden tray', idea: 'Use a case as the outline for a mobile garden display, with smaller containers holding the plants.', test: 'Move the empty model over a short route and check whether containers stay in place.', theme: 'Community gardens' },
  { id: 'book-canopy', objects: ['book', 'chair', 'umbrella'], title: 'Fold-out shade study', idea: 'Use a hinged cover or fabric curve to explore a foldable canopy for a small shared seating area.', test: 'Open and close it several times, then compare shadow coverage at two angles.', theme: 'Urban heat' },
]

export function recommendBuilds(labels: string[], limit = 3) {
  const found = new Set(labels.map(label => label.toLowerCase()))
  return buildExamples.map(example => {
    const matched = example.objects.filter(object => found.has(object))
    return { ...example, matchedObjects: matched, matchCount: matched.length, fit: matched.length / example.objects.length }
  }).filter(example => example.matchCount > 0)
    .sort((a, b) => b.matchCount - a.matchCount || b.fit - a.fit || a.id.localeCompare(b.id))
    .slice(0, limit)
}

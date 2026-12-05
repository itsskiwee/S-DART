export type SeedPrompt = { id: string; theme: string; level: 'Quick start' | 'Stretch'; prompt: string }

// Synthetic classroom starters: fictional design scenarios, not evidence or impact claims.
export const challengePrompts: SeedPrompt[] = [
  { id: 'heat-01', theme: 'Urban heat', level: 'Quick start', prompt: 'A sunny bus stop has nowhere to rest while waiting. Prototype a small shade feature from reclaimed packaging and test where its shadow falls.' },
  { id: 'heat-02', theme: 'Urban heat', level: 'Stretch', prompt: 'A school courtyard has one hot seating area and one shaded area. Design a movable shade model that students can reposition as the sun moves.' },
  { id: 'heat-03', theme: 'Urban heat', level: 'Quick start', prompt: 'A community notice board gets direct afternoon sun. Reuse objects to make a small shade hood that still lets people read the notices.' },
  { id: 'heat-04', theme: 'Urban heat', level: 'Stretch', prompt: 'A sunny sidewalk has a narrow planting strip. Design a tabletop canopy that shades the soil without blocking access to the path.' },
  { id: 'heat-05', theme: 'Urban heat', level: 'Quick start', prompt: 'A library window ledge gets very warm. Create a removable model screen from clean reclaimed materials and compare light behind it.' },
  { id: 'heat-06', theme: 'Urban heat', level: 'Stretch', prompt: 'A small public square needs a temporary cool resting spot. Build a scale model that balances shade, visibility and a clear walking route.' },
  { id: 'water-01', theme: 'Water conservation', level: 'Quick start', prompt: 'A classroom plant is often overwatered. Make a simple visible catch tray from reused objects and test whether it shows excess water.' },
  { id: 'water-02', theme: 'Water conservation', level: 'Stretch', prompt: 'A garden bed sits below a small roof edge. Model a rain guide that directs a pour into a container without splashing soil.' },
  { id: 'water-03', theme: 'Water conservation', level: 'Quick start', prompt: 'A watering can is awkward for younger students to carry. Prototype a lighter grip or pour guide using safe reclaimed materials.' },
  { id: 'water-04', theme: 'Water conservation', level: 'Stretch', prompt: 'A school garden needs a way to compare how much water reaches two planters. Design a clear, low-cost model for a fair pour test.' },
  { id: 'water-05', theme: 'Water conservation', level: 'Quick start', prompt: 'A pot leaks onto a windowsill. Reuse a container or packaging piece to catch runoff and make it easy to empty.' },
  { id: 'water-06', theme: 'Water conservation', level: 'Stretch', prompt: 'A rain barrel model needs an overflow route. Build a tabletop version that directs excess water away from a pretend doorway.' },
  { id: 'garden-01', theme: 'Community gardens', level: 'Quick start', prompt: 'Seedlings need to move from a classroom to a garden. Design a reusable carrier that keeps small pots upright.' },
  { id: 'garden-02', theme: 'Community gardens', level: 'Stretch', prompt: 'Garden tools are hard to find during a shared work session. Make a portable organizer from reclaimed objects that returns tools to the same place.' },
  { id: 'garden-03', theme: 'Community gardens', level: 'Quick start', prompt: 'A plant label falls over after watering. Create a reusable marker holder that stays visible without pressing into the stem.' },
  { id: 'garden-04', theme: 'Community gardens', level: 'Stretch', prompt: 'A shared garden has limited bench space for seedlings. Design a stackable nursery tray model that allows drainage and easy counting.' },
  { id: 'garden-05', theme: 'Community gardens', level: 'Quick start', prompt: 'Gardeners need to carry a small amount of compost. Turn a clean discarded container into a scoop with a comfortable grip.' },
  { id: 'garden-06', theme: 'Community gardens', level: 'Stretch', prompt: 'A garden bed is difficult to reach from one side. Build a scale tool extender or planting guide and ask a peer to try it safely.' },
  { id: 'school-01', theme: 'Circular schools', level: 'Quick start', prompt: 'Half-used notebooks and loose paper need a second life. Make a sorting station that makes reuse easy to understand.' },
  { id: 'school-02', theme: 'Circular schools', level: 'Stretch', prompt: 'A classroom has many short pencils and few sharpeners. Design a shared pencil station with a clear return spot and test retrieval.' },
  { id: 'school-03', theme: 'Circular schools', level: 'Quick start', prompt: 'Students often lose reusable art supplies. Build a portable return tray from reclaimed packaging with simple visual labels.' },
  { id: 'school-04', theme: 'Circular schools', level: 'Stretch', prompt: 'A classroom swap shelf becomes cluttered. Prototype a modular display that helps users sort items by size without adding new plastic.' },
  { id: 'school-05', theme: 'Circular schools', level: 'Quick start', prompt: 'A group project needs shared scraps sorted by type. Make a tabletop organizer that can be folded flat after class.' },
  { id: 'school-06', theme: 'Circular schools', level: 'Stretch', prompt: 'A school wants to reuse packaging for project materials. Design an intake station that shows what is accepted and where pieces go.' },
  { id: 'space-01', theme: 'Sustainable public spaces', level: 'Quick start', prompt: 'A park visitor needs a dry place for a small book on a damp bench. Prototype a removable surface using reclaimed material.' },
  { id: 'space-02', theme: 'Sustainable public spaces', level: 'Stretch', prompt: 'A public square has a confusing path around a temporary event. Build a reusable tabletop wayfinding marker that stays visible from two directions.' },
  { id: 'space-03', theme: 'Sustainable public spaces', level: 'Quick start', prompt: 'A community notice gets damaged by wind. Reuse objects to create a small display stand that stays upright in a gentle fan test.' },
  { id: 'space-04', theme: 'Sustainable public spaces', level: 'Stretch', prompt: 'A shared outdoor table needs a place for reusable cups during an event. Design a portable organizer that does not block seating.' },
  { id: 'space-05', theme: 'Sustainable public spaces', level: 'Quick start', prompt: 'People leave small litter near a picnic spot. Prototype a tabletop reminder or sorting aid that makes the next action obvious.' },
  { id: 'space-06', theme: 'Sustainable public spaces', level: 'Stretch', prompt: 'A community cleanup needs a way to carry lightweight tools between locations. Build a reusable carrier and test it with a peer.' },
]

export const promptThemes = [...new Set(challengePrompts.map(item => item.theme))]

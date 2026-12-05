# Object Remix Challenge — Approved Implementation Design

**Status:** Approved for incremental implementation.

## Guiding principle

Krillion drives participation. tldraw enables invention. AI assists engineering. Optional hardware provides experimental evidence. Communities benefit. S-DART remains a Krillion-inspired competitive circular engineering platform for students, not a generic AI upcycling assistant.

## End-to-end flow

**Scan → Select Challenge → Design in tldraw → Evaluate → Refine → Generate Blueprint → Build → Submit → Rank.**

1. Scan and select object photos using the existing camera transport and photo inbox; place selected photos onto the existing tldraw canvas automatically.
2. Choose a community mission or free-build. Feature city sustainability missions prominently: urban heat, water conservation, community gardens, circular schools, sustainable public spaces.
3. Enter a niche prompt or use the mission brief. The participant must first create their own invention in tldraw, with notes by text or voice. Persist canvas iterations and drafts.
4. Evaluate the participant-created design. AI concepts remain optional and are available as assistance; label assisted submissions and record provenance. Insert feedback as editable tldraw elements.
5. Refine the participant's design and evaluate it again, retaining distinct iterations.
6. Generate a structured assembly blueprint from participant design data, render it safely as text/components, and state assumptions. Do not treat generated instructions as safety certification.
7. Distinguish proposed designs, completed physical builds, self-reported measurements, and sensor-recorded measurements. Experimental ESP32 readings may be attached but hardware is never needed for gameplay, score, blueprint, or submission.
8. Submit and rank using browser-local challenge results. Explicitly disclose local-only persistence and leaderboard limits; do not imply global multiplayer.

## Challenge evaluation rubric

Store separately from the existing submission rubric, with rubric version and provenance:

| Dimension | Points |
| --- | ---: |
| Originality and rarity | 35 |
| Resourcefulness | 25 |
| Buildability | 20 |
| Community usefulness and prompt fit | 15 |
| Visual coherence | 5 |
| **Total** | **100** |

Assess semantic rarity against available actual submissions where possible. Do not invent population percentages. If there are insufficient comparable submissions, mark originality provisional and explain that limitation. Keep existing submission scores intact.

## Interface and technical approach

Retain S-DART's existing identity, layouts, camera transport, photo inbox, mission submissions, local drafts, and working features. Use restrained acrylic-inspired accents only where useful; maintain contrast, keyboard access, reduced motion and responsive layouts. Make tldraw the central challenge workspace; place selected image assets, notes, AI feedback and preserved revisions on it. Do not refactor unrelated code.

Extend the existing assist API with validated structured challenge modes/data. Keep AI credentials server-side. Render blueprints from validated structured fields rather than unsafe HTML. Provide honest offline fallback. Browser-local storage is acceptable for this MVP; communicate that entries are browser-specific and do not sync as a global competition. Preserve optional ESP32 integration points without scoring hardware access as an advantage.

## Acceptance criteria

- Full flow works on phone and desktop, with selected inventory on canvas, participant-first design, optional distinctly labeled AI assistance, evaluation/refinement, blueprint, build status, submission and local rank.
- Challenge scoring matches the weights above and is stored separately from the unchanged legacy rubric. Rarity uses actual local submissions and is provisional without enough comparisons; no fabricated population statistics.
- Canvas work and challenge state persist. Iterations remain distinguishable. Feedback becomes editable canvas content.
- Structured blueprint data validates and renders safely. API rejects malformed and oversized input. AI-disabled mode clearly indicates its limits.
- Mission and free-build modes work; existing camera, inbox, mission submission, local draft and Experimental Lab functions continue to work.
- Accessibility, mobile responsiveness and browser-local leaderboard limits are communicated.
- Measurements identify their source; environmental statistics are never invented; AI output is not a safety certification.

## Incremental delivery

1. Add challenge rubric/evaluation data model and focused acceptance tests.
2. Add challenge entry and participant-first canvas flow, reusing existing capture/inbox and tldraw.
3. Add validated evaluation API mode and explicit offline/provenance states.
4. Add refinements, safe structured blueprint, build evidence and challenge submission/ranking.
5. Verify responsive behavior, persistence, accessibility, API validation, offline behavior and compatibility with existing features.

## Out of scope

Global leaderboard synchronization or multiplayer, mandatory hardware, automatic proof of environmental impact, safety certification, unrelated visual redesign, and replacement of the existing submission rubric.

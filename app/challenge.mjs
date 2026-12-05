export const CHALLENGE_RUBRIC_VERSION = '1.0.0'
export const CHALLENGE_WEIGHTS = [35, 25, 20, 15, 5]

export function evaluateChallenge({ originality, resourcefulness, buildability, usefulness, visualCoherence, comparisons = 0 }) {
  const dimensions = [originality, resourcefulness, buildability, usefulness, visualCoherence]
  if (dimensions.some(value => !Number.isFinite(value) || value < 0 || value > 100)) throw new Error('Scores must be from 0 to 100.')
  return {
    rubricVersion: CHALLENGE_RUBRIC_VERSION,
    provenance: 'AI-assisted evaluation; not a safety certification',
    components: dimensions.map((value, index) => ({ score: Math.round(value * CHALLENGE_WEIGHTS[index] / 100), outOf: CHALLENGE_WEIGHTS[index] })),
    total: Math.round(dimensions.reduce((sum, value, index) => sum + value * CHALLENGE_WEIGHTS[index] / 100, 0)),
    originalityStatus: comparisons < 3 ? 'provisional' : 'compared-with-local-submissions',
    comparisonCount: comparisons,
  }
}

export function validateChallengeRequest(body) {
  return !!body && typeof body === 'object' && body.mode === 'challenge-evaluate' &&
    typeof body.prompt === 'string' && body.prompt.trim().length > 0 && body.prompt.length <= 8000 &&
    typeof body.design === 'string' && body.design.trim().length > 0 && body.design.length <= 30000 &&
    (!body.photo || (typeof body.photo === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(body.photo) && body.photo.length <= 6000000))
}

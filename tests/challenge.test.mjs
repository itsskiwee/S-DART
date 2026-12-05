import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateChallenge, validateChallengeRequest } from '../app/challenge.mjs'

test('challenge evaluation applies the requested weighted point caps', () => {
  const result = evaluateChallenge({ originality: 100, resourcefulness: 100, buildability: 100, usefulness: 100, visualCoherence: 100, comparisons: 4 })
  assert.equal(result.total, 100)
  assert.deepEqual(result.components.map(item => item.outOf), [35, 25, 20, 15, 5])
  assert.equal(result.originalityStatus, 'compared-with-local-submissions')
})

test('challenge originality stays provisional with too few actual comparisons', () => {
  const result = evaluateChallenge({ originality: 72, resourcefulness: 80, buildability: 80, usefulness: 80, visualCoherence: 80, comparisons: 2 })
  assert.equal(result.originalityStatus, 'provisional')
  assert.equal(result.comparisonCount, 2)
})

test('challenge API validation rejects empty or oversized designs', () => {
  assert.equal(validateChallengeRequest({ mode: 'challenge-evaluate', prompt: 'Urban heat', design: 'My shade canopy' }), true)
  assert.equal(validateChallengeRequest({ mode: 'challenge-evaluate', prompt: '', design: 'x' }), false)
  assert.equal(validateChallengeRequest({ mode: 'challenge-evaluate', prompt: 'x', design: 'x'.repeat(30001) }), false)
})

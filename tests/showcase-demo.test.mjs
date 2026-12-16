import test from 'node:test'
import assert from 'node:assert/strict'
import { randomCompetitorScore, randomRoughEntryScore } from '../app/showcase-demo-data.mjs'

test('synthetic competitors get varied scores below 100', () => {
  assert.equal(randomCompetitorScore(() => 0), 58)
  assert.equal(randomCompetitorScore(() => 0.99), 95)
  assert.notEqual(randomCompetitorScore(() => 0.2), randomCompetitorScore(() => 0.8))
})

test('rough personal showcase entries get deliberately low varied scores', () => {
  assert.equal(randomRoughEntryScore(() => 0), 12)
  assert.equal(randomRoughEntryScore(() => 0.99), 39)
  assert.notEqual(randomRoughEntryScore(() => 0.2), randomRoughEntryScore(() => 0.8))
})

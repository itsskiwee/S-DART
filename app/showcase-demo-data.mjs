function randomScore(random, minimum, maximum) {
  const value = Math.max(0, Math.min(0.999999999, Number(random())))
  return minimum + Math.floor(value * (maximum - minimum + 1))
}

export function randomCompetitorScore(random = Math.random) {
  return randomScore(random, 58, 95)
}

export function randomRoughEntryScore(random = Math.random) {
  return randomScore(random, 12, 39)
}

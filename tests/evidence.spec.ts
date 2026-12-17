import { expect, test } from '@playwright/test'
import { answer, sources, survey, TARGET } from '../apps/web/src/evidence'

test('noon projection and inverse survey preserve the unrounded triangle', () => {
  expect(TARGET).toBeCloseTo(31.582, 3)
  expect(survey(TARGET).angle).toBeCloseTo(7.2, 9)
  expect(survey(TARGET).circumference).toBeCloseTo(250000, 6)
  expect(survey(TARGET, 5040).circumference).toBeCloseTo(252000, 6)
  expect(survey(250).angle).toBeCloseTo(45, 8)
  for (const invalid of [0, -1, NaN, Infinity]) expect(survey(invalid).circumference).toBeNull()
})

test('catalogue preserves uncertainty and a bounded answer set', () => {
  expect(answer('Did the original survive?').text).toContain('lost')
  expect(answer('Did he use 5,040 stadia?').text).toContain('thought experiment')
  expect(answer('How many kilometres?').text).toContain('disputed')
  expect(answer('Who recorded the figures?').action).toBe('sources')
  expect(answer('How does the shadow work?').action).toBe('diagram')
  expect(answer('Change the distance').action).toBe('distance')
  expect(answer('How much did a papyrus cost?').action).toBe('none')
  expect(sources.every(item => new URL(item.url).protocol === 'https:')).toBe(true)
})

test('the catalogue answers prompts encountered on the walk', () => {
  expect(answer('How large is the Earth?').text).toContain('250,000')
  expect(answer('Why 31.58 mm?').text).toContain('250 × tan')
  expect(answer('Who was Eratosthenes?').text).toContain('Library of Alexandria')
})

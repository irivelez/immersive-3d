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

test('the two missing works and the ancient unit have separate catalogue entries', () => {
  for(const q of ['What survives of Eratosthenes’ book?', 'Is his treatise lost?', 'What vanished from the text about Earth?']){
    expect(answer(q).text).toMatch(/Eratosthenes.*treatise.*lost/)
    expect(answer(q).text).not.toContain('375')
  }
  for(const q of ['What did the lost papyrus say?', 'Who wrote the book?', 'What remains of the scroll?'])
    expect(answer(q).text).toContain('Chaerephon')
  expect(answer('What are stadia?').text).toContain('plural of stadion')
  expect(answer('How far apart were Alexandria and Syene?').text).toContain('5,000 stadia')
  expect(answer('Why 252,000 stadia?').text).toContain('Strabo')
  expect(answer('Why are the shadows different at noon?').action).toBe('diagram')
  expect(answer('Explain the shadow at Syene.').text).toContain('summer solstice')
})

test('the local catalogue distinguishes the two losses, the house floor and the imagined reader', () => {
  expect(answer('What vanished from a book?').text).toMatch(/Athenaeus.*375 lines/)
  expect(answer('What survives of the original treatise?').text).toContain('Eratosthenes')
  expect(answer('Who is the woman in blue?').text).toContain('imagined')
  expect(answer('What year is this?').text).toContain('240 BCE')
  expect(answer('What time is the shadow measured?').text).toContain('noon')
  expect(answer('Who ruled Alexandria?').text).toContain('Ptolemy III')
  expect(answer('When did Eratosthenes measure Earth?').text).toContain('uncertain')
  expect(answer('Where was the lighthouse of Pharos?').text).toMatch(/right as ships entered.*left of the channel.*imagined/)
  expect(answer('What is the rosette?').text).toContain('house')
  expect(answer('Why is the floor red?').text).toContain('house')
  expect(answer('Was this the real Library?').text).toContain('plan is unknown')
  const citations=['How were the rolls found on shelves?','Could they see the sea?','The hall','The red floor','How many marks?']
  for(const question of citations)expect(answer(question).citation?.url).toMatch(/^https:\/\//)
})

test('the white arc and the shadow are distinct millimetre readings', () => {
  for (const q of ['Why 28.15 mm on the track?', '28,15 mm?', 'How many millimetres is the gap?', '560 mm?']) {
    const reply = answer(q)
    expect(reply.action).toBe('distance')
    expect(reply.text).toMatch(/outer track.*560 mm.*28\.15 mm/)
  }
  expect(answer('What makes the 31.58 mm shadow?').action).toBe('diagram')
  expect(answer('How many millimetres is the noon shadow?').text).toContain('250 × tan')
})

test('the catalogue explains the sign of a shorter trial separately from the positive excess', () => {
  for (const q of ['What does −2.88° mean?', 'Why -2,88°?', 'negative 2.88?', '4,960 stadia', '248,000']) {
    const reply = answer(q)
    expect(reply.action).toBe('distance')
    expect(reply.text).toMatch(/4,960.*248,000.*anticlockwise.*−2\.88°/)
  }
  expect(answer('Why +2.88°?').text).toContain('clockwise by 0.8%')
  expect(answer('How many stadia for 252,000?').text).toContain('Strabo')
})

import { hall } from './world'

const radians = hall.sunAngle * Math.PI / 180
// Unit direction toward the noon sun inside the aperture. The table stands in
// its own light well. The ambient architecture can have a different key light.
export const sun = { x: -Math.sin(radians), y: Math.cos(radians), z: 0 }
export const TARGET = -1000 * hall.needle * sun.x / sun.y
export const ARC = 5_000
export const RECORDED = 252_000

export function survey(mm: number, distance = ARC): { angle: number; circumference: number | null } {
  if (!(mm > 0 && Number.isFinite(mm))) return { angle: 0, circumference: null }
  const angle = Math.atan2(mm, 1000 * hall.needle) * 180 / Math.PI
  const result = distance * 360 / angle
  return { angle, circumference: result > 0 && Number.isFinite(result) ? result : null }
}

export const sources = [
  {
    name: 'Cleomedes · The later account',
    url: 'https://www.britannica.com/biography/Eratosthenes',
    detail: 'An idealized arc of 5,000 stadia spans one fiftieth of a circle. That gives 250,000 stadia. Britannica summarizes the method.',
  },
  {
    name: 'Strabo · Geography 2.5.7',
    url: 'https://www.perseus.tufts.edu/hopper/text?doc=Strab.+2.5.7',
    detail: 'Strabo gives 252,000 stadia for Earth’s circumference, attributing this figure to Eratosthenes.',
  },
  {
    name: 'University of St Andrews · Eratosthenes',
    url: 'https://mathshistory.st-andrews.ac.uk/Biographies/Eratosthenes/',
    detail: 'The original treatise is lost. Scholars disagree about the length of the stadion he used.',
  },
]

type Reply = { text: string; action: 'distance' | 'sources' | 'diagram' | 'none' }

// A local, authored catalogue. No credentials, arbitrary links or generated quotations.
export function answer(question: string): Reply {
  const q = question.toLowerCase().replace(/(\d)[, ](?=\d{3}\b)/g, '$1')
  if (/\b(who (was|is)|about|biography of) eratosthenes\b/.test(q)) return {
    text: 'Eratosthenes was a third-century BCE Greek scholar who led the Library of Alexandria. His work spanned geography, mathematics and poetry.',
    action: 'sources',
  }
  if (/\b31[.,]58|millimet|\bmm\b/.test(q)) return {
    text: 'With the Sun 7.2° from vertical, a 250 mm needle casts a shadow of 250 × tan(7.2°), about 31.58 mm. The needle is part of our modern model.',
    action:'diagram',
  }
  if (/\b(large|big|size|round|circumference|measure)\b.*\b(earth|globe|world)\b|earth.{0,4}(size|circumference)/.test(q)) return {
    text: 'The model gives 250,000 stadia around Earth. Strabo reports 252,000. We cannot choose between them from the shadow alone.',
    action:'diagram',
  }
  if (/\b5040\b/.test(q)) return {
    text: '5,040 stadia is a thought experiment. At 7.2° it gives 252,000. We have no evidence here that Eratosthenes used this distance.',
    action: 'distance',
  }
  if (/\b(km|kilomet\w*|metres?|meters?|miles?|units?|convert|conversion|stadion|stadium)\b|how (long|big) (is|was) a stad/.test(q)) return {
    text: 'A stadion was a length measure. Its precise value here is disputed. Converting to kilometres requires choosing a value first.',
    action: 'sources',
  }
  if (/\b(difference|differ\w*|disagree\w*|gap|discrepancy|both|two figures|which is right|why two|2000)\b/.test(q)) return {
    text: 'Two figures survive. The extra 2,000 stadia equal 0.8% of the shorter figure. Adjusting the arc can reproduce the gap, but its cause is unknown.',
    action: 'distance',
  }
  if (/\b(distance|cities|how far|arc|scale|5000|adjust)\b/.test(q)) return {
    text: 'Keep the angle fixed. Every extra stadion between the cities adds fifty stadia to the circumference in this model.',
    action: 'distance',
  }
  if (/\b(original|survive\w*|text|lost|quote|quotation|manuscript|treatise|writings?)\b/.test(q)) return {
    text: 'Eratosthenes’ treatise on measuring Earth is lost. We rely on later authors. The words here are modern summaries.',
    action: 'sources',
  }
  if (/\b(strabo|cleomedes|accounts?|sources?|evidence|record\w*|wrote|reported|250000|252000|eratosthenes|attribution)\b/.test(q)) return {
    text: 'Cleomedes describes the calculation yielding 250,000 stadia. Strabo gives 252,000. Both are later witnesses to the work of Eratosthenes.',
    action: 'sources',
  }
  if (/\b(shadow\w*|sun\w*|angles?|circle|syene|aswan|gnomon|needle|geometry|diagram|fiftieth|solstice|parallel|rays?|meridian|circumference|noon)\b|7\.2/.test(q)) return {
    text: 'Imagine parallel sunlight at solstice noon and both cities on one meridian. The Sun stands overhead at Syene. In Alexandria the angle from vertical equals the angle between the cities at Earth’s centre.',
    action: 'diagram',
  }
  return {
    text: 'The local catalogue has no entry for that. Try the shadow, the two accounts or the distance between the cities.',
    action: 'none',
  }
}

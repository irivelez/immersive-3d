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

// Distance changes the length represented by a full turn on the fixed
// 5,000 × 50 scale. Positive angles run clockwise from the common seam.
export const trialAngle = (distance:number) => 360 * (distance-ARC)/ARC
export const EXTRA = 360 * (RECORDED/survey(TARGET).circumference! - 1)
export const TRACK_MM = 560

export const athenaeus = {
  name: 'Athenaeus · Deipnosophists 6.43',
  url: 'https://www.attalus.org/old/athenaeus6b.html#244',
  detail: 'Athenaeus cites a miscellaneous list by Callimachus. He gives the opening of Chaerephon’s book on feasts and a count of 375 lines. The rest of the book is lost.',
}
export const sources = [
  {
    name: 'Cleomedes · On Circular Motions I.10',
    url: 'https://www.astrologicon.org/cleomedes/cleomedes-circular-theory-meteors.html#10',
    detail: 'In this later account, a shadow falls inside a bowl. A fiftieth of a turn and 5,000 stadia give 250,000 stadia. Our flat bronze dial is a modern model.',
  },
  {
    name: 'Strabo · Geography 2.5.7',
    url: 'https://www.perseus.tufts.edu/hopper/text?doc=Strab.+2.5.7',
    detail: 'Strabo gives 252,000 stadia for Earth’s circumference, attributing this figure to Eratosthenes.',
  },
  {
    name: 'T. L. Heath · English translation',
    url: 'https://roger-pearse.com/weblog/2017/04/15/cleomedes-how-big-is-the-earth/',
    detail: 'The summer argument assumes a spherical Earth, parallel rays, one meridian and the noon Sun overhead at Syene.',
  },
  {
    name: 'University of St Andrews · Eratosthenes',
    url: 'https://mathshistory.st-andrews.ac.uk/Biographies/Eratosthenes/',
    detail: 'The original treatise is lost. Scholars disagree about the length of the stadion he used.',
  },
  athenaeus,
  {
    name: 'Chaerephon’s opening · Greek text',
    url: 'https://www.perseus.tufts.edu/hopper/text?doc=Ath.+6.43&fromdoc=Perseus%3Atext%3A2008.01.0405',
    detail: 'The Greek opening comes from this passage. The illustrated tags and English rendering were made for this visit.',
  },
]

type Citation = { name:string; url:string }
type Reply = { text: string; action: 'distance' | 'sources' | 'diagram' | 'none'; citation?:Citation }
const campus={
  name:'Strabo · Geography 17.1.8',
  url:'https://www.perseus.tufts.edu/hopper/text?doc=Strab.+17.1.8',
}

// A local, authored catalogue. No credentials, arbitrary links or generated quotations.
export function answer(question: string): Reply {
  const q = question.toLowerCase().replace(/(\d)[, ](?=\d{3}\b)/g, '$1')
  const geography=/\b(eratosthenes|earth|globe|geograph\w*|treatise)\b/.test(q)
  const writing=/\b(book|scroll|roll|papyrus|text|treatise|writings?)\b/.test(q)
  const loss=/\b(lost|missing|vanish\w*|surviv\w*|gone|left|remain\w*|preserv\w*|original)\b/.test(q)
  if (/\b(375|chaerephon|callimachus|athenaeus|feasts?|missing lines?|lost catalogue|how many (lines|marks)|opening words)\b/.test(q)
    || !geography&&writing&&(loss||/\b(lines|marks|author|wrote|opening|say|said|quote)\b/.test(q))) return {
    text: athenaeus.detail,
    action: 'sources',
    citation:athenaeus,
  }
  if (geography&&(loss||writing)) return {
    text:'Eratosthenes’ treatise on measuring Earth is lost. Cleomedes and Strabo give later accounts. We cannot recover the original wording from them.',
    action:'sources',
    citation:sources[3]!,
  }
  if (/\b(reader|woman|lady|dress|lapis|bracelet|who is she|in blue)\b/.test(q)) return {
    text:'The woman in blue is an imagined reader. She carries a roll and checks two tags. Her identity, clothes and gestures are our interpretation.',
    action:'none',
  }
  if (/\b(who (was|is)|about|biography of) eratosthenes\b/.test(q)) return {
    text: 'Eratosthenes was a third-century BCE Greek scholar who led the Library of Alexandria. His work spanned geography, mathematics and poetry.',
    action: 'sources',
  }
  if (/\b(when is this|when are we|when did eratosthenes measure|who (ruled|was king)|what (time (period|are we)|year|period|era)|ptolem\w*|240 bce|date of (the )?visit)\b/.test(q)) return {
    text:'Imagine Alexandria around 240 BCE, under Ptolemy III. Eratosthenes was active in the third century BCE. The exact year of his measurement is uncertain.',
    action:'none',citation:sources[3]!,
  }
  if (/\b(pebbles?|rosette|mosaic)\b/.test(q)) return {
    text:'At the threshold, six pale petals recall a pebble floor from a house in the Brucheion quarter. The house is older than this imagined day. We do not know how the Library was paved.',
    action:'none',citation:{name:'CEAlex · House of the Rosette',url:'https://www.cealex.org/research/excavations-in-the-process-of-being-published/the-brucheion-quarter/garden-of-the-former-british-consulate/'},
  }
  if (/\b(floor|pavement|red mortar|signinum)\b/.test(q)) return {
    text:'Excavators found a floor painted red in a house in Alexandria’s Brucheion quarter. That domestic example inspired the colour here. The Library’s floor is unknown.',
    action:'none',citation:{name:'CEAlex · The Cricket Ground',url:'https://www.cealex.org/research/excavations-in-the-process-of-being-published/the-brucheion-quarter/the-cricket-ground/'},
  }
  if (/\b(pharos|lighthouse|tower)\b/.test(q)) return {
    text:'The lighthouse stood at the eastern tip of Pharos island, on the right as ships entered the Great Harbour. Look out from the gallery and it stands to the left of the channel. The view and the outline of the tower are imagined.',
    action:'none',citation:{name:'Strabo · Geography 17.1.9',url:'https://www.perseus.tufts.edu/hopper/text?doc=Strab.+17.1.9'},
  }
  if (/\b(harbou?r|portico|garden|sea|boats?|ships?)\b/.test(q)) return {
    text:'Strabo links the royal buildings to the harbour and describes groves. We imagined the view through these columns, the garden and the boats.',
    action:'none',citation:{name:'Strabo · Geography 17.1.9',url:'https://www.perseus.tufts.edu/hopper/text?doc=Strab.+17.1.9'},
  }
  if (/\b(tags?|shel(f|ves)|cupboards?)\b/.test(q)) return {
    text:'Vitruvius tells of rolls retrieved from particular cupboards. The arrangement of these shelves and the design of their tags are conjectural.',
    action:'none',citation:{name:'Vitruvius · Book VII, preface 7',url:'https://penelope.uchicago.edu/Thayer/L/Roman/Texts/Vitruvius/7*.html#Intro.7'},
  }
  if (/\b(mouseion|museum|library|architecture|building|hall|reconstruction)\b/.test(q)) return {
    text:'In his later account, Strabo describes a walk, seating and a common dining hall at the Mouseion. The Library’s plan is unknown. We have imagined a hall in Alexandria around 240 BCE.',
    action:'none',citation:campus,
  }
  if (/\b(28[.,]15|560)\b/.test(q)||(/\b(arc|track|gap)\b/.test(q)&&/millimet|\bmm\b/.test(q))) return {
    text: 'The outer track has a radius of 560 mm. The white arc spans 0.8% of a turn, so its length is 0.008 × 2π × 560 ≈ 28.15 mm. The shadow measures 31.58 mm.',
    action:'distance',
  }
  if (/\b31[.,]58|millimet|\bmm\b/.test(q)) return {
    text: 'With the Sun 7.2° from vertical, a 250 mm needle casts a shadow of 250 × tan(7.2°), about 31.58 mm. The needle is part of our modern model.',
    action:'diagram',
  }
  if (/\b(large|big|size|round|circumference|measure)\b.*\b(earth|globe|world)\b|earth.{0,4}(size|circumference)/.test(q)) return {
    text: 'The model gives 250,000 stadia around Earth. Strabo reports 252,000. We cannot choose between them from the shadow alone.',
    action:'diagram',
  }
  if (/(?:[-−]|minus\b|negative\b)\s*(?:2[.,]88|0[.,]8)\b|\b(4960|248000)\b/.test(q)) return {
    text: 'At 4,960 stadia the trial gives 248,000. That falls 2,000 short of 250,000. The red tip turns anticlockwise by 0.8% of a turn, to −2.88°.',
    action:'distance',
  }
  if (/\b2[.,]88\b|\b0[.,]8\b/.test(q)) return {
    text: 'On the 250,000-stadia scale, the extra 2,000 stadia extend the arc clockwise by 0.8% of a turn. That is +2.88°.',
    action: 'distance',
  }
  if (/\b5040\b/.test(q)) return {
    text: '5,040 stadia is a thought experiment. At 7.2° it gives 252,000. We have no evidence here that Eratosthenes used this distance.',
    action: 'distance',
  }
  if (/\b(km|kilomet\w*|metres?|meters?|miles?|units?|convert|conversion|stadion|stadium)\b|how (long|big) (is|was) a stad/.test(q)) return {
    text: 'A stadion was a length measure. Its precise value here is disputed. Converting to kilometres requires choosing a value first.',
    action: 'sources',
  }
  if (!/\b(shadows?|sunlight|solstice)\b/.test(q)&&/\b(difference|differ\w*|disagree\w*|gap|discrepancy|both|two figures|which is right|why two|2000)\b/.test(q)) return {
    text: 'Two figures survive. The extra 2,000 stadia equal 0.8% of the shorter figure. Adjusting the arc can reproduce the gap, but its cause is unknown.',
    action: 'distance',
  }
  if (/\b(distance|cities|how far|arc|scale|5000|adjust)\b/.test(q)) return {
    text: 'Cleomedes uses 5,000 stadia between Alexandria and Syene. At a fixed 7.2°, each extra stadion adds fifty to the circumference in this model.',
    action: 'distance',
  }
  if (/\bstadia\b/.test(q)&&!/\b(250000|252000)\b/.test(q)) return {
    text:'Stadia is the plural of stadion, an ancient unit of length. The length Eratosthenes used is disputed.',
    action:'sources',citation:sources[3]!,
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
    text: 'Imagine parallel sunlight at noon on the summer solstice and both cities on one meridian. The Sun stands overhead at Syene. In Alexandria the angle from vertical equals the angle between the cities at Earth’s centre.',
    action: 'diagram',
  }
  return {
    text: 'The local catalogue has no entry for that. Try the shadow, the two accounts or the distance between the cities.',
    action: 'none',
  }
}

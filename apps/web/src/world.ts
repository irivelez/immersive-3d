// Metres. Right-handed, +Y up, walk toward -Z, harbour to the left (-X).
export const hall = {
  length: 21, approachZ: 3, width: 10, lintel: 3.4, ceiling: 8, eye: 1.60, speed: 1.25,
  tableZ: -19.15, tableY: 0.92, radius: 0.83,
  readerX: 0.84, readerLead: 1.05, shelfX: 4.55, shelfZ: -14,
  sunAngle: 7.2, needle: 0.250,
} as const
export type Phase = 'arrival' | 'approach' | 'table' | 'measure' | 'compare' | 'return'
export type Anchor = { eye: [number,number,number], look: [number,number,number] }
export const anchors: Record<'arrival'|'table'|'measure'|'compare', Anchor> = {
  arrival: {eye: [0, hall.eye, hall.approachZ], look: [0, hall.eye-16*Math.tan(Math.PI/45), -13]},
  table: {eye: [0, hall.eye, hall.approachZ-hall.length], look: [0, 1.02, hall.tableZ]},
  measure: {eye: [.016, 1.25, hall.tableZ + .13], look: [.016, hall.tableY, hall.tableZ+.025]},
  compare: {eye: [0, 2.6, hall.tableZ + .45], look: [0, hall.tableY, hall.tableZ]},
}

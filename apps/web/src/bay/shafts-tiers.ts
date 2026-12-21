// Resolution of the air buffer, march budget per cell and per frame, the frames
// a still view averages, and the weight of each new frame while the camera moves.
export const tiers = {
  half: { factor: 2, intervals: 8, steps: 6, frames: 16, moving: .2 },
  quarter: { factor: 4, intervals: 4, steps: 4, frames: 12, moving: .3 },
} as const
export type ShaftsTier = keyof typeof tiers

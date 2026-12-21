import { isDeepStrictEqual } from 'node:util'

// Rectangles in the original 1920 × 1080 reviews, from top left, [x0,y0,x1,y1).
// Keep these fixed across shader iterations. They don't affect the full-frame score.
export const regions = {
  s5: {
    upperNave: [875, 20, 1010, 165],
    leftColumn: [250, 360, 312, 690],
    rightColumn: [1600, 265, 1710, 680],
    rightAisle: [1810, 450, 1890, 730],
    farFloor: [890, 814, 1000, 838],
    nearFloor: [460, 965, 1180, 1050],
  },
  ashlar: {
    wall: [686, 148, 990, 882],
    door: [1260, 162, 1680, 927],
  },
  grille: { lattice: [49, 31, 1080, 735] },
  paving: {
    basalt: [910, 642, 1087, 757],
    slab: [550, 310, 859, 447],
  },
  mid: {
    upperNave: [200, 50, 485, 260],
    rightColumn: [1480, 145, 1780, 640],
    rightAisle: [1150, 355, 1260, 620],
    // Historical boxes include dressing. Keep them for comparisons with the
    // blockout and measure clear paving to the left of the furniture as well.
    farFloor: [399, 716, 487, 734],
    nearFloor: [290, 930, 760, 1040],
    farPaving: [204, 729, 342, 753],
    nearPaving: [86, 926, 260, 1048],
    beam: [330, 512, 435, 689],
    desk: [589, 882, 788, 973],
    fluteStops: [1375, 761, 1850, 889],
    marbleBase: [1318, 899, 1841, 1040],
  },
}

export function checkMatched(bake, reference, pose, actual) {
  if (bake.studioRevision || reference.studioRevision) {
    if (bake.studioRevision !== reference.studioRevision || bake.textureK !== reference.textureK) {
      throw new Error('Mismatched studio sources or scan resolution')
    }
  }
  for (const field of ['shot', 'clearHeight', 'detail', 'only', 'look', 'whiteBalance', 'finish']) {
    if (!(field in reference) || !isDeepStrictEqual(bake[field], reference[field])) {
      throw new Error('Mismatched bake and Cycles reference for ' + field)
    }
  }
  if (!isDeepStrictEqual(bake.camera, reference.camera ?? reference.views.s5?.camera) ||
      !isDeepStrictEqual(actual.camera, reference.views[pose].camera)) {
    throw new Error(pose + ': browser and reference cameras differ')
  }
  if (![bake.exposure, actual.exposure].every(ev =>
    Number.isFinite(ev) && Number.isFinite(reference.exposure) && Math.abs(ev - reference.exposure) <= 1e-4)) {
    throw new Error('Exposure mismatch. Re-render using --bake: ' + actual.exposure + ' vs ' + reference.exposure)
  }
}

// This function also runs in the browser. All inputs are RGBA8, and only
// the three colour channels count. The amplified panel uses a separate copy.
export function measure(cycles, webgl, width, height, boxes, difference) {
  if ([cycles, webgl, difference].some(data => data.length !== width * height * 4)) {
    throw new Error('Expected complete RGBA frames of equal dimensions')
  }
  function sample([x0, y0, x1, y1], store = false) {
    if (x0 < 0 || y0 < 0 || x1 > width || y1 > height || x0 >= x1 || y0 >= y1) {
      throw new Error('Invalid measurement rectangle')
    }
    let absolute = 0, squared = 0, bias = 0
    for (let y = y0; y < y1; y++) {
      const end = (y * width + x1) * 4
      for (let i = (y * width + x0) * 4; i < end; i += 4) {
        for (let j = i; j < i + 3; j++) {
          const delta = webgl[j] - cycles[j]
          if (store) difference[j] = Math.abs(delta)
          absolute += Math.abs(delta)
          squared += delta * delta
          bias += delta
        }
        if (store) difference[i + 3] = 255
      }
    }
    const count = (x1 - x0) * (y1 - y0) * 3
    return { mae: absolute / count, rmse: Math.sqrt(squared / count), meanWebGLMinusCycles: bias / count }
  }
  return {
    units: 'sRGB bytes per RGB channel (0–255)',
    ...sample([0, 0, width, height], true),
    regions: Object.fromEntries(Object.entries(boxes).map(([name, rect]) => [name, { rect, ...sample(rect) }])),
  }
}

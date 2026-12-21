#ifdef SCAN_GRAIN
uniform sampler2D scanAtlas;
uniform vec3 scanKit; // channel, tile metres, studio recipe contrast

vec2 scanLevels(vec2 uv, vec2 lod) {
  int channel = int(scanKit.x);
  return vec2(textureLod(scanAtlas, uv, lod.x)[channel],
              textureLod(scanAtlas, uv, lod.y)[channel]);
}

float scanGrain(vec3 p, vec3 n, vec2 chart, float size) {
  // The area ratio gives metres per atlas texel even for rotated charts.
  // Use the longer screen derivative to filter foreshortened surfaces.
  vec3 dx = dFdx(p), dy = dFdy(p);
  vec2 du = dFdx(chart) * size, dv = dFdy(chart) * size;
  float area = abs(du.x * dv.y - du.y * dv.x);
  if (area < 1e-10) return 1.;
  float texel = sqrt(length(cross(dx, dy)) / area);
  float pixel = max(length(dx), length(dy));
  float native = scanKit.y / float(textureSize(scanAtlas, 0).x);
  if (max(pixel, native) >= texel) return 1.;
  vec2 lod = log2(vec2(max(native, pixel), texel) / native);

  // Cycles BOX with 0.25 blend (projection.py), anchored in hall metres.
  // Unique block offsets and patina stay in the paired surface map.
  vec3 w = abs(n);
  w *= step(vec3(dot(w, vec3(.375 / 1.375))), w);
  float scale = all(greaterThan(w, vec3(0.))) ? 1.375 : 1.;
  w = clamp((w * (scale / (w.x + w.y + w.z)) - .375) * 4., 0., 1.);
  p /= scanKit.y;
  // On cedar carry the veneer V direction along the beam (grain_along_x).
  bool wood = scanKit.x == 3.;
  vec2 x = wood ? p.zy : p.yz, y = wood ? p.zx : p.xz;
  vec2 levels = vec2(0.);
  if (w.x > 0.) levels += w.x * scanLevels(vec2(n.x < 0. ? -x.x : x.x, x.y), lod);
  if (w.y > 0.) levels += w.y * scanLevels(vec2(n.y > 0. ? -y.x : y.x, y.y), lod);
  if (w.z > 0.) levels += w.z * scanLevels(vec2(n.z > 0. ? -p.y : p.y, p.x), lod);
  // Unit scan luminance is encoded as 0.5. Restore just the contrast
  // between the two filters, limiting gain in near-black veins.
  levels = 1. + scanKit.z * (2. * levels - 1.);
  return 1. + (levels.x - levels.y) / max(.25, levels.y);
}
#endif

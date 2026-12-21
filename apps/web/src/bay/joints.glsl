// kit dimensions in metres: block length, course height, joint, hall length.
// For the floor both pitches are the slab size. Only the pale slab program
// uses this grid. It must never introduce a seam down a continuous dark band.
#if defined(ASHLAR_JOINTS) || defined(PAVING_JOINTS)
uniform vec4 jointKit;

// Integrate the two strips over a rectangular footprint and take their union.
// The studio's 1.5 mm smooth edge adds 0.75 mm of effective width per side.
float jointCoverage(vec2 distanceToLine, vec2 footprint) {
  float radius = .5 * jointKit.z + .00075;
  vec2 size = max(footprint, vec2(.0015));
  vec2 extent = min(distanceToLine + .5 * size, vec2(radius))
              - max(distanceToLine - .5 * size, vec2(-radius));
  vec2 cover = clamp(extent / size, 0., 1.);
  return cover.x + cover.y - cover.x * cover.y;
}
#endif

void fineJoints(vec3 p, vec3 n, vec2 chart, vec2 atlasSize, inout vec3 base, inout float width) {
  #if defined(ASHLAR_JOINTS) || defined(PAVING_JOINTS)
    #ifdef ASHLAR_JOINTS
      // Only the planar inside faces of end_walls. The aisle piers already
      // have individual chamfered blocks and the reveals run across the wall.
      vec2 st = p.xz;
      bool eligible = abs(n.y) > .999 && min(abs(p.y), abs(p.y - jointKit.w)) < .0005;
      float darken = 1. - .82;
    #else
      // A real bevel owns the V-groove. Restore only the part of a pixel
      // centred on an adjacent flat slab that also covers the narrow joint.
      vec2 st = p.xy;
      bool eligible = n.z > .999 && abs(p.z) < .005;
      float darken = 1. - .5;
    #endif

    // Differentiate before the half-bond step. The 2x2 Jacobian also
    // handles rotated or stretched atlas charts and oblique floors.
    vec2 dx = dFdx(st), dy = dFdy(st);
    vec2 du = dFdx(chart) * atlasSize, dv = dFdy(chart) * atlasSize;
    float det = abs(du.x * dv.y - du.y * dv.x);
    if (!eligible || det < 1e-10) return;
    vec2 pixel = abs(dx) + abs(dy);
    vec2 texel = (abs(dx * dv.y - dy * du.y) + abs(dy * du.x - dx * dv.x)) / det;
    #ifdef ASHLAR_JOINTS
      st.x += .5 * jointKit.x * mod(floor(st.y / jointKit.y), 2.);
    #else
      st.x += .5 * jointKit.x;
    #endif
    vec2 d = abs(fract(st / jointKit.xy + .5) - .5) * jointKit.xy;
    float screen = jointCoverage(d, pixel);
    float baked = jointCoverage(d, max(texel, pixel));
    // Recover only the missing contrast relative to the coarser material
    // sample. Away from the joint the baked colour and polish are untouched.
    float missing = max(screen - baked, 0.);
    base *= 1. - darken * missing / (1. - darken * baked);
    width = mix(width, .95, missing / max(1e-5, 1. - baked));
  #endif
}

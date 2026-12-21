uniform bool reflectionEnabled;
uniform sampler2D dfgLUT;
uniform float roughness;
uniform vec3 halfCell;

#ifdef BRONZE
// The first angular moment cannot resolve the open sky in the reflected
// ray of a door leaf. Integrate a separable GGX slope distribution across
// the open door. The far screen uses the same integration along its cut edges.
uniform vec4 entrance;

// The signed GGX slope CDF is x/sqrt(1+x²), ranging from -1 to 1.
// Sample uniformly in probability rather than in wall coordinates.
float slopeQuantile(float q) {
  return q * inversesqrt(max(1. - q*q, 1e-7));
}

vec3 skyIntegral(vec3 centre, float spread, float lo, float hi) {
  if (hi <= lo) return vec3(0.);
  // Three-point Gauss-Legendre integral over a clipped marginal.
  float q = .5 * (hi + lo);
  float r = .387298335 * (hi - lo);
  vec3 stepZ = vec3(0., 0., spread);
  vec3 a = daylight(normalize(centre + stepZ * slopeQuantile(q - r)));
  vec3 b = daylight(normalize(centre + stepZ * slopeQuantile(q)));
  vec3 c = daylight(normalize(centre + stepZ * slopeQuantile(q + r)));
  return (5.*(a+c) + 8.*b) * ((hi - lo) / 18.);
}

vec3 openingReflection(vec3 field, vec3 p, vec3 n, vec3 direction, float width) {
  if (direction.y >= -.001 || p.y > entrance.y * 2.) return field;
  vec4 hole = entrance;
  float distanceToWall = (hole.x - p.y) / direction.y;
  if (distanceToWall <= 0.) return field;
  vec2 hit = p.xz + distanceToWall * direction.xz;
  vec2 lowEdge = vec2(-hole.y, hole.z);
  vec2 highEdge = vec2(hole.y, hole.w);
  // Project small perturbations of the reflecting normal onto the wall.
  // For a slope du, dR = 2 ((V.du) n + (V.n) du). At grazing angles a
  // door's reflected lobe narrows vertically and spreads across its width.
  vec2 slope = direction.xz / direction.y;
  vec2 qn = n.xz - slope * n.y;
  float nv = max(dot(n, direction), 0.);
  vec2 spread = max(vec2(.001), 2. * width * width * distanceToWall *
                    sqrt(qn*qn + nv*nv * (1. + slope*slope)));
  vec4 edge = (vec4(lowEdge, highEdge) - hit.xyxy) / spread.xyxy;
  vec4 cdf = edge * inversesqrt(1. + edge * edge);
  vec2 coverage = cdf.zw - cdf.xy;
  if (min(coverage.x, coverage.y) < 1e-5) return field;
  // Preserve the bright horizon even when the lobe straddles the abrupt
  // falloff into the lower hemisphere. Integrate each side separately.
  float x = hit.x + spread.x * slopeQuantile(.5 * (cdf.x + cdf.z));
  vec3 centre = vec3(x, hole.x, hit.y) - p;
  float z = -centre.z / spread.y;
  float horizon = clamp(z * inversesqrt(1. + z*z), cdf.y, cdf.w);
  vec3 skyMean = (skyIntegral(centre, spread.y, cdf.y, horizon)
                + skyIntegral(centre, spread.y, horizon, cdf.w)) / coverage.y;
  vec3 ray = normalize(vec3(x, hole.x, clamp(hit.y, hole.z, hole.w)) - p);
  float fraction = .25 * coverage.x * coverage.y * smoothstep(0., .15, dot(n, ray));
  return mix(field, skyMean * exp(-extinction * distanceToWall), fraction);
}
#endif

#ifdef REVEAL
uniform sampler2D revealProbe;
uniform vec4 opening;

// A diagonal bar can reflect a strip of bright sky even when the centre
// ray points below the horizon. Project tangent-plane normal perturbations
// through reflection onto Z, then integrate the two hemispheres separately.
vec3 horizonGloss(vec3 r, vec3 n, float width) {
  float nv = max(0., dot(n, r));
  float spread = 2. * width * width *
                 sqrt(max(1.e-6, n.z*n.z + nv*nv - 2.*nv*n.z*r.z));
  float cut = -r.z * inversesqrt(spread*spread + r.z*r.z);
  return .5 * (skyIntegral(r, spread, -1., cut) + skyIntegral(r, spread, cut, 1.));
}

// An ambient cube retains six independent measurements. A linear fit in
// this reveal can cancel the whole hall-facing lobe against the bright sky.
vec3 grilleLight(vec3 p, vec3 d) {
  vec2 uv = vec2(.5 + p.x / opening.y, (p.z - opening.z) / (opening.w - opening.z));
  float edge = 3. / float(textureSize(revealProbe, 0).y);
  uv.y = clamp(uv.y, edge, 1. - edge);
  vec3 w = d * d;
  vec3 row = (uv.y + mix(vec3(5., 2., 0.), vec3(3., 4., 1.), greaterThan(d, vec3(0.)))) / 6.;
  return w.x * texture(revealProbe, vec2(uv.x, row.x)).rgb
       + w.y * texture(revealProbe, vec2(uv.x, row.y)).rgb
       + w.z * texture(revealProbe, vec2(uv.x, row.z)).rgb;
}
#endif

#ifdef PAVING
uniform sampler2D reflected;
uniform vec2 viewport;
uniform float mirrorFocal;

// A tilted microfacet fans out the reflected ray vertically. At grazing
// angles its horizontal footprint contracts with the view's normal component.
// Use mips for the minor axis and integrate along the long axis in linear HDR.
vec4 honed(float cosine, float width, vec3 p, vec3 direction) {
  vec2 uv = gl_FragCoord.xy / viewport;
  uv.y = 1. - uv.y;
  float spread = width * width;
  // An angular lobe opens at the paving, not at the virtual camera.
  // Project it back onto the mirror buffer using the distance from the
  // bounce point to the hall envelope. This keeps a nearby window from
  // spreading across the distant floor as if it were at infinity.
  vec3 ray = mix(direction, vec3(1e-7), lessThan(abs(direction), vec3(1e-7)));
  vec3 end = mix(minimum, maximum, greaterThan(ray, vec3(0.)));
  vec3 hit = (end - p) / ray;
  float beyond = max(0., min(min(hit.x, hit.y), hit.z));
  float radius = mirrorFocal * spread * beyond / (beyond + distance(p, studio(cameraPosition)));
  // Off-axis rays sample steeper, wider parts of the GGX lobe. Its
  // horizontal width depends on both elevation angles, even when the
  // visible floor patch itself is near grazing.
  float lod = log2(max(1., mirrorFocal * spread * (2. * spread + 1.5 * cosine)));
  float scale = radius / float(textureSize(reflected, 0).y);
  vec4 sum = vec4(0.);
  for (int i = -6; i <= 6; ++i) {
    float x = float(i) * .45;
    vec2 coord = uv + vec2(0., x * scale);
    if (coord.y < 0. || coord.y > 1.) continue;
    float weight = 1. / pow(1. + .5 * x * x, 1.5);
    sum += weight * textureLod(reflected, coord, lod);
  }
  return sum;
}
#endif

// The probes omit the direct sun, and DIFFUSE does not include any of the
// solar specular lobe. Evaluate that lobe once for non-planar reflectors.
// The floor mirror already sees the disc. Keep that path separate.
vec3 directGloss(vec3 f0, float width, vec3 p, vec3 ray, vec3 n, float nv) {
  float nl = dot(n, sun);
  if (nl <= 0. || nv <= 0.) return vec3(0.);
  vec2 at = (p.xy - p.z * sun.xy / sun.z - low) / span;
  // Offset the receiver by a fraction of the 12.5 cm solar grid cell.
  if (p.z + .035 < textureLod(shadowHeight, at, 0.).r) return vec3(0.);
  vec3 h = normalize(sun - ray);
  float nh = clamp(dot(n, h), 0., 1.);
  float vh = clamp(dot(-ray, h), 0., 1.);
  float a2 = max(pow(width, 4.), discRadius * discRadius);
  float d = (nh * a2 - nh) * nh + 1.;
  float distribution = a2 / (pi * d * d);
  float visibility = .5 / (nl * sqrt(nv * nv * (1. - a2) + a2)
                          + nv * sqrt(nl * nl * (1. - a2) + a2));
  vec3 f = f0 + (1. - f0) * pow(1. - vh, 5.);
  vec3 boundary = mix(minimum, maximum, greaterThan(sun, vec3(0.)));
  vec3 t = (boundary - p) / mix(sun, vec3(1e-7), lessThan(abs(sun), vec3(1e-7)));
  float path = max(0., min(min(t.x, t.y), t.z));
  vec3 uvw = (p + sun * (.5 * path) - minimum) / (maximum - minimum);
  vec3 trans = exp(-extinction * path * textureLod(hazeDensity, uvw, 0.).r);
  return f * (nl * distribution * visibility) * solarIrradiance * trans;
}

vec3 stoneResponse(vec3 energy, vec3 base, float width, float metal, vec3 p, vec3 ray, vec3 n) {
  vec3 diffuse = energy * base * (1. - metal);
  float cosine = clamp(dot(n, -ray), 0., 1.);
  // Conductor tint is the actual metal or patina colour sampled in Cycles.
  // Dielectrics transmit the remaining energy into the diffuse layer.
  vec2 dfg = texture(dfgLUT, vec2(width, cosine)).rg;
  vec3 f0 = mix(vec3(.04), base, metal);
  vec3 fresnel = f0 * dfg.x + dfg.y;
  vec3 uvw = (p - minimum) / (maximum - minimum) + halfCell * n;
  vec3 glossy = incident(uvw, reflect(ray, n) * (1. - width * width), false);
  #ifdef BRONZE
    glossy = openingReflection(glossy, p, n, reflect(ray, n), width);
  #endif
  #ifdef REVEAL
    if (p.y > opening.x) {
      vec3 r = reflect(ray, n);
      if (r.y <= 0.) {
        glossy = grilleLight(p, normalize(mix(r, n, width * width)));
      } else if (abs(n.z) > .001 && abs(n.z) < .999) {
        // The square frame shadows itself. Only the sloping cut faces of
        // the lozenges have an open view through the middle of a cell.
        glossy = horizonGloss(r, n, width);
      }
    }
  #endif
  #ifdef PAVING
    if (reflectionEnabled && abs(p.z - planeHeight) < .02 && n.z > .99) {
      vec4 sampleSum = honed(cosine, width, p, reflect(ray, n));
      // At two GGX slope widths the integrated distribution has 80% of
      // its mass. Use the local probe for the unresolved wide-angle tail.
      if (sampleSum.a > .001) glossy = mix(sampleSum.rgb / sampleSum.a, glossy, .2);
    }
  #endif
  vec3 lit = diffuse * (1. - (.04 * dfg.x + dfg.y)) + glossy * fresnel;
  #ifndef PAVING
    lit += directGloss(f0, width, p, ray, n, cosine);
  #endif
  return lit;
}

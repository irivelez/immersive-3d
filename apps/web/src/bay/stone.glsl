uniform bool reflectionEnabled;
uniform sampler2D dfgLUT;
uniform float roughness;
uniform vec3 halfCell;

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
  float lod = log2(max(1., radius * (0.28 + 1.5 * cosine)));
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

vec3 stoneResponse(vec3 energy, vec3 base, float width, float metal, vec3 p, vec3 ray, vec3 n) {
  vec3 diffuse = energy * base * (1. - metal);
  float cosine = clamp(dot(n, -ray), 0., 1.);
  // Conductor tint is the actual metal or patina colour sampled in Cycles.
  // Dielectrics transmit the remaining energy into the diffuse layer.
  vec2 dfg = texture(dfgLUT, vec2(width, cosine)).rg;
  vec3 fresnel = mix(vec3(.04), base, metal) * dfg.x + dfg.y;
  vec3 uvw = (p - minimum) / (maximum - minimum) + halfCell * n;
  vec3 glossy = incident(uvw, reflect(ray, n) * (1. - width * width), false);
  #ifdef PAVING
    if (reflectionEnabled && abs(p.z - planeHeight) < .02 && n.z > .99) {
      vec4 sampleSum = honed(cosine, width, p, reflect(ray, n));
      if (sampleSum.a > .001) glossy = sampleSum.rgb / sampleSum.a;
    }
  #endif
  return diffuse * (1. - (.04 * dfg.x + dfg.y)) + glossy * fresnel;
}

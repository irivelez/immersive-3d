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
vec4 honed(float cosine) {
  vec2 uv = gl_FragCoord.xy / viewport;
  uv.y = 1. - uv.y;
  float spread = roughness * roughness;
  float radius = mirrorFocal * spread;
  float lod = log2(max(1., radius * (0.28 + 1.5 * cosine)));
  float scale = radius / float(textureSize(reflected, 0).y);
  vec4 sum = vec4(0.);
  for (int i = -6; i <= 6; ++i) {
    float x = float(i) * .45;
    vec2 coord = uv + vec2(0., x * scale);
    float weight = 1. / pow(1. + .5 * x * x, 1.5);
    sum += weight * textureLod(reflected, coord, lod);
  }
  return sum;
}
#endif

vec3 stoneResponse(vec3 diffuse, vec3 p, vec3 ray, vec3 n) {
  if (!reflectionEnabled) return diffuse;
  float cosine = clamp(dot(n, -ray), 0., 1.);
  // Split-sum GGX. All five blockout materials have IOR 1.5 and zero
  // metalness. Reflect only the energy removed from the underlying diffuse.
  vec2 dfg = texture(dfgLUT, vec2(roughness, cosine)).rg;
  float fresnel = .04 * dfg.x + dfg.y;
  vec3 uvw = (p - minimum) / (maximum - minimum) + halfCell * n;
  vec3 glossy = incident(uvw, reflect(ray, n) * (1. - roughness * roughness), false);
  #ifdef PAVING
    if (abs(p.z - planeHeight) < .02 && n.z > .99) {
      vec4 sampleSum = honed(cosine);
      if (sampleSum.a > .001) glossy = sampleSum.rgb / sampleSum.a;
    }
  #endif
  return mix(diffuse, glossy, fresnel);
}

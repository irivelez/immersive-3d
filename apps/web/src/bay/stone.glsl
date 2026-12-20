#ifdef PAVING
uniform sampler2D reflected;
uniform bool reflectionEnabled;
uniform vec2 viewport;
uniform float mirrorFocal;
uniform float roughness;

// A tilted microfacet fans out the reflected ray vertically. At grazing
// angles its horizontal footprint contracts with the view's normal component.
// Use mips for the minor axis and integrate along the long axis in linear HDR.
vec3 honed(vec3 diffuse, float cosine) {
  if (!reflectionEnabled) return diffuse;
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
  vec3 reflection = sum.rgb / max(.001, sum.a);
  float fresnel = .04 + .96 * pow(1. - cosine, 5.);
  // Smith masking at grazing angles, using GGX alpha = roughness squared.
  float mask = 2. * cosine / max(.001, cosine + sqrt(mix(cosine*cosine, 1., spread*spread)));
  return mix(diffuse, reflection, fresnel * mask);
}
#endif

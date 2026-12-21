uniform sampler2D bright;
uniform highp sampler2D sceneDepth;
uniform float depthOrigin;

// Resolve only shaft energy. Nearby samples at a similar path length have
// independent grille visibility estimates. Depth discontinuities at desks
// and columns must not pull distant shafts onto the foreground.
float resolveShaft(vec2 uv, vec2 size) {
  float centre = depthOrigin - texture(sceneDepth, uv).r;
  float sum = 0., total = 0.;
  for (int y = -2; y <= 2; ++y) {
    for (int x = -2; x <= 2; ++x) {
      vec2 offset = vec2(x, y);
      vec2 p = uv + offset / size;
      float other = depthOrigin - texture(sceneDepth, p).r;
      float delta = (centre - other) / max(centre, other);
      float weight = exp2(-.32 * dot(offset, offset) - 256. * delta * delta);
      sum += texture(sensor, p).a * weight;
      total += weight;
    }
  }
  return sum / total;
}

uniform float glow;
uniform float halation;
uniform float fringe;
uniform float vignette;
uniform float grain;
uniform float grainSize;

// Approximate the studio's two separable Gaussian blurs by sampling filtered
// levels of a quarter-size brightness pyramid. Sigma is in bright-map pixels.
vec3 spill(vec2 uv, float sigma) {
  float level = log2(max(1., 1.5 * sigma));
  vec2 d = .65 * sigma / vec2(textureSize(bright, 0));
  return .25 * (textureLod(bright, uv + d, level).rgb
              + textureLod(bright, uv - d, level).rgb
              + textureLod(bright, uv + vec2(d.x, -d.y), level).rgb
              + textureLod(bright, uv - vec2(d.x, -d.y), level).rgb);
}

// Keep the grain stationary when a lighting page arrives or a view is recaptured.
vec4 noise4f(uint seed) {
  uvec4 bits = seed + uvec4(0u, 1u, 2u, 3u) * 0x9e3779b9u;
  bits = (bits ^ (bits >> 16u)) * 0x7feb352du;
  bits = (bits ^ (bits >> 15u)) * 0x846ca68bu;
  return vec4(bits ^ (bits >> 16u)) * (1. / 4294967296.) - .5;
}

// Four linear taps reconstruct a separable footprint before halation and
// grain. Keep their centres inside the pixel to retain narrow highlights.
vec3 filtered(vec2 uv, vec2 d) {
  return .25 * (texture(sensor, uv + d).rgb + texture(sensor, uv - d).rgb
              + texture(sensor, uv + vec2(d.x, -d.y)).rgb
              + texture(sensor, uv - vec2(d.x, -d.y)).rgb);
}

void main() {
  vec2 size = vec2(textureSize(sensor, 0));
  vec2 uv = gl_FragCoord.xy / size;
  vec2 centred = uv - .5;
  vec2 d = .43 / size;
  vec3 rgb = filtered(uv, d);
  rgb.r = filtered(.5 + centred / (1. + fringe), d).r;
  rgb.b = filtered(.5 + centred / (1. - fringe), d).b;
  rgb = max(vec3(0.), rgb + shaftTint * resolveShaft(uv, size));
  vec3 nearGlow = spill(uv, .004 * size.x / 4.);
  vec3 farGlow = spill(uv, .03 * size.x / 4.) * vec3(1., .62, .42);
  rgb += glow * (mix(nearGlow, farGlow, halation) - highlights(rgb));

  vec2 radial = 2. * centred * size;
  float r2 = dot(radial, radial) / dot(size, size);
  float scale = size.x / 3840.;
  uvec2 pixel = uvec2(gl_FragCoord.xy / max(1., grainSize * scale));
  uint seed = pixel.x + 65537u * pixel.y;
  // Sum of four uniforms has variance 1/3. Chroma has a quarter of the
  // luminance deviation. Film settings, including noise, are in stops.
  float luma = dot(noise4f(seed), vec4(sqrt(3.)));
  vec3 chroma = noise4f(seed ^ 0x85ebca6bu).rgb * .8660254;
  vec3 noiseStops = grain * min(1., scale) * (luma + chroma);
  rgb *= exp2(noiseStops - vignette * r2 * sqrt(r2));
  gl_FragColor = vec4(display(rgb), 1.);
}

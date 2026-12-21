import lighting from './lighting.glsl?raw'

// Every pass draws one full-screen triangle and works from gl_FragCoord.
export const vertexShader = 'void main() { gl_Position = vec4(position.xy, 0., 1.); }'

// Rays and depth of the main camera. A low-resolution cell covers `factor`
// by `factor` full-resolution pixels. The planar depth along the camera axis
// is c.x / (ndc + c.y), and the clear depth of 1 is the open sky.
const view = `
uniform mat4 inverseProjection;
uniform mat4 cameraWorld;
uniform vec2 fullSize;
uniform float factor;
uniform vec2 depthCoefficients;

vec3 viewRay(vec2 pixel) {
  vec4 p = inverseProjection * vec4(pixel / fullSize * 2. - 1., 1., 1.);
  return normalize(p.xyz / p.w);
}

float planar(float depth) {
  return depth >= 1. ? 1e5 : depthCoefficients.x / (depth * 2. - 1. + depthCoefficients.y);
}
`

// Alternate the nearest and the farthest depth of each cell in a checkerboard.
// Every silhouette then keeps a sample on both sides for the upsample.
export const downsampleShader = view + `
uniform highp sampler2D depthMap;
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  int k = int(factor);
  ivec2 origin = cell * k;
  ivec2 edge = textureSize(depthMap, 0) - 1;
  bool farthest = ((cell.x + cell.y) & 1) == 0;
  float chosen = farthest ? 0. : 1e30;
  for (int j = 0; j < 4; ++j) {
    if (j >= k) break;
    for (int i = 0; i < 4; ++i) {
      if (i >= k) break;
      float d = planar(texelFetch(depthMap, min(origin + ivec2(i, j), edge), 0).r);
      chosen = farthest ? max(chosen, d) : min(chosen, d);
    }
  }
  gl_FragColor = vec4(chosen, 0., 0., 1.);
}
`

// The single-scattering integral of lighting.glsl aerial(): the same haze box,
// density field, probe lobes, Henyey-Greenstein phase and sun-space height field
// of the grilles. It runs once per low-resolution cell instead of once per
// shaded fragment, with a fixed budget and a new stratification every frame,
// and returns in-scattered radiance plus the optical depth of the path, so the
// composite can attenuate the surface behind it in each colour.
//
// Each sun sample also leans inside the solar disc (0.545 degrees, as Cycles
// samples its sun lamp). Through the 12.5 cm height field that adds the
// penumbra the openings cast, which grows with the drop below them.
export const marchShader = lighting + view + `
#ifndef INTERVALS
#define INTERVALS 8
#endif
#ifndef STEPS
#define STEPS 6
#endif
uniform sampler2D lowDepth;
uniform vec3 eye;
uniform float serial;
uniform float occluder;
uniform float tanSun;

float gradientNoise(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715))));
}

vec4 shafts(vec3 origin, vec3 ray, float reach, float jitter, float spin) {
  vec3 inv = 1. / mix(ray, vec3(1e-7), lessThan(abs(ray), vec3(1e-7)));
  vec3 t0 = (minimum - origin) * inv, t1 = (maximum - origin) * inv;
  vec3 entry = min(t0, t1), leave = max(t0, t1);
  float a = max(0., max(max(entry.x, entry.y), entry.z));
  float b = min(reach, min(min(leave.x, leave.y), leave.z));
  float path = b - a;
  if (path <= .0001) return vec4(0.);
  vec3 start = origin + ray * a;
  float segment = path / float(INTERVALS);
  float stride = segment / float(STEPS);
  float cosine = dot(ray, sun);
  float phase = (1. - g*g) / (4. * pi * pow(1. + g*g - 2.*g*cosine, 1.5));
  vec2 slope = sun.xy / sun.z;
  vec2 sheet = (start.xy - start.z * slope - low) / span;
  vec2 delta = (ray.xy - ray.z * slope) / span;
  vec3 lightRay = mix(sun, vec3(1e-7), lessThan(abs(sun), vec3(1e-7)));
  vec3 boundary = mix(minimum, maximum, greaterThan(lightRay, vec3(0.)));
  vec3 firstExit = (boundary - start) / lightRay;
  vec3 exitSlope = ray / lightRay;
  vec3 scale = 1. / (maximum - minimum);
  vec3 across = normalize(cross(sun, vec3(0., 0., 1.)));
  vec3 upward = cross(across, sun);
  vec3 result = vec3(0.);
  vec3 trans = vec3(1.);
  float optical = 0.;
  for (int i = 0; i < INTERVALS; ++i) {
    float offset = float(i) * segment;
    vec3 uvw = (start + ray * (offset + .5 * segment) - minimum) * scale;
    float rho = textureLod(hazeDensity, uvw, 0.).r;
    vec3 local = extinction * rho;
    vec3 segmentT = exp(-local * segment);
    result += trans * (1. - segmentT) * incident(uvw, ray, true);

    vec3 energy = vec3(0.);
    for (int j = 0; j < STEPS; ++j) {
      float dt = (float(j) + jitter) * stride;
      float t = offset + dt;
      float z = start.z + t * ray.z;
      // A Vogel spiral over the disc, turned every frame.
      float k = float(i * STEPS + j);
      float r = sqrt(fract((k + .5) / float(INTERVALS * STEPS) + spin * .159154943));
      float angle = k * 2.39996323 + spin;
      vec3 lean = tanSun * r * (cos(angle) * across + sin(angle) * upward);
      float lever = max(0., occluder - z) / sun.z;
      vec2 at = sheet + delta * t + lever * (lean.xy - lean.z * slope) / span;
      float visibility = solarCoverage(at, z);
      if (visibility > 0.) {
        vec3 toExit = firstExit - exitSlope * t;
        float fromSun = min(min(toExit.x, toExit.y), toExit.z);
        vec3 midpoint = start + ray * t + sun * (.5 * fromSun);
        float density = textureLod(hazeDensity, (midpoint - minimum) * scale, 0.).r;
        energy += visibility * exp(-local * dt - extinction * (fromSun * density));
      }
    }
    result += trans * energy * local * (stride * phase) * solarIrradiance;
    trans *= segmentT;
    optical += rho * segment;
    jitter = fract(jitter + .618033989);
  }
  return vec4(result, optical);
}

void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec3 direction = viewRay((vec2(cell) + .5) * factor);
  float reach = texelFetch(lowDepth, cell, 0).r / max(-direction.z, 1e-4);
  vec3 ray = studio(normalize(mat3(cameraWorld) * direction));
  float jitter = fract(gradientNoise(vec2(cell)) + serial * .618033989);
  float spin = 6.2831853 * fract(gradientNoise(vec2(cell.yx) + 31.) + serial * .754877666);
  gl_FragColor = shafts(eye, ray, reach, jitter, spin);
}
`

// Average a still view exactly. While the camera moves, reproject the history
// through the depth of each cell and clamp it to the current neighbourhood.
export const resolveShader = view + `
uniform sampler2D current;
uniform sampler2D history;
uniform sampler2D lowDepth;
uniform mat4 previousViewProjection;
uniform vec3 eyeWorld;
uniform float blend;
uniform bool reproject;
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec4 now = texelFetch(current, cell, 0);
  vec4 past = texelFetch(history, cell, 0);
  if (reproject) {
    vec3 direction = viewRay((vec2(cell) + .5) * factor);
    float reach = min(texelFetch(lowDepth, cell, 0).r / max(-direction.z, 1e-4), 4000.);
    vec3 world = eyeWorld + normalize(mat3(cameraWorld) * direction) * reach;
    vec4 clip = previousViewProjection * vec4(world, 1.);
    vec2 pixel = (clip.xy / clip.w * .5 + .5) * fullSize;
    vec2 uv = pixel / (factor * vec2(textureSize(history, 0)));
    if (clip.w <= 0. || any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) {
      gl_FragColor = now;
      return;
    }
    past = textureLod(history, uv, 0.);
    vec4 lo = now, hi = now;
    ivec2 edge = textureSize(current, 0) - 1;
    for (int j = -1; j <= 1; ++j) {
      for (int i = -1; i <= 1; ++i) {
        vec4 near = texelFetch(current, clamp(cell + ivec2(i, j), ivec2(0), edge), 0);
        lo = min(lo, near);
        hi = max(hi, near);
      }
    }
    past = clamp(past, lo, hi);
  }
  gl_FragColor = mix(past, now, blend);
}
`

// Weigh the four nearest cells by bilinear position and by how well their depth
// matches this pixel, then attenuate the surface and add the light of the air.
export const compositeShader = lighting + view + `
uniform sampler2D colour;
uniform highp sampler2D depthMap;
uniform sampler2D air;
uniform sampler2D lowDepth;
uniform bool toScreen;
void main() {
  ivec2 pixel = ivec2(gl_FragCoord.xy);
  vec3 radiance = texelFetch(colour, pixel, 0).rgb;
  float z = planar(texelFetch(depthMap, pixel, 0).r);
  vec2 f = (vec2(pixel) + .5) / factor - .5;
  ivec2 base = ivec2(floor(f));
  vec2 w = f - vec2(base);
  ivec2 edge = textureSize(air, 0) - 1;
  vec4 sum = vec4(0.);
  float total = 0.;
  float closest = 1e30;
  vec4 fallback = vec4(0.);
  for (int j = 0; j < 2; ++j) {
    for (int i = 0; i < 2; ++i) {
      ivec2 q = clamp(base + ivec2(i, j), ivec2(0), edge);
      vec4 value = texelFetch(air, q, 0);
      float difference = abs(texelFetch(lowDepth, q, 0).r - z) / max(z, .05);
      float weight = (i == 0 ? 1. - w.x : w.x) * (j == 0 ? 1. - w.y : w.y)
                   * exp(-400. * difference * difference);
      sum += weight * value;
      total += weight;
      if (difference < closest) {
        closest = difference;
        fallback = value;
      }
    }
  }
  vec4 path = total > 1e-4 ? sum / total : fallback;
  radiance = min(radiance * exp(-extinction * path.a) + path.rgb, vec3(65504.));
  // The finish adds shaftTint × alpha back as filtered direct in-scattering.
  // This pass has already resolved all of the air into RGB.
  gl_FragColor = toScreen ? vec4(display(radiance), 1.) : vec4(radiance, 0.);
}
`

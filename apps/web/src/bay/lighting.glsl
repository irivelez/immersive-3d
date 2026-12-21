// The bake and the field are in studio metres, +Z up and +Y down the nave.
uniform highp sampler3D agx;
uniform highp sampler3D ambient;
uniform highp sampler3D hazeDensity;
uniform sampler2D shadowHeight;
uniform sampler2D sky;
uniform float exposure;
uniform float probeDepth;
uniform vec3 lutRange;
uniform vec3 sun;
uniform vec3 solarIrradiance;
uniform vec3 shaftTint;
uniform float discRadius;
uniform vec3 minimum;
uniform vec3 maximum;
uniform vec2 low;
uniform vec2 span;
uniform vec3 extinction;
uniform float g;
uniform bool airEnabled;
uniform bool mirrored;
uniform bool linearOutput;
uniform float planeHeight;

const float pi = 3.14159265359;

vec3 studio(vec3 v) {
  return vec3(v.x, -v.z, v.y);
}

// The LUT contains display sRGB codes from the studio's AgX and active look.
vec3 display(vec3 radiance) {
  // Both offscreen targets are RGBA16F. A visible solar disc can exceed
  // that range and an infinite texel would poison the whole blur kernel.
  if (mirrored || linearOutput) return min(radiance, vec3(65504.));
  vec3 stops = log2(max(radiance * exposure, vec3(1e-8)));
  vec3 unit = clamp((stops - lutRange.x) / (lutRange.y - lutRange.x), 0., 1.);
  return texture(agx, (unit * (lutRange.z - 1.) + .5) / lutRange.z).rgb;
}

vec3 daylight(vec3 viewRay) {
  vec2 uv = vec2(.5 + atan(viewRay.x, viewRay.y) / (2. * pi),
                 .5 + asin(clamp(viewRay.z, -1., 1.)) / pi);
  return textureLod(sky, uv, 0.).rgb;
}

vec3 background(vec3 viewRay) {
  vec3 colour = daylight(viewRay);
  if (dot(viewRay, sun) > cos(discRadius)) {
    colour += solarIrradiance / (pi * sin(discRadius) * sin(discRadius));
  }
  return colour;
}

// A linear lobe can become negative looking away from a bright opening.
// Fit a positive Henyey–Greenstein lobe with the measured mean and first
// moment. For radiance A + B.w the mean direction is B / (3 A). Convolving
// two HG lobes multiplies their moments, without changing total energy.
float scatterProbe(vec4 field, vec3 ray) {
  vec3 moment = field.yzw / max(3. * field.x, 1e-5);
  moment *= inversesqrt(max(1., dot(moment, moment)));
  vec3 axis = moment * g;
  float h2 = dot(axis, axis);
  float d = 1. + h2 - 2. * dot(axis, ray);
  return field.x * (1. - h2) * inversesqrt(d) / d;
}

// Integrate a broad lobe against the first angular moments of each colour.
// Clamp each depth slice to its own centres before trilinear filtering.
vec3 incident(vec3 uvw, vec3 direction, bool scatter) {
  if (probeDepth == 0.) return textureLod(ambient, uvw, 0.).rgb;
  float edge = .5 / probeDepth;
  float z = clamp(uvw.z, edge, 1. - edge);
  vec4 red = textureLod(ambient, vec3(uvw.xy, z / 3.), 0.);
  vec4 green = textureLod(ambient, vec3(uvw.xy, (z + 1.) / 3.), 0.);
  vec4 blue = textureLod(ambient, vec3(uvw.xy, (z + 2.) / 3.), 0.);
  if (scatter) return vec3(scatterProbe(red, direction), scatterProbe(green, direction), scatterProbe(blue, direction));
  vec4 kernel = vec4(1., direction);
  return max(vec3(0.), vec3(dot(red, kernel), dot(green, kernel), dot(blue, kernel)));
}

// Give each pixel of a 2×2 neighbourhood its own quarter of a march
// step. Randomise each block's phase so regular grille spacing never
// produces a second, screen-aligned lattice in the mist.
float marchOffset() {
  uvec2 pixel = uvec2(gl_FragCoord.xy);
  uvec2 block = pixel >> 1u;
  uint bits = block.x + 65537u * block.y;
  bits = (bits ^ (bits >> 16u)) * 0x7feb352du;
  bits = (bits ^ (bits >> 15u)) * 0x846ca68bu;
  bits ^= bits >> 16u;
  uint lane = (pixel.x & 1u) * 2u + ((pixel.y ^ pixel.x) & 1u);
  return fract(.25 * float(lane) + float(bits) * (1. / 4294967296.));
}

// Filter visibility, never the heights. Interpolating a floor hit with an
// overhead grille would invent an opaque surface halfway up the light shaft.
float solarCoverage(vec2 uv, float z) {
  vec2 size = vec2(textureSize(shadowHeight, 0));
  vec2 ij = uv * size - .5;
  vec2 p = (floor(ij) + .5) / size;
  vec2 d = 1. / size;
  vec4 h = vec4(textureLod(shadowHeight, p, 0.).r,
                textureLod(shadowHeight, p + vec2(d.x, 0.), 0.).r,
                textureLod(shadowHeight, p + vec2(0., d.y), 0.).r,
                textureLod(shadowHeight, p + d, 0.).r);
  vec4 visible = vec4(lessThan(h, vec4(z)));
  vec2 f = fract(ij);
  return mix(mix(visible.x, visible.y, f.x), mix(visible.z, visible.w, f.x), f.y);
}

// The main HDR target stores direct in-scattering in its unused alpha.
// Retain the small chromatic residual in RGB so reassembly before filtering
// gives the exact integral. The mirror still needs alpha for coverage.
vec4 sensorPixel(vec3 radiance, float shaft) {
  if (linearOutput && !mirrored) return vec4(display(radiance - shaftTint * shaft), shaft);
  return vec4(display(radiance), 1.);
}

// Clip the march to the studio's haze box even when the ray ends on sky.
vec4 aerial(vec3 surface, vec3 origin, vec3 ray, float distanceToSurface) {
  if (!airEnabled) return sensorPixel(surface, 0.);
  vec3 inv = 1. / mix(ray, vec3(1e-7), lessThan(abs(ray), vec3(1e-7)));
  vec3 t0 = (minimum - origin) * inv, t1 = (maximum - origin) * inv;
  vec3 entry = min(t0, t1), leave = max(t0, t1);
  float a = max(0., max(max(entry.x, entry.y), entry.z));
  float b = min(distanceToSurface, min(min(leave.x, leave.y), leave.z));
  float path = b - a;
  if (path <= .0001) return sensorPixel(surface, 0.);
  vec3 start = origin + ray * a;

  // Single scattering. Parallel rays shear onto the same floor coordinate
  // for every point between the clerestory and its cast pool of light.
  const int intervals = 8;
  float segment = path / float(intervals);
  int steps = int(clamp(ceil(segment * 2.), 1., 12.));
  float stride = segment / float(steps);
  float shift = marchOffset();
  float cosine = dot(ray, sun);
  float phase = (1. - g*g) / (4. * pi * pow(1. + g*g - 2.*g*cosine, 1.5));
  vec2 slope = sun.xy / sun.z;
  vec2 sheet = (start.xy - start.z * slope - low) / span;
  vec2 delta = (ray.xy - ray.z * slope) / span;
  vec3 lightRay = mix(sun, vec3(1e-7), lessThan(abs(sun), vec3(1e-7)));
  vec3 boundary = mix(minimum, maximum, greaterThan(lightRay, vec3(0.)));
  vec3 firstExit = (boundary - start) / lightRay;
  vec3 exitSlope = ray / lightRay;
  vec3 result = vec3(0.);
  vec3 shaft = vec3(0.);
  vec3 trans = vec3(1.);
  vec3 scale = 1. / (maximum - minimum);
  for (int i = 0; i < intervals; ++i) {
    float offset = float(i) * segment;
    vec3 uvw = (start + ray * (offset + .5 * segment) - minimum) * scale;
    // The same density governs both attenuation and in-scattering. Hold
    // the broad field fixed in a segment, then integrate it analytically.
    vec3 local = extinction * textureLod(hazeDensity, uvw, 0.).r;
    vec3 segmentT = exp(-local * segment);
    vec3 incoming = incident(uvw, ray, true);
    result += trans * (1. - segmentT) * incoming;

    // Resolve grille shadows at a higher rate. Vary the sample offset
    // between segments so a periodic grille cannot lock to the stride.
    vec3 energy = vec3(0.);
    for (int j = 0; j < 12; ++j) {
      if (j >= steps) break;
      float dt = (float(j) + shift) * stride;
      float t = offset + dt;
      float z = start.z + t * ray.z;
      float visibility = solarCoverage(sheet + delta * t, z);
      if (visibility > 0.) {
        vec3 toExit = firstExit - exitSlope * t;
        float fromSun = min(min(toExit.x, toExit.y), toExit.z);
        vec3 midpoint = start + ray * t + sun * (.5 * fromSun);
        float density = textureLod(hazeDensity, (midpoint - minimum) * scale, 0.).r;
        energy += visibility * exp(-local * dt - extinction * (fromSun * density));
      }
    }
    shaft += trans * energy * local * (stride * phase) * solarIrradiance;
    trans *= segmentT;
    shift = fract(shift + .618033989);
  }
  return sensorPixel(result + shaft + trans * surface, shaft.g);
}

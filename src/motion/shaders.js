// One program, two passes per frame.
// Pass 0 paints the current scene full screen. Pass 1 paints the next scene inside the portal it is entered
// through, with that portal's effect:
//   0 veil     the A in the name: the next scene fills the opening, with mist only along its edges
//   1 enhance  a close-up resolves out of the wide shot through a soft iris (the book, the eye)
//   2 glare    a burst of light out of the pupil
//   3 light    the camera flies through the sun: it passes the screen, everything goes to light, the next
//              scene emerges out of it
//   4 display  a screen in the scene powers on with the next scene, then the camera goes through it
//   5 swap     a straight crossfade, used where both shots show the same thing (blank page into blank page)
//   6 glitch   a monitor breaks up into bands and noise and comes back as the next scene's own monitor
// Every scene also gets its ambient life here: flickering lights, rippling cloth, drifting mist, twinkling
// stars and a slow swirl. The last scene can open a black hole (uVoid) that grows to frame the final words.

export const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

export const FRAG = `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uRes;       // device px
uniform float uDpr;
uniform float uTime;
uniform int uPass;

// this pass's scene
uniform int uIntro;
uniform sampler2D uTex;
uniform sampler2D uVid;      // the scene's living version: a looping clip of the same frame
uniform float uVidMix;       // how much of the clip shows (wide shots); the sharp still takes over close up
uniform vec4 uVidRect;       // the part of the still the clip's frame covers: x, y, w, h
uniform vec2 uSize;      // image px
uniform vec3 uCam;       // image px -> css px: s, tx, ty
uniform float uCamSY;    // vertical scale (equal to s except while one screen is stretched onto another)
uniform vec3 uGlow;      // intro: glow centre and radius in css px
uniform float uGlowA;    // intro: glow strength

uniform vec4 uLight[8];      // x, y (fractions), radius (fraction of width), strength
uniform vec4 uLightCol[8];   // rgb, kind: 0 breathe, 1 torch, 2 screen
uniform int uLights;
uniform vec4 uWave[4];       // rect x, y, w, h (fractions)
uniform vec4 uWaveP[4];      // amp x, amp y (fraction of width), frequency, speed
uniform int uWaves;
uniform vec4 uMist;          // y0, y1, density, speed
uniform vec3 uMistCol;
uniform vec4 uTwinkle[2];    // rect
uniform vec2 uTwinkleP;      // luminance threshold, strength
uniform int uTwinkles;
uniform vec4 uSwirl;         // cx, cy, radius (fraction of width), strength
uniform vec4 uVoid;          // black hole: cx, cy, radius (css px), strength

// portal (pass 1)
uniform int uShape;          // 0 circle, 1 rect, 2 polygon
uniform vec4 uPortal;        // circle: cx, cy, r; rect: x, y, w, h; polygon: cx, cy, size  (css px)
uniform float uRadius;
uniform vec2 uPoly[8];
uniform int uPolyN;
uniform float uT;
uniform int uMode;           // 0 veil, 1 enhance, 2 glare, 3 light, 4 display, 5 swap, 6 glitch
uniform float uBand;         // width of the misted edge, css px
uniform vec3 uRim;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return v;
}
vec3 screenBlend(vec3 a, vec3 b) { return 1.0 - (1.0 - a) * (1.0 - b); }

vec3 introAt(vec2 p) {
  vec3 col = mix(vec3(0.075, 0.062, 0.05), vec3(0.028, 0.026, 0.032), clamp(p.y / uRes.y * uDpr, 0.0, 1.0));
  float d = length(p - uGlow.xy) / max(uGlow.z, 1.0);
  col += vec3(0.62, 0.5, 0.3) * 0.55 * uGlowA * exp(-d * d * 1.1);
  col += vec3(1.0, 0.9, 0.7) * 0.18 * uGlowA * exp(-d * d * 4.0);
  vec2 cell = floor(p / 3.0);
  float h = hash(cell);
  float star = step(0.9972, h) * (0.55 + 0.45 * sin(uTime * (0.8 + h * 3.0) + h * 40.0));
  col += vec3(1.0, 0.95, 0.85) * star * 0.55;
  return col;
}

// image px of this pass's scene at css px p, with cloth ripple and swirl applied
vec2 sceneUv(vec2 p) {
  vec2 q = (p - uCam.yz) / vec2(uCam.x, uCamSY);
  vec2 uv = q / uSize;
  for (int i = 0; i < 4; i++) {
    if (i >= uWaves || uVidMix > 0.5) break;
    vec4 r = uWave[i]; vec4 w = uWaveP[i];
    vec2 lo = r.xy; vec2 hi = r.xy + r.zw;
    float m = smoothstep(lo.x, lo.x + r.z * 0.2, uv.x) * smoothstep(hi.x, hi.x - r.z * 0.2, uv.x)
            * smoothstep(lo.y, lo.y + r.w * 0.12, uv.y) * smoothstep(hi.y, hi.y - r.w * 0.2, uv.y);
    float ph = (uv.x - lo.x) / r.z * w.z + (uv.y - lo.y) / r.w * 1.7 - uTime * w.w;
    float n = noise(vec2(uv.x * 30.0, uTime * 0.6)) * 0.6;
    uv.x += m * w.x * sin(ph + n) * (uv.y - lo.y) / r.w;
    uv.y += m * w.y * sin(ph * 0.8 + 1.3 + n) * ((uv.x - lo.x) / r.z);
  }
  if (uSwirl.w > 0.0) {
    vec2 c = uSwirl.xy * uSize;
    vec2 d = uv * uSize - c;
    float R = uSwirl.z * uSize.x;
    float rr = length(d) / R;
    float f = smoothstep(1.0, 0.4, rr) * smoothstep(0.08, 0.3, rr);
    float a = uSwirl.w * f * sin(uTime * 0.21);
    float cs = cos(a); float sn = sin(a);
    d = vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y);
    uv = (c + d) / uSize;
  }
  return uv;
}

vec3 ambient(vec3 col, vec2 uv) {
  vec2 q = uv * uSize;
  for (int i = 0; i < 8; i++) {
    if (i >= uLights) break;
    vec4 L = uLight[i]; vec4 C = uLightCol[i];
    vec2 d = (q - L.xy * uSize) / (L.z * uSize.x);
    float g = exp(-dot(d, d) * 2.2);
    float seed = float(i) * 7.13;
    float f;
    if (C.w < 0.5) f = 0.78 + 0.22 * sin(uTime * 1.1 + seed);
    else if (C.w < 1.5) f = 0.55 + 0.45 * noise(vec2(uTime * 7.0 + seed, seed)) * (0.7 + 0.3 * sin(uTime * 13.0 + seed));
    else f = 0.85 + 0.1 * sin(uTime * 2.7 + seed) + 0.05 * step(0.97, noise(vec2(uTime * 9.0, seed)));
    col = screenBlend(col, C.rgb * g * L.w * f);
  }
  if (uMist.z > 0.0) {
    float m = smoothstep(uMist.x, uMist.x + 0.08, uv.y) * smoothstep(uMist.y, uMist.y - 0.08, uv.y);
    float n = fbm(vec2(uv.x * 3.2 + uTime * uMist.w, uv.y * 7.0 - uTime * uMist.w * 0.4));
    col = mix(col, screenBlend(col, uMistCol), m * smoothstep(0.35, 0.85, n) * uMist.z);
  }
  for (int i = 0; i < 2; i++) {
    if (i >= uTwinkles) break;
    vec4 r = uTwinkle[i];
    if (uv.x < r.x || uv.y < r.y || uv.x > r.x + r.z || uv.y > r.y + r.w) continue;
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    float around = dot(textureLod(uTex, uv, 3.5).rgb, vec3(0.299, 0.587, 0.114));
    float s = smoothstep(uTwinkleP.x, uTwinkleP.x + 0.15, lum) * smoothstep(0.12, 0.3, lum - around);
    vec2 cell = floor(q / 3.0);
    float h = hash(cell);
    col *= 1.0 + s * uTwinkleP.y * (0.5 + 0.5 * sin(uTime * (1.2 + h * 3.5) + h * 30.0)) - s * uTwinkleP.y * 0.35;
  }
  return col;
}

float outside(vec2 uv) {
  vec2 o = max(-uv, uv - 1.0);
  return smoothstep(-0.004, 0.006, max(o.x, o.y));
}
vec3 edge(vec2 uv) { return textureLod(uTex, clamp(uv, 0.0, 1.0), 7.0).rgb * 0.35; }

// gravitational lensing around the growing black hole: light from behind it bends into a ring
vec2 lens(vec2 p) {
  if (uVoid.w <= 0.0) return p;
  vec2 v = p - uVoid.xy;
  float dd = max(length(v), 1.0);
  float r = uVoid.z;
  if (dd <= r) return p;
  return uVoid.xy + v * (1.0 - 0.82 * uVoid.w * r * r / (dd * dd));
}
vec3 voidAt(vec3 col, vec2 p) {
  if (uVoid.w <= 0.0) return col;
  float dd = length(p - uVoid.xy);
  float r = uVoid.z;
  float inside = 1.0 - smoothstep(r - 1.5, r + 1.5, dd);
  vec3 deep = vec3(0.006, 0.006, 0.01) + vec3(0.02, 0.016, 0.01) * smoothstep(r * 0.2, r, dd);
  col = mix(col, deep, inside * uVoid.w);
  float ring = exp(-abs(dd - r * 1.015) / (1.2 + r * 0.008));
  float halo = exp(-max(dd - r, 0.0) / (r * 0.22)) * (1.0 - inside);
  col += vec3(1.0, 0.8, 0.48) * (ring * 0.95 + halo * 0.22) * uVoid.w;
  return col;
}

vec3 sceneAt(vec2 p) {
  if (uIntro == 1) return introAt(p);
  vec2 pl = lens(p);
  vec2 uv = sceneUv(pl);
  vec3 base = texture(uTex, uv).rgb;
  if (uVidMix > 0.0) {
    vec2 vu = (uv - uVidRect.xy) / uVidRect.zw;
    vec2 vo = max(-vu, vu - 1.0);
    float inClip = 1.0 - smoothstep(-0.01, 0.0, max(vo.x, vo.y));
    base = mix(base, texture(uVid, clamp(vu, 0.0, 1.0)).rgb, uVidMix * inClip);
  }
  vec3 col = ambient(base, uv);
  col = mix(col, edge(uv), outside(uv));
  return voidAt(col, p);
}

float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float sdPoly(vec2 p) {
  float d = dot(p - uPoly[0], p - uPoly[0]);
  float s = 1.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uPolyN) break;
    int j = i == 0 ? uPolyN - 1 : i - 1;
    vec2 vi = uPoly[i]; vec2 vj = uPoly[j];
    vec2 e = vj - vi; vec2 w = p - vi;
    vec2 b = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
    d = min(d, dot(b, b));
    bvec3 c = bvec3(p.y >= vi.y, p.y < vj.y, e.x * w.y > e.y * w.x);
    if (all(c) || all(not(c))) s *= -1.0;
  }
  return s * sqrt(d);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  if (uPass == 0) {
    outColor = vec4(sceneAt(p), 1.0);
    return;
  }

  // ---- portal pass
  vec2 c; float R; float d;
  if (uShape == 0) { c = uPortal.xy; R = uPortal.z; d = length(p - c) - R; }
  else if (uShape == 1) { vec2 h = uPortal.zw * 0.5; c = uPortal.xy + h; R = min(h.x, h.y); d = sdBox(p - c, h, uRadius); }
  else { c = uPortal.xy; R = uPortal.z; d = sdPoly(p); }
  float t = clamp(uT, 0.0, 1.0);
  float take = smoothstep(0.8, 1.0, t);
  vec2 pn = (p - c) / max(R, 1.0);

  if (uMode == 1) {
    // enhance: the close-up resolves out of the wide shot through a soft iris
    // the close-up is a square: its edges feather out so the square itself never shows
    vec2 eu = sceneUv(p);
    float edgeIn = smoothstep(0.0, 0.14, min(min(eu.x, 1.0 - eu.x), min(eu.y, 1.0 - eu.y)));
    float mask = (1.0 - smoothstep(-R * 0.15, R * 1.6, d)) * edgeIn;
    float a = max(mask * smoothstep(0.0, 0.45, t), take);
    outColor = vec4(sceneAt(p) * a, a);
    return;
  }

  if (uMode == 2) {
    // glare: a burst of light out of the pupil that hides the cut to the next scene
    float g = pow(sin(3.14159 * t), 1.4);
    float mask = 1.0 - smoothstep(-2.0, 2.0 + R * 0.25, d);
    float a = max(mask * smoothstep(0.15, 0.55, t), take);
    vec3 col = sceneAt(p) * a;
    vec2 dp = p - c;
    float L = max(uRes.x, uRes.y) / uDpr;
    float bloom = exp(-length(dp) / (L * (0.06 + 0.4 * g))) * g;
    float streak = exp(-abs(dp.y) / (L * (0.004 + 0.012 * g))) * exp(-abs(dp.x) / (L * 0.55)) * g;
    float ang = atan(dp.y, dp.x);
    float rays = pow(abs(sin(ang * 9.0 + uTime * 0.25)), 24.0) * exp(-length(dp) / (L * 0.3)) * g;
    vec3 glare = vec3(1.0, 0.86, 0.6) * (bloom * 1.25 + streak * 0.9 + rays * 0.5) + vec3(0.6, 0.75, 1.0) * streak * 0.25;
    outColor = vec4(col + glare, a);
    return;
  }

  if (uMode == 3) {
    // light: the sun passes the edges of the screen, everything goes to light, the next scene comes out of it
    float u = smoothstep(0.5, 0.95, t);
    float L = length(uRes) / uDpr;
    float inSun = 1.0 - smoothstep(-2.0, 2.0, d);
    float glow = exp(-max(d, 0.0) / (R * 0.35 + L * 0.25 * t)) * smoothstep(0.0, 0.45, t);
    float flash = pow(clamp(sin(3.14159 * clamp((t - 0.2) / 0.75, 0.0, 1.0)), 0.0, 1.0), 1.6);
    vec3 warm = vec3(1.0, 0.9, 0.7);
    vec3 lightCol = warm * (inSun * smoothstep(0.15, 0.5, t) * 0.9 + glow * 0.55 + flash * 1.15) * (1.0 - u * 0.85);
    outColor = vec4(sceneAt(p) * u + lightCol, u);
    return;
  }

  if (uMode == 5) {
    float a = smoothstep(0.03, 0.3, t);
    outColor = vec4(sceneAt(p) * a, a);
    return;
  }

  if (uMode == 6) {
    // glitch: the monitor tears into bands, each band either the old picture or the new one, shifted and split
    // into colour channels; the bands settle on the new picture, then the camera goes through it
    float inside = max(1.0 - smoothstep(-0.8, 0.8, d), take);
    float g = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.42, 0.62, t));
    float frameN = floor(uTime * 16.0);
    float bandH = mix(2.0, 14.0, hash(vec2(frameN, 3.7))) * (1.0 + 0.04 * R);
    float row = floor(p.y / bandH);
    float rnd = hash(vec2(row, frameN));
    float on = smoothstep(0.06, 0.5, t);
    float show = max(step(rnd, on), smoothstep(0.48, 0.6, t));
    float shift = (hash(vec2(row * 1.7, frameN + 5.0)) - 0.5) * (6.0 + R * 0.35) * g * step(0.55, hash(vec2(row, frameN + 9.0)));
    vec3 col;
    if (g > 0.01) {
      float split = (1.5 + R * 0.04) * g;
      col = vec3(sceneAt(p + vec2(shift + split, 0.0)).r, sceneAt(p + vec2(shift, 0.0)).g, sceneAt(p + vec2(shift - split, 0.0)).b);
    } else {
      col = sceneAt(p);
    }
    float noise = hash(floor(p / 2.0) + frameN);
    col += (noise - 0.5) * 0.35 * g;
    float roll = fract(uTime * 0.7);
    col += vec3(0.5, 0.75, 1.0) * 0.18 * g * exp(-abs(fract(p.y / max(R * 2.0, 1.0)) - roll) * 30.0);
    // where a band still shows the old picture, it flickers with colour noise instead of being clean
    vec3 tear = vec3(0.35, 0.8, 1.0) * step(0.86, noise) * 0.6 + vec3(1.0, 0.3, 0.6) * step(0.93, hash(vec2(row, frameN + 2.0))) * 0.25;
    float a = inside * show;
    outColor = vec4(col * a + tear * inside * (1.0 - show) * g, a);
    return;
  }

  if (uMode == 4) {
    // display: the screen powers on with the next scene, scanlines and glass fade as the camera goes in
    float inside = max(1.0 - smoothstep(-1.2, 1.2, d), take);
    float on = smoothstep(0.0, 0.22, t);
    float disp = 1.0 - smoothstep(0.35, 0.85, t);
    vec3 col = sceneAt(p);
    float scan = 0.9 + 0.1 * sin(p.y * 3.14159 * 0.66);
    col = mix(col, col * vec3(0.86, 0.96, 1.12) * scan, 0.55 * disp);
    float vig = 1.0 - 0.35 * disp * smoothstep(0.4, 1.3, length(pn * vec2(0.8, 1.0)));
    col *= vig;
    col = mix(vec3(0.03, 0.07, 0.16), col, on);
    col += vec3(0.5, 0.75, 1.0) * 0.12 * disp * (1.0 - smoothstep(0.0, 0.9, length(pn)));
    float halo = exp(-max(d, 0.0) / (6.0 + R * 0.12)) * disp * (1.0 - inside) * on;
    outColor = vec4(col * inside + vec3(0.45, 0.7, 1.0) * halo * 0.45, inside);
    return;
  }

  // veil: the next scene fills the opening; mist lives only along its edges and lifts as we pass through
  // only the opening itself: by the end of the move it already covers the whole screen
  float mask = max(1.0 - smoothstep(-1.2, 1.2, d), smoothstep(0.97, 1.0, t));
  vec3 col = sceneAt(p);
  float f = fbm(pn * 2.2 + vec2(uTime * 0.06, -uTime * 0.045));
  float edgeMist = (1.0 - smoothstep(0.0, uBand, -d)) * (0.55 + 0.45 * f);
  float early = 1.0 - smoothstep(0.0, 0.3, t);
  float clearR = mix(-0.2, 2.2, smoothstep(0.0, 0.3, t));
  float frost = early * (1.0 - smoothstep(clearR - 0.25, clearR + 0.25, length(pn) * (0.9 + 0.3 * f)));
  vec3 fogCol = mix(vec3(0.9, 0.87, 0.8), uRim, 0.35) * (0.7 + 0.35 * f);
  float mist = clamp(edgeMist * (1.0 - smoothstep(0.55, 0.9, t)) + frost * 0.85, 0.0, 0.92);
  col = mix(col, fogCol, mist);
  float sheen = smoothstep(0.12, 0.0, abs(dot(pn, normalize(vec2(1.0, -0.6))) - (t * 5.0 - 1.2))) * 0.3 * early;
  col += vec3(1.0, 0.95, 0.85) * sheen;
  float rim = exp(-abs(d) / (2.0 + uBand * 0.25)) * (1.0 - smoothstep(0.5, 0.85, t));
  outColor = vec4(col * mask + uRim * rim * 0.6, mask);
}
`

/**
 * The ribbons of light behind every page: one full-screen triangle and one small fragment
 * shader, drawn at low resolution and scaled up by the browser. The softness hides the scaling.
 */

const VERTEX = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;

const vec3 NIGHT = vec3(0.0235, 0.0863, 0.1020); // #06161A

vec3 hue(float x) {
  vec3 teal = vec3(0.01, 0.26, 0.31);
  vec3 cyan = vec3(0.08, 0.66, 0.74);
  vec3 sand = vec3(0.95, 0.74, 0.50);
  vec3 amber = vec3(1.00, 0.50, 0.14);
  vec3 coral = vec3(1.00, 0.24, 0.17);
  vec3 c = mix(teal, cyan, smoothstep(0.0, 0.36, x));
  c = mix(c, sand, smoothstep(0.36, 0.55, x));
  c = mix(c, amber, smoothstep(0.52, 0.72, x));
  return mix(c, coral, smoothstep(0.72, 1.0, x));
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  float x = (uv.x - 0.5) * clamp(size.x / size.y, 0.8, 1.7);
  vec3 light = vec3(0.0);

  for (int i = 0; i < 6; i++) {
    float n = float(i);
    float phase = n * 0.55;
    // The upper edge of this sheet, and how far the silk hangs below it.
    float edge = 0.265 + n * 0.034
      + 0.17 * sin(x * 2.1 + phase + time * 0.050)
      + 0.055 * sin(x * 4.7 - phase * 1.7 - time * 0.071)
      + 0.10 * x;
    float turn = sin(x * 2.6 + n * 1.9 + time * 0.043);
    float width = 0.055 + 0.17 * turn * turn;
    float below = edge - uv.y;
    float q = below / width;

    // A sheet turned edge-on gathers its light into a thin bright line.
    float gather = 0.045 / (width + 0.03);
    float body = exp(-max(q, 0.0) * 2.4) * smoothstep(-0.05, 0.10, q);
    float rim = exp(-abs(below) * (90.0 + 60.0 * gather)) * 0.55;
    float glow = exp(-abs(below) * 9.0) * 0.10;
    float weave = 0.93 + 0.07 * sin(q * 15.0 + n * 2.0 + x * 3.0);

    float place = clamp(uv.x + 0.13 * sin(n * 2.1 + time * 0.03) + (q - 0.4) * 0.05, 0.0, 1.0);
    light += hue(place) * (body * weave * (0.30 + 0.85 * gather) + rim * gather * 1.5 + glow);
  }

  // Dark top for the headline, soft floor, and slightly darker sides.
  light *= smoothstep(0.73, 0.40, uv.y) * smoothstep(-0.10, 0.22, uv.y);
  light *= 0.55 + 0.45 * smoothstep(0.0, 0.18, uv.x) * smoothstep(1.0, 0.86, uv.x);

  vec3 color = NIGHT + (1.0 - exp(-light * 1.25)) * 0.92;
  // One step of noise so the dark end has no visible bands.
  color += (hash(gl_FragCoord.xy) - 0.5) / 128.0;
  gl_FragColor = vec4(color, 1.0);
}
`;

const START_TIME = 14;
const MAX_PIXELS = 620;
/** Average gap between browser frames that counts as a struggling device, in milliseconds. */
const SLOW_GAP = 45;

export interface Ribbons {
  /** Frames drawn per second while running. */
  setRate: (framesPerSecond: number) => void;
  setRunning: (running: boolean) => void;
  dispose: () => void;
}

/** Returns null when WebGL is missing, so the still image underneath stays visible. */
export function startRibbons(canvas: HTMLCanvasElement): Ribbons | null {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const sizeUniform = gl.getUniformLocation(program, 'size');
  const timeUniform = gl.getUniformLocation(program, 'time');

  let time = START_TIME;
  let interval = 1000 / 30;
  let running = false;
  let frame = 0;
  let last = 0;
  let lastTick = 0;
  let averageGap = 16;
  let reduced = false;

  const draw = () => {
    gl.uniform2f(sizeUniform, canvas.width, canvas.height);
    gl.uniform1f(timeUniform, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const full = Math.min(0.5, MAX_PIXELS / Math.max(clientWidth, clientHeight));
    const scale = reduced ? full / 2 : full;
    const width = Math.round(clientWidth * scale);
    const height = Math.round(clientHeight * scale);
    if (width === canvas.width && height === canvas.height) return;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
    draw();
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    // When the device cannot keep up, draw a quarter of the pixels, less often.
    averageGap += (Math.min(now - lastTick, 200) - averageGap) * 0.05;
    lastTick = now;
    if (!reduced && averageGap > SLOW_GAP) {
      reduced = true;
      resize();
    }
    const elapsed = now - last;
    if (elapsed < (reduced ? Math.max(interval, 100) : interval) - 2) return;
    last = now;
    time += Math.min(elapsed, 200) / 1000;
    draw();
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    setRate(framesPerSecond) {
      interval = 1000 / framesPerSecond;
    },
    setRunning(next) {
      if (next === running) return;
      running = next;
      cancelAnimationFrame(frame);
      if (next) {
        last = performance.now();
        lastTick = last;
        frame = requestAnimationFrame(tick);
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
    },
  };
}

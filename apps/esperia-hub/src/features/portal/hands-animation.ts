// The hands artwork from esperiaquantum.com (public/brand/hands/). It is split into a human-hand
// layer and a digital-hand layer with a soft mask through the gap between the fingertips
// (hands-split.png). Drawing the second layer additively over the first gives back the exact
// original, so the layers are only moved, never warped: each hand slides along the line joining the
// fingertips, nearly touches, and slides back, while a glow flares at the spark. At rest, and with
// reduced motion, the plain image shows. The animation pauses while off screen.
// The glow and particle colours are part of the artwork, so they are not theme tokens.

export const HANDS_SRC = '/brand/hands';
export const HANDS_WIDTH = 1061;
export const HANDS_HEIGHT = 395;

const MARGIN = 40; // artwork px of canvas margin on every side (matches .canvas in portal.module.scss)
const SPARK = { x: 621, y: 173 };
const REACH = 14.5; // px each fingertip travels; they start 34px apart, so about 5px remain at the peak
const PERIOD = 6.5; // seconds for one reach and return

type Ctx = CanvasRenderingContext2D;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function smoothstep(a: number, b: number, v: number) {
  const x = clamp((v - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
}

/** Everything is zero at t = 0, so the first frame is the untouched picture. */
function pose(t: number) {
  const fadeIn = smoothstep(0, 1.2, t);
  const reach = (1 - Math.cos((t * 2 * Math.PI) / PERIOD)) / 2; // eased: 0 at rest, 1 when closest
  return {
    fadeIn,
    reach,
    dx: REACH * reach,
    floatY: Math.sin((t * 2 * Math.PI) / 13) * 3 * fadeIn,
  };
}

// a few twinkling particles around the rings, in artwork px
const DOTS = Array.from({ length: 26 }, (_, i) => {
  const angle = i * 2.399;
  const r = 0.35 + ((i * 0.618) % 1) * 0.65;
  return {
    x: SPARK.x + Math.cos(angle) * r * 430,
    y: SPARK.y + Math.sin(angle) * r * 175,
    r: 0.8 + (i % 4) * 0.45,
    phase: i * 1.7,
    speed: 0.8 + (i % 5) * 0.3,
    teal: i % 3 === 0,
  };
});

function loaded(img: HTMLImageElement) {
  return new Promise<void>((resolve, reject) => {
    if (img.complete && img.naturalWidth) return resolve();
    img.addEventListener('load', () => resolve(), { once: true });
    img.addEventListener('error', () => reject(new Error('image failed')), { once: true });
  });
}

/** One hand: the artwork with the mask kept (`destination-in`) or cut away (`destination-out`). */
function makeLayer(img: HTMLImageElement, mask: HTMLImageElement, op: GlobalCompositeOperation) {
  const layer = document.createElement('canvas');
  layer.width = HANDS_WIDTH;
  layer.height = HANDS_HEIGHT;
  const ctx = layer.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  ctx.drawImage(img, 0, 0, HANDS_WIDTH, HANDS_HEIGHT);
  ctx.globalCompositeOperation = op;
  ctx.drawImage(mask, 0, 0, HANDS_WIDTH, HANDS_HEIGHT);
  return layer;
}

/** Builds as the hands close and flares at the closest point. */
function drawSpark(ctx: Ctx, glow: number) {
  const { x, y } = SPARK;
  const radius = 60 + 40 * glow;
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, `rgba(255,244,238,${(0.95 * glow).toFixed(3)})`);
  halo.addColorStop(0.1, `rgba(255,190,175,${(0.75 * glow).toFixed(3)})`);
  halo.addColorStop(0.28, `rgba(255,110,100,${(0.4 * glow).toFixed(3)})`);
  halo.addColorStop(0.6, `rgba(222,70,80,${(0.12 * glow).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(222,70,80,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // a cross flare along and across the hands, plus two fainter diagonals
  const flares = [
    [0, 170],
    [Math.PI / 2, 80],
    [Math.PI / 4, 55],
    [-Math.PI / 4, 55],
  ] as const;
  flares.forEach(([angle, length], i) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(1, 0.045);
    const flare = ctx.createRadialGradient(0, 0, 0, 0, 0, length * (0.6 + 0.4 * glow));
    flare.addColorStop(0, `rgba(255,244,236,${((i < 2 ? 0.85 : 0.45) * glow).toFixed(3)})`);
    flare.addColorStop(1, 'rgba(255,110,100,0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.arc(0, 0, length, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawDots(ctx: Ctx, t: number, fadeIn: number) {
  for (const dot of DOTS) {
    const alpha = fadeIn * Math.pow(0.5 + 0.5 * Math.sin(t * dot.speed + dot.phase), 3) * 0.8;
    if (alpha < 0.02) continue;
    const rgb = dot.teal ? '120,230,215' : '255,120,110';
    ctx.fillStyle = `rgba(${rgb},${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(
      dot.x + Math.sin(t * 0.3 + dot.phase) * 3,
      dot.y + Math.cos(t * 0.25 + dot.phase) * 2,
      dot.r,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

export interface HandsElements {
  /** Gets `liveClass` while the canvas replaces the plain image. */
  art: HTMLElement;
  /** Gets the `--float-y` custom property. */
  stage: HTMLElement;
  img: HTMLImageElement;
  canvas: HTMLCanvasElement;
  liveClass: string;
}

/** Starts the animation once the images load. Returns a cleanup function. */
export function animateHands({ art, stage, img, canvas, liveClass }: HandsElements): () => void {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  const ctx: Ctx = context;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let layers: { human: HTMLCanvasElement; digital: HTMLCanvasElement } | null = null;
  let running = false;
  let onScreen = true;
  let disposed = false;
  let raf = 0;
  let last = 0;
  let clock = 0;

  function frame(t: number) {
    if (!layers) return;
    const p = pose(t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const s = canvas.width / (HANDS_WIDTH + 2 * MARGIN);
    ctx.setTransform(s, 0, 0, s, MARGIN * s, MARGIN * s); // artwork coordinates from here on
    ctx.imageSmoothingQuality = 'high';
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(layers.human, p.dx, 0);
    ctx.globalCompositeOperation = 'lighter'; // additive, so the two halves sum back to the original
    ctx.drawImage(layers.digital, -p.dx, 0);
    const glow = Math.pow(p.reach, 1.5) * p.fadeIn;
    if (glow > 0.01) drawSpark(ctx, glow);
    if (p.fadeIn > 0.01) drawDots(ctx, t, p.fadeIn);
    ctx.globalCompositeOperation = 'source-over';
    stage.style.setProperty('--float-y', `${p.floatY.toFixed(2)}px`);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!canvas.offsetWidth || !canvas.offsetHeight) return;
    canvas.width = Math.round(canvas.offsetWidth * dpr);
    canvas.height = Math.round(canvas.offsetHeight * dpr);
  }

  function tick(now: number) {
    raf = 0;
    if (!running) return;
    clock += last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    frame(clock);
    raf = requestAnimationFrame(tick);
  }

  function start() {
    if (disposed || !layers || running || motion.matches || !onScreen) return;
    resize();
    frame(clock);
    art.classList.add(liveClass);
    running = true;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function rest() {
    stop();
    clock = 0;
    art.classList.remove(liveClass);
    stage.style.removeProperty('--float-y');
  }

  const mask = new Image();
  mask.src = `${HANDS_SRC}/hands-split.png`;
  Promise.all([loaded(img), loaded(mask)])
    .then(() => {
      if (disposed) return;
      layers = {
        human: makeLayer(img, mask, 'destination-in'),
        digital: makeLayer(img, mask, 'destination-out'),
      };
      start();
    })
    .catch(() => {
      // the plain picture stays
    });

  const resizeObserver = new ResizeObserver(() => {
    if (running) resize();
  });
  resizeObserver.observe(stage);
  const visibility = new IntersectionObserver((entries) => {
    onScreen = entries[0]?.isIntersecting ?? true;
    if (onScreen) start();
    else stop();
  });
  visibility.observe(art);
  const onMotionChange = () => (motion.matches ? rest() : start());
  motion.addEventListener('change', onMotionChange);

  return () => {
    disposed = true;
    stop();
    resizeObserver.disconnect();
    visibility.disconnect();
    motion.removeEventListener('change', onMotionChange);
  };
}

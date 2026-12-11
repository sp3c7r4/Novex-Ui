"use client";

import { useEffect, useRef } from "react";

/* @info - Five line-art AI faces drifting behind the auth form, bouncing off the
   window edges. Each one wakes when the pointer comes within NEAR px: it turns
   to follow the cursor, blinks and its ink fills blue from the bottom. Drawn as
   superellipsoid heads in SVG; one rAF loop writes attributes directly, so
   React never re-renders. */

type Eye = { x: number; w: number; h: number };
type Spec = { n: number; size: [number, number, number]; eye: Eye };
type Vec = [number, number, number];

const DOT: Eye = { x: 0.34, w: 0.14, h: 0.14 };
const WIDE: Eye = { x: 0.35, w: 0.15, h: 0.1 };

/* n = squareness (2 is a sphere), size = width / height / depth */
const FACES: Spec[] = [
  { n: 4, size: [1, 1, 1], eye: DOT }, // Dot
  { n: 2, size: [1, 1, 1], eye: WIDE }, // Orb
  { n: 6, size: [0.95, 0.95, 0.95], eye: DOT }, // Box
  { n: 3.4, size: [1.18, 0.86, 0.95], eye: WIDE }, // Wide
  { n: 2.5, size: [0.9, 1.12, 0.9], eye: DOT }, // Egg
];

/* Face box in px, the same on every screen. */
const SIZE = 104;
/* Drift speed range, px per second. */
const SPEED = [28, 46];

const R = 120;
const MAX_YAW = 0.7;
const MAX_PITCH = 0.6;
/* How far outside the face the pointer can be and still wake it (about 2 inches). */
const NEAR = 170;

const f = (v: number) => v.toFixed(2);
const path = (pts: Vec[], close = false) =>
  `M${pts.map((p) => `${f(p[0] * R)} ${f(p[1] * R)}`).join("L")}${close ? "Z" : ""}`;

function makeFace(svg: Element, { n, size, eye }: Spec, id: number) {
  const q = (s: string) => Array.from(svg.querySelectorAll(s));
  const stops = q("stop");
  const clips = q("clipPath path");
  const eyes = q(".eye");
  const hatches = q(".hatch");
  const [head] = q(".head");
  const [guide] = q(".guides");

  let yaw = 0;
  let pitch = 0;
  let vy = 0;
  let vp = 0;
  let level = 0;
  let wasNear = false;
  let blinkAt = performance.now() + 1500 + id * 700;

  const rot = ([x, y, z]: Vec): Vec => {
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const y1 = y * cp + z * sp;
    const z1 = -y * sp + z * cp;
    return [x * cy + z1 * sy, y1, -x * sy + z1 * cy];
  };
  const unrot = ([x, y, z]: Vec): Vec => {
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
  };
  const scale = (p: Vec) =>
    rot([p[0] * size[0], p[1] * size[1], p[2] * size[2]]);
  const norm = (v: Vec, k: number) =>
    v.reduce((s, c) => s + Math.abs(c) ** k, 0) ** (1 / n);
  const onFace = (x: number, y: number) =>
    scale([
      x,
      y,
      Math.max(0, 1 - Math.abs(x) ** n - Math.abs(y) ** n) ** (1 / n),
    ]);

  function silhouette() {
    const pts: Vec[] = [];
    for (let i = 0; i < 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      const r = unrot([Math.cos(a), Math.sin(a), 0]);
      const u: Vec = [r[0] * size[0], r[1] * size[1], r[2] * size[2]];
      const m = norm(u, n / (n - 1));
      pts.push(
        scale(
          u.map(
            (c) => (Math.sign(c) * Math.abs(c) ** (1 / (n - 1))) / m,
          ) as Vec,
        ),
      );
    }
    return path(pts, true);
  }

  function guides() {
    let d = "";
    for (const axis of [0, 1]) {
      let run: Vec[] = [];
      for (let i = 0; i <= 240; i++) {
        const a = (i / 240) * Math.PI * 2;
        const v: Vec = axis
          ? [Math.sin(a), 0, Math.cos(a)]
          : [0, Math.sin(a), Math.cos(a)];
        const m = norm(v, n);
        const p = v.map((c) => c / m) as Vec;
        const normal = rot(
          p.map(
            (c, j) => (Math.sign(c) * Math.abs(c) ** (n - 1)) / size[j],
          ) as Vec,
        );
        if (normal[2] > 0) run.push(scale(p));
        else {
          if (run.length > 1) d += path(run);
          run = [];
        }
      }
      if (run.length > 1) d += path(run);
    }
    return d;
  }

  /* Sizes are divided by the head size so round eyes stay round. */
  function oval(cx: number, open: number) {
    const pts: Vec[] = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push(
        onFace(
          cx + (eye.w * Math.cos(a)) / size[0],
          (eye.h * open * Math.sin(a)) / size[1],
        ),
      );
    }
    return pts;
  }

  function hatch(pts: Vec[]) {
    const xs = pts.map((p) => p[0] * R);
    const ys = pts.map((p) => p[1] * R);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    let d = "";
    for (let x = x0 - (y1 - y0); x < x1; x += 6)
      d += `M${f(x)} ${f(y1)}L${f(x + y1 - y0)} ${f(y0)}`;
    return d;
  }

  /* Geometry is rebuilt only when the drawn pose changes, so a face that is
     drifting but idle costs nothing beyond its transform. */
  let drawn = "";
  let drawnLevel = -1;

  return (
    now: number,
    dt: number,
    pointer: [number, number] | null,
    calm: boolean,
    cx: number,
    cy: number,
  ) => {
    let ty = 0;
    let tp = 0;
    let near = false;
    if (pointer) {
      const dx = pointer[0] - cx;
      const dy = pointer[1] - cy;
      near = Math.hypot(dx, dy) < SIZE / 2 + NEAR;
      if (near) {
        const depth = SIZE * 0.8;
        ty = MAX_YAW * Math.tanh(dx / depth);
        tp = MAX_PITCH * Math.tanh(dy / depth);
      }
    }
    if (near && !wasNear) blinkAt = now + 60;
    wasNear = near;

    if (calm) {
      yaw = ty * 0.5;
      pitch = tp * 0.5;
    } else {
      vy += ((ty - yaw) * 120 - vy * 17) * dt;
      yaw += vy * dt;
      vp += ((tp - pitch) * 120 - vp * 17) * dt;
      pitch += vp * dt;
      /* Snap once settled so the spring stops asking for redraws. */
      if (Math.abs(ty - yaw) < 1e-3 && Math.abs(vy) < 1e-3) {
        yaw = ty;
        vy = 0;
      }
      if (Math.abs(tp - pitch) < 1e-3 && Math.abs(vp) < 1e-3) {
        pitch = tp;
        vp = 0;
      }
    }

    level = Math.max(0, Math.min(1, level + (near ? dt / 0.35 : -dt / 0.6)));
    if (level !== drawnLevel) {
      drawnLevel = level;
      const edge = 1.12 - level * 1.02;
      stops[0].setAttribute("offset", f(Math.max(0, Math.min(1, edge - 0.12))));
      stops[1].setAttribute("offset", f(Math.min(1, edge)));
    }

    let open = 1;
    const since = now - blinkAt;
    if (since > 0 && !calm) {
      open = Math.max(0.08, Math.abs(since / 90 - 1));
      if (since > 180) {
        open = 1;
        blinkAt = now + 2500 + Math.random() * 3500;
      }
    }

    const pose = `${yaw.toFixed(3)} ${pitch.toFixed(3)} ${open.toFixed(2)}`;
    if (pose === drawn) return;
    const turned = !drawn || pose.slice(0, -5) !== drawn.slice(0, -5);
    drawn = pose;

    /* A blink only moves the eyes; the head and guides need the turn. */
    if (turned) {
      head.setAttribute("d", silhouette());
      guide.setAttribute("d", guides());
    }
    [-1, 1].forEach((side, i) => {
      const pts = oval((side * eye.x) / size[0], open);
      const d = path(pts, true);
      eyes[i].setAttribute("d", d);
      clips[i].setAttribute("d", d);
      hatches[i].setAttribute("d", hatch(pts));
    });
  };
}

/* Hit radius for face-to-face bounces: a little inside the box, since the
   heads do not fill their corners. */
const HIT = SIZE * 0.46;

type Body = { x: number; y: number; vx: number; vy: number };

/* Start spots spread over the whole window: each face gets its own column
   and its own row (rows shuffled), then a random spot inside that cell. */
function scatter(count: number, w: number, h: number): Body[] {
  const rows = Array.from({ length: count }, (_, i) => i).sort(
    () => Math.random() - 0.5,
  );
  const cw = Math.max(0, w - SIZE) / count;
  const ch = Math.max(0, h - SIZE) / count;
  const bodies: Body[] = [];
  for (let i = 0; i < count; i++) {
    const x = (i + 0.2 + Math.random() * 0.6) * cw;
    const y = (rows[i] + 0.2 + Math.random() * 0.6) * ch;
    const a = Math.random() * Math.PI * 2;
    const v = SPEED[0] + Math.random() * (SPEED[1] - SPEED[0]);
    bodies.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
  }
  return bodies;
}

/* Moves every face one step: off the window edges, then off each other
   (equal-mass elastic bounce, so speeds stay steady). Phones let a face hang
   half off the left and right edges so it does not crowd the form. */
function step(bodies: Body[], dt: number) {
  const out = innerWidth < 640 ? SIZE / 2 : 0;
  const maxX = innerWidth - SIZE + out;
  const maxY = Math.max(0, innerHeight - SIZE);
  for (const b of bodies) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -out || b.x > maxX) {
      b.x = Math.min(maxX, Math.max(-out, b.x));
      b.vx = b.x <= -out ? Math.abs(b.vx) : -Math.abs(b.vx);
    }
    if (b.y < 0 || b.y > maxY) {
      b.y = Math.min(maxY, Math.max(0, b.y));
      b.vy = b.y <= 0 ? Math.abs(b.vy) : -Math.abs(b.vy);
    }
  }
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i];
      const b = bodies[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d = Math.hypot(dx, dy) || 0.01;
      if (d >= HIT * 2) continue;
      const nx = dx / d;
      const ny = dy / d;
      /* Push apart so they never sit inside each other. */
      const push = (HIT * 2 - d) / 2;
      a.x += nx * push;
      a.y += ny * push;
      b.x -= nx * push;
      b.y -= ny * push;
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing < 0) {
        a.vx -= closing * nx;
        a.vy -= closing * ny;
        b.vx += closing * nx;
        b.vy += closing * ny;
      }
    }
  }
}

export function AuthAvatars() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const boxes = refs.current.filter((b): b is HTMLDivElement => b !== null);
    const updates = boxes.map((box, i) => makeFace(box, FACES[i], i));
    const bodies = scatter(boxes.length, innerWidth, innerHeight);

    let pointer: [number, number] | null = null;
    const move = (e: PointerEvent) => {
      pointer = [e.clientX, e.clientY];
    };
    const leave = () => {
      pointer = null;
    };
    addEventListener("pointermove", move);
    addEventListener("pointerdown", move);
    document.documentElement.addEventListener("pointerleave", leave);

    let last = performance.now();
    let raf = requestAnimationFrame(function frame(now) {
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      if (!calm) step(bodies, dt);
      for (let i = 0; i < boxes.length; i++) {
        const b = bodies[i];
        boxes[i].style.transform = `translate3d(${f(b.x)}px, ${f(b.y)}px, 0)`;
        updates[i](now, dt, pointer, calm, b.x + SIZE / 2, b.y + SIZE / 2);
      }
      raf = requestAnimationFrame(frame);
    });

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    /* Decorative only: fixed to the window and clipped, so a face hanging off
       the edge never adds a scrollbar. */
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
    >
      {FACES.map((_, id) => (
        /* Moved by a plain wrapper: restyling the svg itself every frame cost
           far more style work than moving a div. */
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: FACES is a fixed list
          key={id}
          ref={(el) => {
            refs.current[id] = el;
          }}
          className="absolute top-0 left-0 will-change-transform"
          style={{ transform: "translate3d(-200px, -200px, 0)" }}
        >
          <svg
            aria-hidden="true"
            viewBox="-180 -180 360 360"
            className="overflow-visible"
            width={SIZE}
            height={SIZE}
            fill="none"
            stroke={`url(#auth-ink-${id})`}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <defs>
              <linearGradient
                id={`auth-ink-${id}`}
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="-180"
                x2="0"
                y2="180"
              >
                <stop
                  offset="1"
                  style={{ stopColor: "var(--muted-foreground)" }}
                />
                <stop offset="1" style={{ stopColor: "var(--glow)" }} />
              </linearGradient>
              <clipPath id={`auth-eye-a-${id}`}>
                <path />
              </clipPath>
              <clipPath id={`auth-eye-b-${id}`}>
                <path />
              </clipPath>
            </defs>
            <path className="head" />
            <path
              className="guides"
              strokeDasharray="3 5"
              strokeOpacity={0.6}
              strokeWidth={1.1}
            />
            <path
              className="hatch"
              clipPath={`url(#auth-eye-a-${id})`}
              strokeWidth={1}
            />
            <path
              className="hatch"
              clipPath={`url(#auth-eye-b-${id})`}
              strokeWidth={1}
            />
            <path className="eye" />
            <path className="eye" />
          </svg>
        </div>
      ))}
    </div>
  );
}

import type { ProjectileSimulation } from "@/lib/dsl/schema";

export interface ProjectileMetrics {
  thetaRad: number;
  v0x: number;
  v0y: number;
  timeOfFlight: number;
  apexTime: number;
  apexX: number;
  maxHeight: number;
  horizontalRange: number;
  impactVy: number;
  impactSpeed: number;
  worldScale: number;
}

export interface ProjectileSample {
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
}

export function computeProjectileMetrics(
  sim: ProjectileSimulation
): ProjectileMetrics {
  const thetaRad = (sim.launchAngleDeg * Math.PI) / 180;
  const v0x = sim.initialSpeed * Math.cos(thetaRad);
  const v0y = sim.initialSpeed * Math.sin(thetaRad);
  const g = sim.gravity;
  const y0 = sim.initialHeight;

  const discriminant = v0y * v0y + 2 * g * y0;
  const timeOfFlight = (v0y + Math.sqrt(Math.max(0, discriminant))) / g;
  const apexTime = v0y / g;
  const apexX = v0x * apexTime;
  const maxHeight = y0 + (v0y * v0y) / (2 * g);
  const horizontalRange = v0x * timeOfFlight;
  const impactVy = v0y - g * timeOfFlight;
  const impactSpeed = Math.hypot(v0x, impactVy);
  const worldScale = 10 / Math.max(horizontalRange, maxHeight, 1);

  return {
    thetaRad,
    v0x,
    v0y,
    timeOfFlight,
    apexTime,
    apexX,
    maxHeight,
    horizontalRange,
    impactVy,
    impactSpeed,
    worldScale,
  };
}

export function sampleProjectileAt(
  sim: ProjectileSimulation,
  metrics: ProjectileMetrics,
  t: number
): ProjectileSample {
  const clampedT = Math.min(Math.max(t, 0), metrics.timeOfFlight);
  const x = metrics.v0x * clampedT;
  const y = Math.max(
    0,
    sim.initialHeight +
      metrics.v0y * clampedT -
      0.5 * sim.gravity * clampedT * clampedT
  );
  const vx = metrics.v0x;
  const vy = metrics.v0y - sim.gravity * clampedT;
  const speed = Math.hypot(vx, vy);

  return { x, y, vx, vy, speed };
}

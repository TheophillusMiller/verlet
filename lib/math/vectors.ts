import type { Vec3, VectorCrossSimulation } from "@/lib/dsl/schema";

export interface VectorCrossMetrics {
  magA: number;
  magB: number;
  dot: number;
  angleDeg: number;
  cross: Vec3;
  magCross: number;
  isCollinear: boolean;
}

export function computeVectorCrossMetrics(
  sim: VectorCrossSimulation
): VectorCrossMetrics {
  const [ax, ay, az] = sim.vectorA;
  const [bx, by, bz] = sim.vectorB;

  const magA = Math.hypot(ax, ay, az);
  const magB = Math.hypot(bx, by, bz);
  const dot = ax * bx + ay * by + az * bz;

  const cross: Vec3 = [
    ay * bz - az * by,
    az * bx - ax * bz,
    ax * by - ay * bx,
  ];
  const magCross = Math.hypot(cross[0], cross[1], cross[2]);

  let angleDeg = 0;
  if (magA > 1e-6 && magB > 1e-6) {
    const cosTheta = Math.min(1, Math.max(-1, dot / (magA * magB)));
    angleDeg = (Math.acos(cosTheta) * 180) / Math.PI;
  }

  const isCollinear = magA < 1e-4 || magB < 1e-4 || magCross < 1e-3;

  return {
    magA,
    magB,
    dot,
    angleDeg,
    cross,
    magCross,
    isCollinear,
  };
}

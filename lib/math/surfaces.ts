import type { SurfaceEquation, SurfaceGraphSimulation } from "@/lib/dsl/schema";

export interface SurfaceEvaluation {
  y: number;
  dfdx: number;
  dfdz: number;
}

export interface SurfaceMetrics {
  equationLabel: string;
  sampleX: number;
  sampleZ: number;
  sampleY: number;
  gradX: number;
  gradZ: number;
  gradMag: number;
  minY: number;
  maxY: number;
  xyScale: number;
  yScale: number;
}

export function evaluateSurface(
  eq: SurfaceEquation,
  x: number,
  z: number,
  amplitude: number,
  frequency: number
): SurfaceEvaluation {
  switch (eq) {
    case "saddle": {
      const k = amplitude * (frequency / 4);
      return {
        y: k * (x * x - z * z),
        dfdx: 2 * k * x,
        dfdz: -2 * k * z,
      };
    }
    case "paraboloid": {
      const k = amplitude * (frequency / 6);
      return {
        y: k * (x * x + z * z) - amplitude,
        dfdx: 2 * k * x,
        dfdz: 2 * k * z,
      };
    }
    case "wave_interference": {
      const r1 = Math.sqrt((x - 1.5) * (x - 1.5) + z * z + 0.04);
      const r2 = Math.sqrt((x + 1.5) * (x + 1.5) + z * z + 0.04);
      const factor = amplitude * 0.65;
      const y = factor * (Math.sin(frequency * r1) + Math.sin(frequency * r2));
      const c1 = factor * frequency * Math.cos(frequency * r1);
      const c2 = factor * frequency * Math.cos(frequency * r2);
      const dfdx = c1 * ((x - 1.5) / r1) + c2 * ((x + 1.5) / r2);
      const dfdz = c1 * (z / r1) + c2 * (z / r2);
      return { y, dfdx, dfdz };
    }
    case "gaussian_bell": {
      const r2 = x * x + z * z;
      const coeff = (frequency * frequency) / 6;
      const expTerm = Math.exp(-coeff * r2);
      const y = amplitude * 2.0 * expTerm;
      const dFactor = -2 * coeff * y;
      return {
        y,
        dfdx: dFactor * x,
        dfdz: dFactor * z,
      };
    }
  }
}

export function getSurfaceEquationLabel(eq: SurfaceEquation): string {
  switch (eq) {
    case "saddle":
      return "f(x,z) = A·(ω/4)(x² − z²)";
    case "paraboloid":
      return "f(x,z) = A·(ω/6)(x² + z²) − A";
    case "wave_interference":
      return "f(x,z) = 0.65A·(sin ωr₁ + sin ωr₂)";
    case "gaussian_bell":
      return "f(x,z) = 2A·exp(−ω²(x² + z²)/6)";
  }
}

export function computeSurfaceMetrics(
  sim: SurfaceGraphSimulation
): SurfaceMetrics {
  const samples = 32;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i <= samples; i++) {
    const x = -sim.domain + (2 * sim.domain * i) / samples;
    for (let j = 0; j <= samples; j++) {
      const z = -sim.domain + (2 * sim.domain * j) / samples;
      const { y } = evaluateSurface(
        sim.presetEquation,
        x,
        z,
        sim.amplitude,
        sim.frequency
      );
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  const maxAbsY = Math.max(Math.abs(minY), Math.abs(maxY), 0.1);
  const xyScale = 5.0 / sim.domain;
  const yScale = maxAbsY > 4.2 ? 4.2 / maxAbsY : 1.0;

  const sampleX = sim.domain * 0.32;
  const sampleZ = sim.domain * 0.22;
  const sampleEval = evaluateSurface(
    sim.presetEquation,
    sampleX,
    sampleZ,
    sim.amplitude,
    sim.frequency
  );

  return {
    equationLabel: getSurfaceEquationLabel(sim.presetEquation),
    sampleX,
    sampleZ,
    sampleY: sampleEval.y,
    gradX: sampleEval.dfdx,
    gradZ: sampleEval.dfdz,
    gradMag: Math.hypot(sampleEval.dfdx, sampleEval.dfdz),
    minY,
    maxY,
    xyScale,
    yScale,
  };
}

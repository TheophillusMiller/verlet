export type EvalEngine = "projectile" | "vector_cross" | "surface_graph";

export interface BenchmarkCase {
  id: string;
  prompt: string;
  expectedEngine: EvalEngine;
  categoryLabel: string;
}

export interface EvalCaseResult {
  id: string;
  prompt: string;
  categoryLabel: string;
  expectedEngine: EvalEngine;
  actualEngine: EvalEngine | null;
  engineMatched: boolean;
  schemaValid: boolean;
  repaired: boolean;
  fallbackUsed: boolean;
  attempts: number;
  latencyMs: number;
  toolCalled: string | null;
  modelUsed: string | null;
  error?: string;
}

export interface EvalSummary {
  totalCases: number;
  schemaPassCount: number;
  schemaPassRate: number;
  firstTryPassCount: number;
  firstTryPassRate: number;
  engineMatchCount: number;
  engineRoutingAccuracy: number;
  repairedCount: number;
  fallbackCount: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  avgLatencyMs: number;
}

export interface EvalRunReport {
  source: "baseline" | "live";
  model: string;
  sampleSize: number;
  timestamp: string;
  summary: EvalSummary;
  results: EvalCaseResult[];
}

/**
 * 15 diverse physics and multivariable calculus prompts interleaved round-robin
 * across the three simulation engines so any `sampleSize` (e.g. 6 or 15) is balanced.
 */
export const BENCHMARK_SUITE: readonly BenchmarkCase[] = [
  {
    id: "proj-mars-basketball",
    prompt: "Launch a basketball at 60 degrees on Mars with speed 16 m/s",
    expectedEngine: "projectile",
    categoryLabel: "Projectile • Mars",
  },
  {
    id: "vec-orthogonal-3d",
    prompt:
      "Compute the cross product of orthogonal vectors A = [3, 0, 0] and B = [0, 0, 2]",
    expectedEngine: "vector_cross",
    categoryLabel: "Vector • Orthogonal",
  },
  {
    id: "surf-saddle-gradient",
    prompt:
      "Plot a hyperbolic saddle surface with wireframe and steepest ascent gradient",
    expectedEngine: "surface_graph",
    categoryLabel: "Surface • Saddle",
  },
  {
    id: "proj-lunar-cliff",
    prompt:
      "Fire a probe off a 25 meter cliff on the Moon at a 30 degree angle",
    expectedEngine: "projectile",
    categoryLabel: "Projectile • Lunar Cliff",
  },
  {
    id: "vec-collinear-zero",
    prompt:
      "Show the cross product of collinear parallel vectors [2, 1, 0] and [4, 2, 0]",
    expectedEngine: "vector_cross",
    categoryLabel: "Vector • Collinear",
  },
  {
    id: "surf-paraboloid-bowl",
    prompt:
      "Graph an elliptic paraboloid bowl with its analytical gradient vector",
    expectedEngine: "surface_graph",
    categoryLabel: "Surface • Paraboloid",
  },
  {
    id: "proj-earth-45",
    prompt:
      "Simulate a cannonball on Earth at 45 degrees and 42 m/s for maximum range",
    expectedEngine: "projectile",
    categoryLabel: "Projectile • 45° Range",
  },
  {
    id: "vec-3d-parallelogram",
    prompt:
      "Visualize vectors [2, 1, -1] and [-1, 3, 2] with their spanned parallelogram area",
    expectedEngine: "vector_cross",
    categoryLabel: "Vector • 3D Area",
  },
  {
    id: "surf-wave-interference",
    prompt:
      "Render a high-frequency dual-source wave interference surface across domain 6",
    expectedEngine: "surface_graph",
    categoryLabel: "Surface • Interference",
  },
  {
    id: "proj-jupiter-steep",
    prompt:
      "Throw a heavy ball at 75 degrees under Jupiter gravity with speed 35 m/s",
    expectedEngine: "projectile",
    categoryLabel: "Projectile • Jupiter",
  },
  {
    id: "vec-torque-rhr",
    prompt:
      "Demonstrate torque r x F using the right-hand rule sweep arc in 3D space",
    expectedEngine: "vector_cross",
    categoryLabel: "Vector • Torque RHR",
  },
  {
    id: "surf-gaussian-steep",
    prompt:
      "Visualize a steep Gaussian bell peak with analytical gradient nabla f",
    expectedEngine: "surface_graph",
    categoryLabel: "Surface • Gaussian Peak",
  },
  {
    id: "proj-rooftop-low",
    prompt:
      "Launch a dart from a 12 meter rooftop at 15 degrees on Earth with velocity vectors",
    expectedEngine: "projectile",
    categoryLabel: "Projectile • Rooftop",
  },
  {
    id: "vec-anticommutative",
    prompt:
      "Compare two skewed 3D vectors and their normal cross product perpendicular to both",
    expectedEngine: "vector_cross",
    categoryLabel: "Vector • Normal",
  },
  {
    id: "surf-gaussian-broad",
    prompt:
      "Plot a broad low-frequency Gaussian hill over domain 8 with gradient arrow",
    expectedEngine: "surface_graph",
    categoryLabel: "Surface • Broad Bell",
  },
];

export function selectBenchmarkCases(sampleSize: number): BenchmarkCase[] {
  const clamped = Math.max(
    1,
    Math.min(BENCHMARK_SUITE.length, Math.floor(sampleSize))
  );
  return BENCHMARK_SUITE.slice(0, clamped);
}

function roundPercent(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((count / total) * 1000) / 10;
}

function nearestRankPercentile(sortedAsc: number[], percentile: number): number {
  if (sortedAsc.length === 0) return 0;
  const idx = Math.min(
    sortedAsc.length - 1,
    Math.max(0, Math.ceil((percentile / 100) * sortedAsc.length) - 1)
  );
  return Math.round(sortedAsc[idx]);
}

export function computeEvalSummary(results: EvalCaseResult[]): EvalSummary {
  const totalCases = results.length;
  const schemaPassCount = results.filter((r) => r.schemaValid).length;
  const firstTryPassCount = results.filter(
    (r) => r.schemaValid && !r.repaired && !r.fallbackUsed && r.attempts === 1
  ).length;
  const engineMatchCount = results.filter(
    (r) => r.schemaValid && r.engineMatched
  ).length;
  const repairedCount = results.filter((r) => r.repaired).length;
  const fallbackCount = results.filter((r) => r.fallbackUsed).length;

  const sortedLatencies = results
    .map((r) => r.latencyMs)
    .filter((ms) => Number.isFinite(ms) && ms >= 0)
    .sort((a, b) => a - b);

  const avgLatencyMs =
    sortedLatencies.length > 0
      ? Math.round(
          sortedLatencies.reduce((acc, ms) => acc + ms, 0) /
            sortedLatencies.length
        )
      : 0;

  return {
    totalCases,
    schemaPassCount,
    schemaPassRate: roundPercent(schemaPassCount, totalCases),
    firstTryPassCount,
    firstTryPassRate: roundPercent(firstTryPassCount, totalCases),
    engineMatchCount,
    engineRoutingAccuracy: roundPercent(engineMatchCount, totalCases),
    repairedCount,
    fallbackCount,
    p50LatencyMs: nearestRankPercentile(sortedLatencies, 50),
    p95LatencyMs: nearestRankPercentile(sortedLatencies, 95),
    avgLatencyMs,
  };
}

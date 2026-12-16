import { NextResponse } from "next/server";
import { z } from "zod";
import {
  SceneGenerationError,
  generateSceneFromPrompt,
  resolveGoogleApiKey,
} from "@/lib/ai/generate-scene";
import {
  DEFAULT_MODEL,
  SUPPORTED_MODELS,
  type VerletModelId,
} from "@/lib/ai/types";
import baselineResults from "@/lib/eval/baseline-results.json";
import {
  BENCHMARK_SUITE,
  computeEvalSummary,
  selectBenchmarkCases,
  type EvalCaseResult,
  type EvalEngine,
  type EvalRunReport,
} from "@/lib/eval/benchmark-suite";
import { checkRateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;

const EVAL_RATE_LIMIT = {
  key: "eval",
  limit: 3,
  windowMs: 10 * 60 * 1000,
};

const EvalRequestSchema = z.object({
  model: z.enum(SUPPORTED_MODELS).optional().default(DEFAULT_MODEL),
  sampleSize: z
    .number()
    .int()
    .min(1)
    .max(BENCHMARK_SUITE.length)
    .optional()
    .default(6),
});

function sanitizeErrorMessage(message: string): string {
  return message
    .replace(/AQ\.[A-Za-z0-9._-]+/g, "[REDACTED_KEY]")
    .replace(/AIza[A-Za-z0-9._-]+/g, "[REDACTED_KEY]");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET() {
  return NextResponse.json(baselineResults as EvalRunReport, { status: 200 });
}

export async function POST(request: Request) {
  let rawBody: unknown = {};
  try {
    const text = await request.text();
    if (text.trim().length > 0) {
      rawBody = JSON.parse(text);
    }
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON request body.",
        code: "INVALID_JSON",
      },
      { status: 400 }
    );
  }

  const parsedRequest = EvalRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error: "Invalid evaluation parameters.",
        code: "VALIDATION_ERROR",
        issues: parsedRequest.error.issues,
      },
      { status: 400 }
    );
  }

  const apiKey = resolveGoogleApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Missing GOOGLE_GENERATIVE_AI_API_KEY. Use the bundled 15-case baseline to inspect verified metrics offline.",
        code: "MISSING_API_KEY",
      },
      { status: 503 }
    );
  }

  const rateLimit = checkRateLimit(request, EVAL_RATE_LIMIT);
  if (!rateLimit.allowed) {
    const retryMinutes = Math.max(1, Math.ceil(rateLimit.retryAfterSeconds / 60));
    return NextResponse.json(
      {
        error: `Eval rate limit reached (3 live benchmark runs per 10 minutes). Please retry in ~${retryMinutes} min or load the bundled 15-case baseline.`,
        code: "RATE_LIMITED",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
          "X-RateLimit-Limit": String(rateLimit.limit),
          "X-RateLimit-Remaining": String(rateLimit.remaining),
        },
      }
    );
  }

  const model: VerletModelId = parsedRequest.data.model;
  const sampleSize = parsedRequest.data.sampleSize;
  const cases = selectBenchmarkCases(sampleSize);
  const results: EvalCaseResult[] = [];

  for (let i = 0; i < cases.length; i++) {
    const item = cases[i];
    const startedAt = Date.now();
    let hitRateLimit = false;

    try {
      const response = await generateSceneFromPrompt({
        prompt: item.prompt,
        model,
      });

      const actualEngine: EvalEngine = response.scene.simulation.engine;
      const engineMatched = actualEngine === item.expectedEngine;

      results.push({
        id: item.id,
        prompt: item.prompt,
        categoryLabel: item.categoryLabel,
        expectedEngine: item.expectedEngine,
        actualEngine,
        engineMatched,
        schemaValid: true,
        repaired: response.meta.repaired,
        fallbackUsed: response.meta.fallbackUsed,
        attempts: response.meta.attempts,
        latencyMs: response.meta.latencyMs,
        toolCalled: response.meta.toolCalled,
        modelUsed: response.meta.model,
      });
    } catch (error) {
      const elapsed = Math.max(1, Date.now() - startedAt);
      const is429 =
        error instanceof SceneGenerationError && error.statusCode === 429;
      if (is429) {
        hitRateLimit = true;
      }

      const message =
        error instanceof Error ? error.message : "Evaluation case failed.";

      results.push({
        id: item.id,
        prompt: item.prompt,
        categoryLabel: item.categoryLabel,
        expectedEngine: item.expectedEngine,
        actualEngine: null,
        engineMatched: false,
        schemaValid: false,
        repaired: false,
        fallbackUsed: false,
        attempts: 1,
        latencyMs: elapsed,
        toolCalled: null,
        modelUsed: model,
        error: sanitizeErrorMessage(message),
      });
    }

    if (i < cases.length - 1) {
      await sleep(hitRateLimit ? 2500 : 650);
    }
  }

  const report: EvalRunReport = {
    source: "live",
    model,
    sampleSize: cases.length,
    timestamp: new Date().toISOString(),
    summary: computeEvalSummary(results),
    results,
  };

  return NextResponse.json(report, { status: 200 });
}

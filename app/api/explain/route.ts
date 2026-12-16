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
  type ExplainResponse,
} from "@/lib/ai/types";
import { routeOfflinePrompt } from "@/lib/dsl/router";
import { checkRateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;

const EXPLAIN_RATE_LIMIT = {
  key: "explain",
  limit: 15,
  windowMs: 10 * 60 * 1000,
};

const ExplainRequestSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, "Prompt must not be empty.")
    .max(500, "Prompt must be 500 characters or fewer."),
  model: z.enum(SUPPORTED_MODELS).optional().default(DEFAULT_MODEL),
});

function sanitizeErrorMessage(message: string): string {
  return message
    .replace(/AQ\.[A-Za-z0-9._-]+/g, "[REDACTED_KEY]")
    .replace(/AIza[A-Za-z0-9._-]+/g, "[REDACTED_KEY]");
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON request body.",
        code: "INVALID_JSON",
      },
      { status: 400 }
    );
  }

  const parsedRequest = ExplainRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error: "Invalid request parameters.",
        code: "VALIDATION_ERROR",
        issues: parsedRequest.error.issues,
      },
      { status: 400 }
    );
  }

  const { prompt, model } = parsedRequest.data;
  const apiKey = resolveGoogleApiKey();

  if (!apiKey) {
    const start = Date.now();
    const routed = routeOfflinePrompt(prompt);
    const payload: ExplainResponse = {
      scene: routed.scene,
      meta: {
        mode: "offline-fallback",
        model: "offline-router",
        toolCalled: "offline_preset_router",
        latencyMs: Math.max(1, Date.now() - start),
        attempts: 1,
        repaired: false,
        fallbackUsed: true,
        schemaValid: true,
        note: routed.matchNote,
      },
    };
    return NextResponse.json(payload, { status: 200 });
  }

  const rateLimit = checkRateLimit(request, EXPLAIN_RATE_LIMIT);
  if (!rateLimit.allowed) {
    const retryMinutes = Math.max(1, Math.ceil(rateLimit.retryAfterSeconds / 60));
    return NextResponse.json(
      {
        error: `Rate limit reached (15 live prompts per 10 minutes). Please retry in ~${retryMinutes} min or explore the built-in presets.`,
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

  try {
    const result = await generateSceneFromPrompt({ prompt, model });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof SceneGenerationError) {
      const status = error.statusCode === 429 ? 429 : 500;
      return NextResponse.json(
        {
          error: sanitizeErrorMessage(error.message),
          code: error.code,
        },
        { status }
      );
    }

    const message =
      error instanceof Error ? error.message : "Unexpected server error.";
    return NextResponse.json(
      {
        error: sanitizeErrorMessage(message),
        code: "GENERATION_FAILED",
      },
      { status: 500 }
    );
  }
}

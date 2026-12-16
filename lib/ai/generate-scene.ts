import {
  APICallError,
  InvalidToolInputError,
  NoSuchToolError,
  ToolChoiceViolationError,
  generateText,
  tool,
} from "ai";
import { createGoogleGenerativeAI, google } from "@ai-sdk/google";
import { createVertex } from "@ai-sdk/google-vertex";
import { z } from "zod";
import {
  SceneDSLSchema,
  SurfaceEquationSchema,
  type SceneDSL,
  type Vec3,
} from "@/lib/dsl/schema";
import {
  DEFAULT_MODEL,
  FALLBACK_MODEL,
  type ExplainResponse,
  type VerletModelId,
} from "./types";

const ToolVec3Schema = z
  .array(z.number().finite())
  .min(3)
  .max(3)
  .describe("3D coordinate [x, y, z].");

const BoundedToolVec3Schema = z
  .array(z.number().finite().min(-5).max(5))
  .min(3)
  .max(3)
  .describe("3D vector [x, y, z] with each component in [-5, 5].");

const ToolCameraPoseSchema = z.object({
  position: ToolVec3Schema.describe("Camera position [x, y, z] in world space."),
  target: ToolVec3Schema.describe("OrbitControls target [x, y, z]."),
});

const ToolStepSchema = z.object({
  title: z.string().min(1).describe("Concise step title (2-5 words)."),
  caption: z
    .string()
    .min(1)
    .describe("Clear 1-2 sentence educational explanation for this step."),
  highlight: z
    .string()
    .optional()
    .describe("Short equation or numeric callout, e.g. 'g = 3.71 m/s²'."),
  camera: ToolCameraPoseSchema.optional().describe(
    "Optional step camera pose framed cleanly inside the center canvas."
  ),
});

const SharedSceneFields = {
  title: z
    .string()
    .min(1)
    .describe("Concise STEM visualization title (e.g. 'Projectile: Basketball on Mars')."),
  summary: z
    .string()
    .min(1)
    .describe("1-2 sentence scientific summary of the scene."),
  camera: ToolCameraPoseSchema.describe(
    "Default camera pose leaving generous margins for left and right HUD panels."
  ),
  steps: z
    .array(ToolStepSchema)
    .min(3)
    .max(4)
    .describe("3 to 4 guided pedagogical steps."),
};

const renderProjectileTool = tool({
  description:
    "Render a 3D ballistic projectile kinematics simulation (launch angle, initial speed, gravity, initial height, and live velocity vectors). Use for throws, launches, orbits/gravity comparisons, cliffs, or trajectories.",
  inputSchema: z.object({
    ...SharedSceneFields,
    initialSpeed: z
      .number()
      .finite()
      .min(1)
      .max(100)
      .describe("Launch speed v0 in m/s (1 to 100)."),
    launchAngleDeg: z
      .number()
      .finite()
      .min(1)
      .max(89)
      .describe("Launch angle theta in degrees above horizontal (1 to 89)."),
    gravity: z
      .number()
      .finite()
      .min(0.5)
      .max(30)
      .describe(
        "Gravitational acceleration g in m/s^2 (Earth=9.81, Moon=1.62, Mars=3.71, Jupiter=24.79)."
      ),
    initialHeight: z
      .number()
      .finite()
      .min(0)
      .max(50)
      .describe("Initial launch height y0 in meters (0 to 50)."),
    showVelocityVectors: z
      .boolean()
      .describe("Whether to display v, vx, and vy vectors on the projectile."),
  }),
});

const renderVectorCrossTool = tool({
  description:
    "Render an interactive 3D vector cross product A x B in R^3 with parallelogram area and right-hand rule sweep arc. Use for cross products, perpendicular/orthogonal vectors, torque, area spanned by vectors, or right-hand rule.",
  inputSchema: z.object({
    ...SharedSceneFields,
    vectorA: BoundedToolVec3Schema.describe("First vector A in [-5, 5]^3."),
    vectorB: BoundedToolVec3Schema.describe("Second vector B in [-5, 5]^3."),
    showParallelogram: z
      .boolean()
      .describe("Whether to shade the spanned parallelogram |A x B|."),
    showRightHandArc: z
      .boolean()
      .describe("Whether to show the right-hand sweep angle arc theta."),
  }),
});

const renderSurfaceGraphTool = tool({
  description:
    "Render a 3D multivariable scalar field z = f(x, z) with elevation colormap, wireframe topology, and analytical gradient vector nabla f. Use for surfaces, saddle points, paraboloids, Gaussian bells, wave interference, or gradients.",
  inputSchema: z.object({
    ...SharedSceneFields,
    presetEquation: SurfaceEquationSchema.describe(
      "Scalar surface equation: 'saddle', 'paraboloid', 'wave_interference', or 'gaussian_bell'."
    ),
    amplitude: z
      .number()
      .finite()
      .min(0.2)
      .max(5)
      .describe("Surface amplitude A (0.2 to 5)."),
    frequency: z
      .number()
      .finite()
      .min(0.2)
      .max(4)
      .describe("Spatial frequency / steepness omega (0.2 to 4)."),
    domain: z
      .number()
      .finite()
      .min(2)
      .max(10)
      .describe("Half-width L of the square domain [-L, L] (2 to 10)."),
    showWireframe: z.boolean().describe("Whether to overlay the 72x72 wireframe."),
    showGradientVector: z
      .boolean()
      .describe("Whether to show the steepest-ascent gradient vector nabla f."),
  }),
});

const SCENE_TOOLS = {
  render_projectile: renderProjectileTool,
  render_vector_cross: renderVectorCrossTool,
  render_surface_graph: renderSurfaceGraphTool,
};

type SceneToolName = keyof typeof SCENE_TOOLS;

const SYSTEM_INSTRUCTIONS = `You are Verlet's deterministic 3D STEM scene compiler.
Given a user's physics or mathematics prompt, you MUST call exactly one of the three scene rendering tools (render_projectile, render_vector_cross, or render_surface_graph) matching the concept.

Rules:
1. Choose physically accurate parameters within tool bounds:
   - Gravity presets: Earth = 9.81, Moon = 1.62, Mars = 3.71, Jupiter = 24.79 m/s^2.
   - Use realistic initial speeds (e.g. basketball throw ~12-18 m/s, cannon ~30-60 m/s).
   - For perpendicular vectors in R^3, choose non-zero vectors whose dot product is 0 (e.g. [2.5, 0, 0] and [0, 0, 2.5], or [2, 1, 0] and [-1, 2, 0]).
   - For Gaussian peak with gradient, use presetEquation: "gaussian_bell", high frequency (1.6-2.8), amplitude (1.8-3.2), showGradientVector: true.
2. Write 3 or 4 crisp, educational steps with concise titles, clear 1-2 sentence captions, and short equation/metric highlights.
3. Frame cameras cleanly in the center canvas so badges and geometry never clip behind the left StepScrubber (~300px) or right BreakItPanel (~280px) HUD panels:
   - Projectile (trajectory x is normalized to [0, 10] in world space):
     Default & overview camera: position [5.0, 4.2, 15.4], target [5.0, 1.5, 0.0].
     Step cameras: launch [4.8, 3.8, 14.8] -> [4.8, 1.4, 0.0]; apex [5.0, 4.2, 7.2] -> [5.0, 2.2, 0.0]; descent [7.8, 2.6, 8.8] -> [7.6, 0.9, 0.0].
   - Vector cross:
     Default & Step 1 camera: position [8.6, 7.0, 9.6], target [1.0, 2.7, 1.0] (or higher y if |A x B| is large).
   - Surface graph:
     Default & overview camera: position [8.6, 6.8, 9.4], target [0.0, 0.2, 0.0].`;

export class SceneGenerationError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 500, code = "GENERATION_FAILED") {
    super(message);
    this.name = "SceneGenerationError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function resolveGoogleApiKey(): string | null {
  const raw =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ??
    process.env.GOOGLE_VERTEX_API_KEY ??
    "";
  const trimmed = raw.trim().replace(/^["']|["']$/g, "");
  return trimmed.length > 0 ? trimmed : null;
}

function getLanguageModel(modelId: VerletModelId, apiKey: string) {
  const generativeKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY
    ?.trim()
    .replace(/^["']|["']$/g, "");

  if (generativeKey) {
    if (process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() === apiKey) {
      return google(modelId);
    }
    const customGoogle = createGoogleGenerativeAI({ apiKey });
    return customGoogle(modelId);
  }

  const vertex = createVertex({ apiKey });
  return vertex(modelId);
}

function toVec3(arr: number[]): Vec3 {
  return [arr[0] ?? 0, arr[1] ?? 0, arr[2] ?? 0];
}

function toCameraPose(pose: { position: number[]; target: number[] }) {
  return {
    position: toVec3(pose.position),
    target: toVec3(pose.target),
  };
}

function mapToolCallToSceneCandidate(
  toolName: string,
  input: unknown
): unknown {
  if (typeof input !== "object" || input === null) {
    return input;
  }
  const args = input as Record<string, unknown>;
  const rawCamera = args.camera as
    | { position: number[]; target: number[] }
    | undefined;
  const rawSteps = Array.isArray(args.steps)
    ? (args.steps as Array<{
        title: string;
        caption: string;
        highlight?: string;
        camera?: { position: number[]; target: number[] };
      }>)
    : [];

  const base = {
    title: args.title,
    summary: args.summary,
    camera: rawCamera ? toCameraPose(rawCamera) : undefined,
    steps: rawSteps.map((step) => ({
      title: step.title,
      caption: step.caption,
      ...(step.highlight ? { highlight: step.highlight } : {}),
      ...(step.camera ? { camera: toCameraPose(step.camera) } : {}),
    })),
  };

  switch (toolName as SceneToolName) {
    case "render_projectile":
      return {
        ...base,
        simulation: {
          engine: "projectile",
          initialSpeed: args.initialSpeed,
          launchAngleDeg: args.launchAngleDeg,
          gravity: args.gravity,
          initialHeight: args.initialHeight,
          showVelocityVectors: args.showVelocityVectors,
        },
      };
    case "render_vector_cross":
      return {
        ...base,
        simulation: {
          engine: "vector_cross",
          vectorA: Array.isArray(args.vectorA)
            ? toVec3(args.vectorA as number[])
            : args.vectorA,
          vectorB: Array.isArray(args.vectorB)
            ? toVec3(args.vectorB as number[])
            : args.vectorB,
          showParallelogram: args.showParallelogram,
          showRightHandArc: args.showRightHandArc,
        },
      };
    case "render_surface_graph":
      return {
        ...base,
        simulation: {
          engine: "surface_graph",
          presetEquation: args.presetEquation,
          amplitude: args.amplitude,
          frequency: args.frequency,
          domain: args.domain,
          showWireframe: args.showWireframe,
          showGradientVector: args.showGradientVector,
        },
      };
    default:
      return null;
  }
}

function isRateLimitError(error: unknown): boolean {
  if (APICallError.isInstance(error)) {
    if (error.statusCode === 429) return true;
  }
  const msg = error instanceof Error ? error.message : String(error);
  return /\b429\b|rate.?limit|quota|RESOURCE_EXHAUSTED/i.test(msg);
}

function isRetryableProviderError(error: unknown): boolean {
  if (APICallError.isInstance(error)) {
    if (
      error.statusCode === 429 ||
      (error.statusCode !== undefined && error.statusCode >= 500) ||
      error.isRetryable
    ) {
      return true;
    }
  }
  const msg = error instanceof Error ? error.message : String(error);
  return /\b(429|500|502|503|504)\b|rate.?limit|quota|RESOURCE_EXHAUSTED|overloaded|unavailable|timeout|fetch failed|ECONNRESET/i.test(
    msg
  );
}

async function runSingleAttempt(params: {
  modelId: VerletModelId;
  apiKey: string;
  userPrompt: string;
  maxRetries: number;
}): Promise<
  | { ok: true; scene: SceneDSL; toolCalled: string }
  | { ok: false; issueSummary: string }
> {
  const { modelId, apiKey, userPrompt, maxRetries } = params;

  try {
    const result = await generateText({
      model: getLanguageModel(modelId, apiKey),
      instructions: SYSTEM_INSTRUCTIONS,
      prompt: userPrompt,
      tools: SCENE_TOOLS,
      toolChoice: "required",
      maxRetries,
      temperature: 0.2,
      providerOptions: {
        google: {
          thinkingConfig: {
            thinkingLevel: "low",
          },
        },
      },
    });

    const firstCall = result.toolCalls[0];
    if (!firstCall) {
      return {
        ok: false,
        issueSummary:
          "Model omitted a tool call. You MUST invoke exactly one of: render_projectile, render_vector_cross, render_surface_graph.",
      };
    }

    const candidate = mapToolCallToSceneCandidate(
      firstCall.toolName,
      firstCall.input
    );
    const parsed = SceneDSLSchema.safeParse(candidate);
    if (!parsed.success) {
      return {
        ok: false,
        issueSummary: JSON.stringify(parsed.error.issues, null, 2),
      };
    }

    return {
      ok: true,
      scene: parsed.data,
      toolCalled: firstCall.toolName,
    };
  } catch (error) {
    if (
      InvalidToolInputError.isInstance(error) ||
      NoSuchToolError.isInstance(error) ||
      ToolChoiceViolationError.isInstance(error)
    ) {
      return {
        ok: false,
        issueSummary: `${error.name}: ${error.message}`,
      };
    }
    throw error;
  }
}

async function generateWithRepairLoop(params: {
  modelId: VerletModelId;
  apiKey: string;
  prompt: string;
  maxRetries: number;
}): Promise<{
  scene: SceneDSL;
  toolCalled: string;
  attempts: number;
  repaired: boolean;
}> {
  const firstAttempt = await runSingleAttempt({
    modelId: params.modelId,
    apiKey: params.apiKey,
    userPrompt: params.prompt,
    maxRetries: params.maxRetries,
  });

  if (firstAttempt.ok) {
    return {
      scene: firstAttempt.scene,
      toolCalled: firstAttempt.toolCalled,
      attempts: 1,
      repaired: false,
    };
  }

  // 1-retry schema repair call with exact serialized ZodError issues
  const repairPrompt = [
    `Original user prompt: ${params.prompt}`,
    "",
    "Your previous tool call failed strict SceneDSLSchema validation with these exact errors:",
    firstAttempt.issueSummary,
    "",
    "Please call one of the tools (render_projectile, render_vector_cross, or render_surface_graph) again with all parameters repaired to satisfy every schema constraint.",
  ].join("\n");

  const secondAttempt = await runSingleAttempt({
    modelId: params.modelId,
    apiKey: params.apiKey,
    userPrompt: repairPrompt,
    maxRetries: params.maxRetries,
  });

  if (secondAttempt.ok) {
    return {
      scene: secondAttempt.scene,
      toolCalled: secondAttempt.toolCalled,
      attempts: 2,
      repaired: true,
    };
  }

  throw new SceneGenerationError(
    `Scene validation failed after repair retry: ${secondAttempt.issueSummary}`,
    500,
    "SCHEMA_VALIDATION_FAILED"
  );
}

export async function generateSceneFromPrompt(options: {
  prompt: string;
  model?: VerletModelId;
}): Promise<ExplainResponse> {
  const apiKey = resolveGoogleApiKey();
  if (!apiKey) {
    throw new SceneGenerationError(
      "Missing GOOGLE_GENERATIVE_AI_API_KEY.",
      500,
      "MISSING_API_KEY"
    );
  }

  const primaryModel: VerletModelId = options.model ?? DEFAULT_MODEL;
  const canFallback = primaryModel !== FALLBACK_MODEL;
  const startedAt = Date.now();

  try {
    const result = await generateWithRepairLoop({
      modelId: primaryModel,
      apiKey,
      prompt: options.prompt,
      maxRetries: canFallback ? 0 : 1,
    });

    return {
      scene: result.scene,
      meta: {
        mode: "live",
        model: primaryModel,
        toolCalled: result.toolCalled,
        latencyMs: Math.max(1, Date.now() - startedAt),
        attempts: result.attempts,
        repaired: result.repaired,
        fallbackUsed: false,
        schemaValid: true,
      },
    };
  } catch (primaryError) {
    if (canFallback && isRetryableProviderError(primaryError)) {
      try {
        const fallbackResult = await generateWithRepairLoop({
          modelId: FALLBACK_MODEL,
          apiKey,
          prompt: options.prompt,
          maxRetries: 1,
        });

        return {
          scene: fallbackResult.scene,
          meta: {
            mode: "live",
            model: FALLBACK_MODEL,
            toolCalled: fallbackResult.toolCalled,
            latencyMs: Math.max(1, Date.now() - startedAt),
            attempts: fallbackResult.attempts,
            repaired: fallbackResult.repaired,
            fallbackUsed: true,
            schemaValid: true,
          },
        };
      } catch (fallbackError) {
        if (isRateLimitError(fallbackError)) {
          throw new SceneGenerationError(
            "AI provider rate limit exceeded on both primary and fallback models.",
            429,
            "RATE_LIMITED"
          );
        }
        if (fallbackError instanceof SceneGenerationError) {
          throw fallbackError;
        }
        throw new SceneGenerationError(
          fallbackError instanceof Error
            ? fallbackError.message
            : "Fallback model generation failed.",
          500,
          "GENERATION_FAILED"
        );
      }
    }

    if (isRateLimitError(primaryError)) {
      throw new SceneGenerationError(
        "AI provider rate limit exceeded. Please retry shortly.",
        429,
        "RATE_LIMITED"
      );
    }
    if (primaryError instanceof SceneGenerationError) {
      throw primaryError;
    }
    throw new SceneGenerationError(
      primaryError instanceof Error
        ? primaryError.message
        : "Scene generation failed.",
      500,
      "GENERATION_FAILED"
    );
  }
}

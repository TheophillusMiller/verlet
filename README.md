# Verlet

**A Zod-validated Scene DSL and deterministic React Three Fiber runtime for AI-driven 3D physics and math.**

<!-- TODO: Drop GitHub drag-and-drop demo video URL here -->
> **Live Demo:** [https://verlet-swart.vercel.app](https://verlet-swart.vercel.app)

https://github.com/user-attachments/assets/2eef448f-f887-4307-b499-0254180421a8

Verlet compiles natural-language physics and multivariable calculus prompts into a strict, discriminated-union `SceneDSL` via Vercel AI SDK typed tool-calling, repairs any schema mismatch with a single targeted Zod feedback retry, and renders exact mathematical simulations in React Three Fiber with GSAP camera choreography.

---

## Architecture

```mermaid
flowchart LR
    P["Natural Language Prompt"] --> T["Vercel AI SDK Typed Tools\n(render_projectile | render_vector_cross | render_surface_graph)"]
    T --> Z{"Zod SceneDSLSchema\nValidation"}
    Z -- "Pass" --> R["Deterministic R3F Runtime\n(<VerletScene />)"]
    Z -- "Fail (1-Retry Repair)" --> T
    R --> E1["ProjectileEngine"]
    R --> E2["VectorCrossEngine"]
    R --> E3["SurfaceGraphEngine"]
```

- **Pure Three.js 3D Sprite Annotations ([`r3f-canvas-badge`](https://www.npmjs.com/package/r3f-canvas-badge))**: All in-scene physics and math labels (`APEX`, `RANGE`, vector coordinates, `AREA`, `θ`, `∇f`, and `+X`/`+Y`/`+Z` axes) are rendered as zero-DOM, HiDPI `THREE.CanvasTexture` sprites via `r3f-canvas-badge` (`<CanvasBadge />`), avoiding CSS/DOM overlay jitter during GSAP camera sweeps and React 19 unmount edge cases.
- **Zod Repair & Rate-Limit Failover ([`ai-zod-repair`](https://www.npmjs.com/package/ai-zod-repair))**: Compact Zod validation feedback (`formatZodErrorForLLM`) and HTTP `429` / `RESOURCE_EXHAUSTED` provider failover detection (`isRateLimitError`) are powered by `ai-zod-repair`, keeping Verlet's multi-tool dispatch (`render_projectile`, `render_vector_cross`, `render_surface_graph`) concise and resilient.

---

## 15-Line Reusable Primitive Quickstart

Drop `VerletScene` and `SceneDSLSchema` into any Next.js / React Three Fiber application without coupling to the Studio HUD:

```tsx
import { VerletScene, SceneDSLSchema, presets } from "@/lib/verlet-core";

export function PhysicsEmbed({ rawJson }: { rawJson?: unknown }) {
  const parsed = rawJson ? SceneDSLSchema.safeParse(rawJson) : null;
  const scene = parsed?.success ? parsed.data : presets.SCENE_PRESETS[0].scene;

  return (
    <div className="h-[540px] w-full overflow-hidden rounded-lg border border-zinc-800">
      <VerletScene scene={scene} activeStepIndex={0} />
    </div>
  );
}
```

---

## Benchmark Results

Measured across Verlet's 15-prompt physics and multivariable calculus evaluation suite (`lib/eval/benchmark-suite.ts`, 5 projectile + 5 3D vector cross product + 5 scalar surface graph prompts) via `POST /api/eval` (`sampleSize: 15`):

| Metric | `gemini-3.5-flash-lite` (Primary Default) | `gemini-3.8-flash` (Automatic Fallback Run) | Notes |
| --- | --- | --- | --- |
| **Schema Pass Rate** | **100%** (15/15) | **100%** (15/15) | Strict `SceneDSLSchema` conformance |
| **1st-Try Pass Rate** | **100%** (15/15) | **0%** (15 fallback) | Passed on initial tool call without repair or fallback |
| **Engine Routing Accuracy** | **100%** (15/15) | **100%** (15/15) | Correct engine selected across all 15 prompts |
| **p50 Latency** | **3,546 ms** | **2,708 ms** | Median end-to-end generation + validation latency |
| **p95 Latency** | **7,833 ms** | **7,022 ms** | 95th percentile end-to-end latency |

- **Why `gemini-3.5-flash-lite` is the default**: It delivers 100% first-try schema validity and 100% engine routing accuracy directly on free-tier quota without triggering fallback hops, giving visitors clean `LIVE AI` telemetry on first load.
- **How automatic fallback protects availability**: When `gemini-3.8-flash` hit its 20 RPD free-tier quota (`HTTP 429 RESOURCE_EXHAUSTED`), Verlet's provider failover (`lib/ai/generate-scene.ts`) transparently routed all 15/15 requests to `gemini-3.5-flash-lite` with zero user-facing errors.

Full per-case baseline data is bundled in [`lib/eval/baseline-results.json`](lib/eval/baseline-results.json) and viewable directly inside the Studio's **DSL Inspector -> Eval Harness** drawer.

---

## Adding a New Simulation Engine

1. **Extend the Zod DSL (`lib/dsl/schema.ts` & `lib/ai/generate-scene.ts`)**: Define a new `*SimulationSchema` with a unique `engine: z.literal("<engine_id>")`, add it to `SimulationSchema = z.discriminatedUnion("engine", [...])`, and register a corresponding `tool(...)` in `SCENE_TOOLS`.
2. **Build & Mount the R3F Engine (`components/canvas/engines/` & `lib/verlet-core/VerletScene.tsx`)**: Create `<YourEngine simulation={...} />` using pure math helpers from `lib/math/`, render it inside `VerletScene.tsx` when `scene.simulation.engine === "<engine_id>"`, and re-export it from `lib/verlet-core/index.ts`.

---

## Local Development

```bash
npm install
cp .env.example .env.local
# Add GOOGLE_GENERATIVE_AI_API_KEY in .env.local (optional: offline preset router works without a key)
npm run dev
```

Verify types, lint, and production build:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## License

[MIT](LICENSE)

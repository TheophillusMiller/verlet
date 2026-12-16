import type { SceneDSL } from "@/lib/dsl/schema";

export const SUPPORTED_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
] as const;

export type VerletModelId = (typeof SUPPORTED_MODELS)[number];

export const DEFAULT_MODEL: VerletModelId = "gemini-3.5-flash-lite";
export const FALLBACK_MODEL: VerletModelId = "gemini-3.5-flash-lite";

export const MODEL_OPTIONS: ReadonlyArray<{
  id: VerletModelId;
  label: string;
}> = [
  { id: "gemini-3.5-flash-lite", label: "3.5 Flash-Lite" },
  { id: "gemini-3.8-flash", label: "3.8 Flash" },
  { id: "gemini-4-hydrogen", label: "4 Hydrogen" },
];

export interface ExplainTelemetryMeta {
  mode: "live" | "offline-fallback";
  model: string;
  toolCalled: string;
  latencyMs: number;
  attempts: number;
  repaired: boolean;
  fallbackUsed: boolean;
  schemaValid: true;
  note?: string;
}

export interface ExplainResponse {
  scene: SceneDSL;
  meta: ExplainTelemetryMeta;
}

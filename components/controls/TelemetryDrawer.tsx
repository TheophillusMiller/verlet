"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Loader2,
  Play,
  X,
  XCircle,
} from "lucide-react";
import {
  DEFAULT_MODEL,
  MODEL_OPTIONS,
  type ExplainTelemetryMeta,
  type VerletModelId,
} from "@/lib/ai/types";
import type { SceneDSL } from "@/lib/dsl/schema";
import baselineResultsJson from "@/lib/eval/baseline-results.json";
import type { EvalCaseResult, EvalRunReport } from "@/lib/eval/benchmark-suite";

interface TelemetryDrawerProps {
  isOpen: boolean;
  scene: SceneDSL;
  isValid: boolean;
  validationErrors: string[];
  telemetry: ExplainTelemetryMeta | null;
  onClose: () => void;
}

const BUNDLED_BASELINE = baselineResultsJson as EvalRunReport;

function formatEngineBadge(engine: string | null): string {
  switch (engine) {
    case "projectile":
      return "projectile";
    case "vector_cross":
      return "vector_cross";
    case "surface_graph":
      return "surface_graph";
    default:
      return "none";
  }
}

function getStatusBadge(row: EvalCaseResult): {
  label: string;
  className: string;
} {
  if (!row.schemaValid) {
    return {
      label: row.error ? "Error" : "Invalid",
      className: "border-red-500/40 bg-red-500/15 text-red-300",
    };
  }
  if (row.fallbackUsed) {
    return {
      label: "Fallback",
      className: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    };
  }
  if (row.repaired) {
    return {
      label: "Repaired",
      className: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    };
  }
  return {
    label: "Clean",
    className: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  };
}

export function TelemetryDrawer({
  isOpen,
  scene,
  isValid,
  validationErrors,
  telemetry,
  onClose,
}: TelemetryDrawerProps) {
  const [activeTab, setActiveTab] = useState<"eval" | "json">("eval");
  const [copied, setCopied] = useState(false);

  // Eval Benchmark Panel state
  const [evalModel, setEvalModel] = useState<VerletModelId>(DEFAULT_MODEL);
  const [liveReport, setLiveReport] = useState<EvalRunReport | null>(null);
  const [viewMode, setViewMode] = useState<"baseline" | "live">("baseline");
  const [isRunningEval, setIsRunningEval] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [evalError, setEvalError] = useState<string | null>(null);

  useEffect(() => {
    if (!isRunningEval) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunningEval]);

  if (!isOpen) return null;

  const formattedJson = JSON.stringify(scene, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const handleRunLiveEval = async () => {
    if (isRunningEval) return;
    setIsRunningEval(true);
    setElapsedSeconds(0);
    setEvalError(null);

    try {
      const response = await fetch("/api/eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: evalModel,
          sampleSize: 6,
        }),
      });

      const payload = (await response.json()) as Partial<EvalRunReport> & {
        error?: string;
      };

      if (!response.ok || !payload.summary || !Array.isArray(payload.results)) {
        setEvalError(
          payload.error ?? `Live eval failed (HTTP ${response.status}).`
        );
        return;
      }

      setLiveReport(payload as EvalRunReport);
      setViewMode("live");
    } catch (error) {
      setEvalError(
        error instanceof Error
          ? error.message
          : "Network error calling /api/eval."
      );
    } finally {
      setIsRunningEval(false);
    }
  };

  const handleToggleBaseline = () => {
    if (viewMode === "live") {
      setViewMode("baseline");
    } else if (liveReport) {
      setViewMode("live");
    } else {
      setViewMode("baseline");
    }
  };

  const activeReport: EvalRunReport =
    viewMode === "live" && liveReport ? liveReport : BUNDLED_BASELINE;

  const validationStatusText = telemetry
    ? telemetry.repaired
      ? `${telemetry.attempts}nd try • REPAIRED`
      : `${telemetry.attempts}st try • Clean`
    : "Preset • Static";

  return (
    <div className="pointer-events-auto fixed inset-y-0 right-0 z-40 flex w-full max-w-[480px] flex-col border-l border-[#27272A] bg-[#09090B]/95 shadow-2xl backdrop-blur-xl">
      <div className="flex items-center justify-between border-b border-[#27272A] px-4 py-3">
        <div>
          <div className="font-mono text-xs font-semibold tracking-wider text-zinc-100">
            DSL TELEMETRY INSPECTOR
          </div>
          <div className="font-mono text-[10px] text-zinc-500">
            SceneDSLSchema // Benchmark &amp; Runtime Telemetry
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close DSL Inspector"
          className="rounded border border-[#27272A] bg-zinc-900 p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Schema validation & Live telemetry */}
      <div className="space-y-2.5 border-b border-[#27272A] px-4 py-3">
        <div
          className={`flex items-center justify-between rounded border px-3 py-2 font-mono text-xs ${
            isValid
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/40 bg-red-500/10 text-red-300"
          }`}
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            {isValid ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            {isValid ? "ZOD SCHEMA: VALID" : "ZOD SCHEMA: INVALID"}
          </span>
          <span className="text-[10px] opacity-80">
            {scene.simulation.engine}
          </span>
        </div>

        {!isValid && validationErrors.length > 0 ? (
          <div className="rounded border border-red-500/30 bg-red-950/30 p-2 font-mono text-[10px] text-red-300">
            {validationErrors.map((err, i) => (
              <div key={i}>{err}</div>
            ))}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded border border-[#27272A] bg-zinc-900/60 px-3 py-2">
            <div className="font-mono text-[9px] tracking-wider text-zinc-500">
              LLM LATENCY
            </div>
            <div className="tabular-readout mt-0.5 font-mono text-xs font-semibold text-sky-300">
              {telemetry ? `${telemetry.latencyMs} ms` : "—"}
            </div>
          </div>

          <div className="rounded border border-[#27272A] bg-zinc-900/60 px-3 py-2">
            <div className="font-mono text-[9px] tracking-wider text-zinc-500">
              ACTIVE MODEL
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-zinc-200">
              <span className="truncate">
                {telemetry ? telemetry.model : "static-preset"}
              </span>
              {telemetry?.fallbackUsed ? (
                <span className="shrink-0 rounded bg-sky-500/20 px-1 py-0.5 text-[8px] text-sky-300">
                  FALLBACK
                </span>
              ) : null}
            </div>
          </div>

          <div className="rounded border border-[#27272A] bg-zinc-900/60 px-3 py-2">
            <div className="font-mono text-[9px] tracking-wider text-zinc-500">
              TOOL CALLED
            </div>
            <div className="mt-0.5 truncate font-mono text-xs font-semibold text-amber-300">
              {telemetry ? telemetry.toolCalled : "preset_static"}
            </div>
          </div>

          <div className="rounded border border-[#27272A] bg-zinc-900/60 px-3 py-2">
            <div className="font-mono text-[9px] tracking-wider text-zinc-500">
              VALIDATION / REPAIR
            </div>
            <div
              className={`mt-0.5 font-mono text-xs font-semibold ${
                telemetry?.repaired ? "text-amber-300" : "text-emerald-300"
              }`}
            >
              {validationStatusText}
            </div>
          </div>
        </div>
      </div>

      {/* Segmented Tab Switcher */}
      <div className="flex items-center justify-between border-b border-[#27272A] px-4 py-2">
        <div
          role="tablist"
          aria-label="Inspector views"
          className="flex items-center gap-1 rounded border border-[#27272A] bg-zinc-900/80 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "eval"}
            onClick={() => setActiveTab("eval")}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[10px] transition-colors ${
              activeTab === "eval"
                ? "bg-sky-500/20 text-sky-300"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Activity className="h-3 w-3" />
            Eval Harness
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "json"}
            onClick={() => setActiveTab("json")}
            className={`rounded px-2.5 py-1 font-mono text-[10px] transition-colors ${
              activeTab === "json"
                ? "bg-sky-500/20 text-sky-300"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Scene DSL JSON
          </button>
        </div>

        {activeTab === "eval" ? (
          <span
            className={`rounded border px-2 py-0.5 font-mono text-[9px] tracking-wider ${
              activeReport.source === "live"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-sky-500/40 bg-sky-500/15 text-sky-300"
            }`}
          >
            {activeReport.source === "live"
              ? `LIVE (${activeReport.summary.totalCases})`
              : `BASELINE (${activeReport.summary.totalCases})`}
          </span>
        ) : (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded border border-[#27272A] bg-zinc-900 px-2 py-1 font-mono text-[10px] text-zinc-300 hover:border-zinc-600 hover:text-zinc-100"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" /> Copy JSON
              </>
            )}
          </button>
        )}
      </div>

      {activeTab === "eval" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Eval Controls */}
          <div className="space-y-2 border-b border-[#27272A] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="eval-model-select" className="sr-only">
                Benchmark Model
              </label>
              <select
                id="eval-model-select"
                value={evalModel}
                disabled={isRunningEval}
                onChange={(e) => setEvalModel(e.target.value as VerletModelId)}
                className="rounded border border-[#27272A] bg-zinc-900 px-2 py-1.5 font-mono text-[11px] text-zinc-200 focus:border-sky-500 focus:outline-none disabled:opacity-50"
              >
                {MODEL_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={isRunningEval}
                onClick={handleRunLiveEval}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded border border-sky-500/50 bg-sky-500/15 px-2.5 py-1.5 font-mono text-[11px] font-medium text-sky-300 transition-colors hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isRunningEval ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Running 6 Cases ({elapsedSeconds}s)...
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Run Live Eval (6 Cases)
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleToggleBaseline}
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] transition-colors ${
                  viewMode === "baseline"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-[#27272A] bg-zinc-900 text-zinc-300 hover:border-zinc-600"
                }`}
              >
                <Database className="h-3 w-3" />
                {viewMode === "live"
                  ? "Load Full 15-Case Baseline"
                  : liveReport
                    ? `Viewing 15-Case Baseline (Switch to Live ${liveReport.summary.totalCases})`
                    : "Load Full 15-Case Baseline"}
              </button>

              <span className="truncate font-mono text-[9px] text-zinc-500">
                {activeReport.model}
              </span>
            </div>

            {evalError ? (
              <div className="rounded border border-red-500/30 bg-red-950/30 px-2.5 py-1.5 font-mono text-[10px] text-red-300">
                {evalError}
              </div>
            ) : null}

            {/* Metric Summary Grid */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="rounded border border-[#27272A] bg-zinc-900/60 px-3 py-2">
                <div className="font-mono text-[9px] tracking-wider text-zinc-500">
                  SCHEMA PASS RATE
                </div>
                <div className="tabular-readout mt-0.5 font-mono text-sm font-semibold text-emerald-300">
                  {activeReport.summary.schemaPassRate}%
                </div>
                <div className="font-mono text-[9px] text-zinc-500">
                  {activeReport.summary.schemaPassCount}/
                  {activeReport.summary.totalCases} valid
                </div>
              </div>

              <div className="rounded border border-[#27272A] bg-zinc-900/60 px-3 py-2">
                <div className="font-mono text-[9px] tracking-wider text-zinc-500">
                  1ST-TRY PASS RATE
                </div>
                <div className="tabular-readout mt-0.5 font-mono text-sm font-semibold text-sky-300">
                  {activeReport.summary.firstTryPassRate}%
                </div>
                <div className="font-mono text-[9px] text-zinc-500">
                  {activeReport.summary.repairedCount} repaired
                </div>
              </div>

              <div className="rounded border border-[#27272A] bg-zinc-900/60 px-3 py-2">
                <div className="font-mono text-[9px] tracking-wider text-zinc-500">
                  ENGINE ACCURACY
                </div>
                <div className="tabular-readout mt-0.5 font-mono text-sm font-semibold text-amber-300">
                  {activeReport.summary.engineRoutingAccuracy}%
                </div>
                <div className="font-mono text-[9px] text-zinc-500">
                  {activeReport.summary.engineMatchCount}/
                  {activeReport.summary.totalCases} matched
                </div>
              </div>

              <div className="rounded border border-[#27272A] bg-zinc-900/60 px-3 py-2">
                <div className="font-mono text-[9px] tracking-wider text-zinc-500">
                  P50 / P95 LATENCY
                </div>
                <div className="tabular-readout mt-0.5 font-mono text-sm font-semibold text-zinc-200">
                  {activeReport.summary.p50LatencyMs} /{" "}
                  {activeReport.summary.p95LatencyMs} ms
                </div>
                <div className="font-mono text-[9px] text-zinc-500">
                  avg {activeReport.summary.avgLatencyMs} ms
                </div>
              </div>
            </div>
          </div>

          {/* Per-prompt Results Table */}
          <div className="verlet-scroll flex-1 overflow-auto px-4 py-2.5">
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-wider text-zinc-400">
              <span>PER-PROMPT RESULTS</span>
              <span>{activeReport.results.length} CASES</span>
            </div>

            {activeReport.results.length === 0 ? (
              <div className="rounded border border-[#27272A] bg-zinc-900/40 p-3 font-mono text-[11px] text-zinc-400">
                No benchmark cases recorded yet. Click Run Live Eval to benchmark.
              </div>
            ) : (
              <div className="space-y-1.5">
                {activeReport.results.map((row) => {
                  const status = getStatusBadge(row);
                  const passed = row.schemaValid && row.engineMatched;
                  return (
                    <div
                      key={row.id}
                      className="rounded border border-[#27272A] bg-zinc-900/50 px-2.5 py-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[8px] font-semibold tracking-wider ${
                                passed
                                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                  : "border-red-500/40 bg-red-500/15 text-red-300"
                              }`}
                            >
                              {passed ? "PASS" : "FAIL"}
                            </span>
                            <span className="truncate font-mono text-[10px] text-zinc-200" title={row.prompt}>
                              {row.prompt}
                            </span>
                          </div>
                        </div>
                        <span className="tabular-readout shrink-0 font-mono text-[10px] text-zinc-400">
                          {row.latencyMs} ms
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 font-mono text-[9px]">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded border border-[#27272A] bg-zinc-950 px-1.5 py-0.5 text-zinc-300">
                            {formatEngineBadge(row.actualEngine)}
                          </span>
                          {!row.engineMatched ? (
                            <span className="text-red-400">
                              exp: {row.expectedEngine}
                            </span>
                          ) : null}
                        </div>

                        <span
                          className={`rounded border px-1.5 py-0.5 ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </div>

                      {row.error ? (
                        <div className="mt-1 truncate font-mono text-[9px] text-red-400" title={row.error}>
                          {row.error}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <pre className="verlet-scroll flex-1 overflow-auto p-4 font-mono text-[11px] leading-relaxed text-zinc-300">
          {formattedJson}
        </pre>
      )}
    </div>
  );
}

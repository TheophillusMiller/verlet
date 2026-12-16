"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, Loader2, Sparkles, Terminal } from "lucide-react";
import {
  MODEL_OPTIONS,
  type ExplainTelemetryMeta,
  type VerletModelId,
} from "@/lib/ai/types";

interface PromptBarProps {
  selectedModel: VerletModelId;
  onChangeModel: (model: VerletModelId) => void;
  onSubmitPrompt: (query: string) => void | Promise<void>;
  isLoading: boolean;
  telemetry: ExplainTelemetryMeta | null;
  errorMessage: string | null;
}

const EXAMPLE_CHIPS = [
  "Launch a basketball at 60° on Mars",
  "Show two perpendicular vectors and their cross product",
  "Visualize a steep Gaussian peak with gradient",
];

export function PromptBar({
  selectedModel,
  onChangeModel,
  onSubmitPrompt,
  isLoading,
  telemetry,
  errorMessage,
}: PromptBarProps) {
  const [input, setInput] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    void onSubmitPrompt(trimmed);
    setInput("");
  };

  const handleChipClick = (chip: string) => {
    if (isLoading) return;
    setInput(chip);
    void onSubmitPrompt(chip);
  };

  return (
    <div className="pointer-events-auto mx-auto w-full max-w-3xl rounded-md border border-[#27272A] bg-zinc-950/92 px-3 py-2.5 shadow-2xl backdrop-blur-md">
      {/* Top row: Natural-language example chips + compact model selector pill */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {EXAMPLE_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={isLoading}
              onClick={() => handleChipClick(chip)}
              className="rounded border border-[#27272A] bg-zinc-900/75 px-2 py-0.5 font-mono text-[10px] text-zinc-400 transition-colors hover:border-sky-500/50 hover:text-sky-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>

        <div
          role="group"
          aria-label="Select Gemini model"
          className="flex items-center rounded border border-[#27272A] bg-zinc-900/90 p-0.5"
        >
          {MODEL_OPTIONS.map((opt) => {
            const active = opt.id === selectedModel;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={isLoading}
                onClick={() => onChangeModel(opt.id)}
                className={`rounded px-2 py-0.5 font-mono text-[10px] transition-colors disabled:cursor-not-allowed ${
                  active
                    ? "bg-sky-500/20 font-semibold text-sky-300"
                    : "text-zinc-500 hover:text-zinc-200"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prompt input form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded border border-[#27272A] bg-zinc-900/80 px-2.5 py-1.5 focus-within:border-sky-500/60">
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-sky-400" />
          ) : (
            <Terminal className="h-3.5 w-3.5 shrink-0 text-sky-400" />
          )}
          <input
            type="text"
            value={input}
            disabled={isLoading}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe any physics or 3D math concept (e.g. 'Launch a basketball at 60° on Mars')..."
            className="w-full bg-transparent font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none disabled:opacity-60"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="inline-flex min-w-[96px] items-center justify-center gap-1.5 rounded border border-sky-500/50 bg-sky-500/15 px-3 py-1.5 font-mono text-xs font-medium text-sky-300 transition-colors hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Compiling
            </>
          ) : (
            <>
              Explain
              <ArrowUpRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>

      {/* Loading skeleton bar OR telemetry status pill / error */}
      {isLoading ? (
        <div className="mt-2 flex items-center gap-2.5 rounded border border-sky-500/25 bg-sky-500/5 px-2.5 py-1.5">
          <span className="font-mono text-[10px] text-sky-300">
            STRUCTURED TOOL CALL // {selectedModel}
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-800">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-sky-400/70" />
          </div>
        </div>
      ) : (
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {telemetry ? (
              <>
                <span
                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] ${
                    telemetry.mode === "live"
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                  }`}
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  {telemetry.mode === "live"
                    ? `LIVE AI • ${telemetry.model} • ${telemetry.latencyMs}ms`
                    : `OFFLINE MODE • ${telemetry.latencyMs}ms`}
                </span>

                {telemetry.repaired ? (
                  <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                    REPAIRED (2nd try)
                  </span>
                ) : null}

                {telemetry.fallbackUsed && telemetry.mode === "live" ? (
                  <span className="rounded border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                    FALLBACK
                  </span>
                ) : null}
              </>
            ) : (
              <span className="inline-flex items-center gap-1 rounded border border-[#27272A] bg-zinc-900/70 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                <Sparkles className="h-2.5 w-2.5 text-sky-400" />
                LIVE AI READY • {selectedModel}
              </span>
            )}
          </div>

          {errorMessage ? (
            <span className="font-mono text-[10px] text-red-400">
              {errorMessage}
            </span>
          ) : telemetry?.note ? (
            <span className="font-mono text-[10px] text-zinc-400">
              {telemetry.note}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}

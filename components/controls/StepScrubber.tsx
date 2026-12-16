"use client";

import { useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import type { SceneDSL } from "@/lib/dsl/schema";
import { computeProjectileMetrics } from "@/lib/math/kinematics";
import { computeVectorCrossMetrics } from "@/lib/math/vectors";
import { computeSurfaceMetrics } from "@/lib/math/surfaces";

interface StepScrubberProps {
  scene: SceneDSL;
  activeStepIndex: number;
  onSelectStep: (index: number) => void;
  isPlaying: boolean;
  playbackSpeed: number;
  onTogglePlay: () => void;
  onResetPlayback: () => void;
  onChangeSpeed: (speed: number) => void;
}

const SPEED_OPTIONS = [0.5, 1, 2];

export function StepScrubber({
  scene,
  activeStepIndex,
  onSelectStep,
  isPlaying,
  playbackSpeed,
  onTogglePlay,
  onResetPlayback,
  onChangeSpeed,
}: StepScrubberProps) {
  const { simulation, steps } = scene;

  const telemetry = useMemo(() => {
    if (simulation.engine === "projectile") {
      const m = computeProjectileMetrics(simulation);
      return {
        badge: "KINEMATICS // PROJECTILE",
        items: [
          {
            label: "TIME OF FLIGHT",
            value: `${m.timeOfFlight.toFixed(2)} s`,
            accent: "text-sky-400",
          },
          {
            label: "MAX HEIGHT",
            value: `${m.maxHeight.toFixed(2)} m`,
            accent: "text-amber-400",
          },
          {
            label: "HORIZ. RANGE",
            value: `${m.horizontalRange.toFixed(2)} m`,
            accent: "text-emerald-400",
          },
          {
            label: "IMPACT SPEED",
            value: `${m.impactSpeed.toFixed(2)} m/s`,
            accent: "text-red-400",
          },
        ],
        footnote: null as string | null,
      };
    }

    if (simulation.engine === "vector_cross") {
      const m = computeVectorCrossMetrics(simulation);
      return {
        badge: "LINEAR ALGEBRA // R³ CROSS",
        items: [
          {
            label: "|A| MAGNITUDE",
            value: m.magA.toFixed(3),
            accent: "text-sky-400",
          },
          {
            label: "|B| MAGNITUDE",
            value: m.magB.toFixed(3),
            accent: "text-amber-400",
          },
          {
            label: "ANGLE θ",
            value: `${m.angleDeg.toFixed(1)}°`,
            accent: "text-emerald-400",
          },
          {
            label: "|A × B| AREA",
            value: m.magCross.toFixed(3),
            accent: "text-red-400",
          },
        ],
        footnote: `A × B = (${m.cross.map((v) => v.toFixed(2)).join(", ")})`,
      };
    }

    const m = computeSurfaceMetrics(simulation);
    return {
      badge: "MULTIVARIABLE // R² → R",
      items: [
        {
          label: "SAMPLE f(x₀,z₀)",
          value: m.sampleY.toFixed(2),
          accent: "text-sky-400",
        },
        {
          label: "|∇f| SLOPE",
          value: m.gradMag.toFixed(2),
          accent: "text-red-400",
        },
        {
          label: "MIN ELEVATION",
          value: m.minY.toFixed(2),
          accent: "text-zinc-300",
        },
        {
          label: "MAX ELEVATION",
          value: m.maxY.toFixed(2),
          accent: "text-amber-400",
        },
      ],
      footnote: m.equationLabel,
    };
  }, [simulation]);

  const currentStep = steps[activeStepIndex] ?? steps[0];

  return (
    <aside className="pointer-events-auto flex max-h-full w-[274px] shrink-0 flex-col rounded-md border border-[#27272A] bg-zinc-950/85 shadow-2xl backdrop-blur-md xl:w-[324px]">
      {/* Header & Scene Title */}
      <div className="border-b border-[#27272A] px-3.5 py-3">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-wider text-sky-400">
            {telemetry.badge}
          </span>
          <span className="font-mono text-[10px] text-zinc-500">
            STEP {String(activeStepIndex + 1).padStart(2, "0")}/
            {String(steps.length).padStart(2, "0")}
          </span>
        </div>
        <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
          {scene.title}
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
          {scene.summary}
        </p>
      </div>

      {/* Live Telemetry Readouts */}
      <div className="border-b border-[#27272A] px-3.5 py-2.5">
        <div className="grid grid-cols-2 gap-1.5">
          {telemetry.items.map((item) => (
            <div
              key={item.label}
              className="rounded border border-[#27272A] bg-zinc-900/70 px-2 py-1.5"
            >
              <div className="font-mono text-[9px] tracking-wider text-zinc-500">
                {item.label}
              </div>
              <div
                className={`tabular-readout mt-0.5 font-mono text-xs font-semibold ${item.accent}`}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {telemetry.footnote ? (
          <div className="tabular-readout mt-2 truncate rounded border border-[#27272A] bg-zinc-900/50 px-2 py-1 font-mono text-[10px] text-zinc-300">
            {telemetry.footnote}
          </div>
        ) : null}

        {simulation.engine === "projectile" ? (
          <div className="mt-2 flex items-center justify-between rounded border border-[#27272A] bg-zinc-900/60 px-2 py-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlay}
                className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-800 px-2 py-0.5 font-mono text-[10px] text-zinc-100 hover:border-sky-500/60 hover:text-sky-300"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3 w-3" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" /> Play
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onResetPlayback}
                title="Restart trajectory animation"
                className="inline-flex items-center rounded border border-[#27272A] bg-zinc-900 p-1 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              {SPEED_OPTIONS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onChangeSpeed(spd)}
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    playbackSpeed === spd
                      ? "bg-sky-500/20 text-sky-300"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Guided Step Scrubber */}
      <div className="verlet-scroll flex-1 overflow-y-auto px-3.5 py-2.5">
        <div className="space-y-1.5">
          {steps.map((step, idx) => {
            const active = idx === activeStepIndex;
            return (
              <button
                key={`${step.title}-${idx}`}
                type="button"
                onClick={() => onSelectStep(idx)}
                className={`w-full rounded border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? "border-sky-500/60 bg-sky-500/10"
                    : "border-[#27272A] bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      active ? "text-sky-300" : "text-zinc-500"
                    }`}
                  >
                    {String(idx + 1).padStart(2, "0")} {"//"} {step.title}
                  </span>
                  {step.highlight ? (
                    <span className="shrink-0 rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[9px] text-zinc-300">
                      {step.highlight}
                    </span>
                  ) : null}
                </div>
                {active ? (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-300">
                    {currentStep.caption}
                  </p>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prev / Next Navigation */}
      <div className="flex items-center justify-between border-t border-[#27272A] px-3.5 py-2">
        <button
          type="button"
          onClick={() => onSelectStep(Math.max(0, activeStepIndex - 1))}
          disabled={activeStepIndex === 0}
          className="inline-flex items-center gap-1 rounded border border-[#27272A] bg-zinc-900/80 px-2.5 py-1 font-mono text-[11px] text-zinc-300 transition-colors hover:border-zinc-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>

        <div className="flex items-center gap-1">
          {steps.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Go to step ${idx + 1}`}
              onClick={() => onSelectStep(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeStepIndex
                  ? "w-4 bg-sky-400"
                  : "w-1.5 bg-zinc-700 hover:bg-zinc-500"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onSelectStep(Math.min(steps.length - 1, activeStepIndex + 1))
          }
          disabled={activeStepIndex === steps.length - 1}
          className="inline-flex items-center gap-1 rounded border border-[#27272A] bg-zinc-900/80 px-2.5 py-1 font-mono text-[11px] text-zinc-300 transition-colors hover:border-zinc-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>
  );
}

"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";
import type {
  SimulationConfig,
  SurfaceEquation,
  Vec3,
} from "@/lib/dsl/schema";

interface BreakItPanelProps {
  simulation: SimulationConfig;
  isModified: boolean;
  onUpdateSimulation: (next: SimulationConfig) => void;
  onResetPreset: () => void;
}

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  accentClass?: string;
  onChange: (value: number) => void;
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  unit = "",
  accentClass = "text-sky-300",
  onChange,
}: SliderControlProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] text-zinc-300">{label}</span>
        <span
          className={`tabular-readout font-mono text-[11px] font-semibold ${accentClass}`}
        >
          {value.toFixed(step < 0.1 ? 2 : 1)}
          {unit ? ` ${unit}` : ""}
        </span>
      </div>
      <input
        type="range"
        className="verlet-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

interface ToggleControlProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleControl({ label, checked, onChange }: ToggleControlProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full cursor-pointer items-center justify-between rounded border border-[#27272A] bg-zinc-900/60 px-2.5 py-2 text-left transition-colors hover:border-zinc-700"
    >
      <span className="font-mono text-[11px] text-zinc-300">{label}</span>
      <span
        className={`relative h-4 w-8 shrink-0 rounded-full border transition-colors ${
          checked
            ? "border-sky-400/60 bg-sky-500/30"
            : "border-zinc-700 bg-zinc-800"
        }`}
      >
        <span
          className={`mt-0.5 block h-2.5 w-2.5 rounded-full transition-transform ${
            checked
              ? "translate-x-4 bg-sky-300"
              : "translate-x-0.5 bg-zinc-500"
          }`}
        />
      </span>
    </button>
  );
}

const GRAVITY_PRESETS = [
  { label: "Moon", g: 1.62 },
  { label: "Mars", g: 3.71 },
  { label: "Earth", g: 9.81 },
  { label: "Jupiter", g: 24.79 },
];

const SURFACE_EQUATIONS: Array<{ id: SurfaceEquation; label: string }> = [
  { id: "wave_interference", label: "Wave Interference" },
  { id: "saddle", label: "Hyperbolic Saddle" },
  { id: "paraboloid", label: "Paraboloid" },
  { id: "gaussian_bell", label: "Gaussian Bell" },
];

export function BreakItPanel({
  simulation,
  isModified,
  onUpdateSimulation,
  onResetPreset,
}: BreakItPanelProps) {
  const updateVecComponent = (
    which: "vectorA" | "vectorB",
    axisIndex: 0 | 1 | 2,
    val: number
  ) => {
    if (simulation.engine !== "vector_cross") return;
    const nextVec: Vec3 = [...simulation[which]] as Vec3;
    nextVec[axisIndex] = val;
    onUpdateSimulation({
      ...simulation,
      [which]: nextVec,
    });
  };

  return (
    <aside className="pointer-events-auto flex max-h-full w-[260px] shrink-0 flex-col rounded-md border border-[#27272A] bg-zinc-950/85 shadow-2xl backdrop-blur-md xl:w-[296px]">
      <div className="flex items-center justify-between border-b border-[#27272A] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" />
          <span className="font-mono text-xs font-semibold tracking-wider text-zinc-100">
            BREAK IT
          </span>
          {isModified ? (
            <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-amber-300">
              MODIFIED
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onResetPreset}
          disabled={!isModified}
          className="inline-flex items-center gap-1 rounded border border-[#27272A] bg-zinc-900/80 px-2 py-1 font-mono text-[10px] text-zinc-300 transition-colors hover:border-zinc-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-3 w-3" />
          Reset Preset
        </button>
      </div>

      <div className="verlet-scroll flex-1 space-y-3.5 overflow-y-auto px-3.5 py-3">
        {simulation.engine === "projectile" ? (
          <>
            <SliderControl
              label="Initial Speed (v₀)"
              value={simulation.initialSpeed}
              min={1}
              max={100}
              step={0.5}
              unit="m/s"
              accentClass="text-sky-300"
              onChange={(val) =>
                onUpdateSimulation({ ...simulation, initialSpeed: val })
              }
            />

            <SliderControl
              label="Launch Angle (θ)"
              value={simulation.launchAngleDeg}
              min={1}
              max={89}
              step={1}
              unit="°"
              accentClass="text-amber-300"
              onChange={(val) =>
                onUpdateSimulation({ ...simulation, launchAngleDeg: val })
              }
            />

            <div className="space-y-1.5">
              <SliderControl
                label="Gravity (g)"
                value={simulation.gravity}
                min={0.5}
                max={30}
                step={0.05}
                unit="m/s²"
                accentClass="text-emerald-300"
                onChange={(val) =>
                  onUpdateSimulation({ ...simulation, gravity: val })
                }
              />
              <div className="grid grid-cols-4 gap-1">
                {GRAVITY_PRESETS.map((gp) => {
                  const active = Math.abs(simulation.gravity - gp.g) < 0.05;
                  return (
                    <button
                      key={gp.label}
                      type="button"
                      onClick={() =>
                        onUpdateSimulation({ ...simulation, gravity: gp.g })
                      }
                      className={`rounded border py-1 font-mono text-[9px] transition-colors ${
                        active
                          ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
                          : "border-[#27272A] bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                      }`}
                    >
                      {gp.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <SliderControl
              label="Initial Height (y₀)"
              value={simulation.initialHeight}
              min={0}
              max={50}
              step={0.5}
              unit="m"
              accentClass="text-zinc-200"
              onChange={(val) =>
                onUpdateSimulation({ ...simulation, initialHeight: val })
              }
            />

            <ToggleControl
              label="Velocity Vectors (v, vₓ, vᵧ)"
              checked={simulation.showVelocityVectors}
              onChange={(checked) =>
                onUpdateSimulation({
                  ...simulation,
                  showVelocityVectors: checked,
                })
              }
            />
          </>
        ) : null}

        {simulation.engine === "vector_cross" ? (
          <>
            <div className="space-y-2 rounded border border-sky-500/25 bg-sky-500/5 p-2.5">
              <div className="font-mono text-[10px] font-semibold tracking-wider text-sky-400">
                VECTOR A (CYAN)
              </div>
              {(["X", "Y", "Z"] as const).map((axis, idx) => (
                <SliderControl
                  key={`A-${axis}`}
                  label={`A.${axis.toLowerCase()}`}
                  value={simulation.vectorA[idx]}
                  min={-5}
                  max={5}
                  step={0.1}
                  accentClass="text-sky-300"
                  onChange={(val) =>
                    updateVecComponent("vectorA", idx as 0 | 1 | 2, val)
                  }
                />
              ))}
            </div>

            <div className="space-y-2 rounded border border-amber-500/25 bg-amber-500/5 p-2.5">
              <div className="font-mono text-[10px] font-semibold tracking-wider text-amber-400">
                VECTOR B (AMBER)
              </div>
              {(["X", "Y", "Z"] as const).map((axis, idx) => (
                <SliderControl
                  key={`B-${axis}`}
                  label={`B.${axis.toLowerCase()}`}
                  value={simulation.vectorB[idx]}
                  min={-5}
                  max={5}
                  step={0.1}
                  accentClass="text-amber-300"
                  onChange={(val) =>
                    updateVecComponent("vectorB", idx as 0 | 1 | 2, val)
                  }
                />
              ))}
            </div>

            <div className="space-y-1.5">
              <ToggleControl
                label="Parallelogram Area |A × B|"
                checked={simulation.showParallelogram}
                onChange={(checked) =>
                  onUpdateSimulation({
                    ...simulation,
                    showParallelogram: checked,
                  })
                }
              />
              <ToggleControl
                label="Right-Hand Sweep Arc (θ)"
                checked={simulation.showRightHandArc}
                onChange={(checked) =>
                  onUpdateSimulation({
                    ...simulation,
                    showRightHandArc: checked,
                  })
                }
              />
            </div>
          </>
        ) : null}

        {simulation.engine === "surface_graph" ? (
          <>
            <div className="space-y-1.5">
              <div className="font-mono text-[10px] tracking-wider text-zinc-400">
                SCALAR EQUATION
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SURFACE_EQUATIONS.map((eq) => {
                  const active = simulation.presetEquation === eq.id;
                  return (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() =>
                        onUpdateSimulation({
                          ...simulation,
                          presetEquation: eq.id,
                        })
                      }
                      className={`rounded border px-2 py-1.5 text-left font-mono text-[10px] transition-colors ${
                        active
                          ? "border-sky-500/70 bg-sky-500/15 text-sky-300"
                          : "border-[#27272A] bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                      }`}
                    >
                      {eq.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <SliderControl
              label="Amplitude (A)"
              value={simulation.amplitude}
              min={0.2}
              max={5}
              step={0.1}
              accentClass="text-sky-300"
              onChange={(val) =>
                onUpdateSimulation({ ...simulation, amplitude: val })
              }
            />

            <SliderControl
              label="Frequency (ω)"
              value={simulation.frequency}
              min={0.2}
              max={4}
              step={0.1}
              accentClass="text-amber-300"
              onChange={(val) =>
                onUpdateSimulation({ ...simulation, frequency: val })
              }
            />

            <SliderControl
              label="Domain (±L)"
              value={simulation.domain}
              min={2}
              max={10}
              step={0.5}
              accentClass="text-emerald-300"
              onChange={(val) =>
                onUpdateSimulation({ ...simulation, domain: val })
              }
            />

            <div className="space-y-1.5">
              <ToggleControl
                label="Wireframe Mesh Overlay"
                checked={simulation.showWireframe}
                onChange={(checked) =>
                  onUpdateSimulation({
                    ...simulation,
                    showWireframe: checked,
                  })
                }
              />
              <ToggleControl
                label="Gradient Vector ∇f"
                checked={simulation.showGradientVector}
                onChange={(checked) =>
                  onUpdateSimulation({
                    ...simulation,
                    showGradientVector: checked,
                  })
                }
              />
            </div>
          </>
        ) : null}
      </div>
    </aside>
  );
}

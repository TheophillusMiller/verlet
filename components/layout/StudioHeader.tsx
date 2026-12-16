"use client";

import { Code2, Crosshair, Eye, EyeOff, RotateCcw } from "lucide-react";
import type { PresetEntry } from "@/lib/dsl/presets";

interface StudioHeaderProps {
  presets: PresetEntry[];
  activePresetId: string | null;
  isInspectorOpen: boolean;
  isHudVisible: boolean;
  onSelectPreset: (id: string) => void;
  onResetCamera: () => void;
  onToggleInspector: () => void;
  onToggleHud: () => void;
}

export function StudioHeader({
  presets,
  activePresetId,
  isInspectorOpen,
  isHudVisible,
  onSelectPreset,
  onResetCamera,
  onToggleInspector,
  onToggleHud,
}: StudioHeaderProps) {
  return (
    <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] bg-[#09090B]/88 px-4 py-2.5 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded border border-zinc-700 bg-zinc-900 text-sky-400">
            <Crosshair className="h-4 w-4" />
          </div>
          <span className="font-mono text-sm font-semibold tracking-[0.18em] text-zinc-100">
            VERLET
          </span>
        </div>

        <span className="hidden rounded border border-[#27272A] bg-zinc-900/90 px-2 py-0.5 font-mono text-[10px] tracking-wider text-zinc-400 sm:inline-block">
          PHASE 3 // BENCHMARKED DSL RUNTIME
        </span>
      </div>

      <nav
        aria-label="Scene presets"
        className="flex flex-wrap items-center gap-1.5"
      >
        {presets.map((preset) => {
          const isActive = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              className={`rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                isActive
                  ? "border-sky-500/70 bg-sky-500/15 text-sky-300"
                  : "border-[#27272A] bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
              }`}
            >
              {preset.shortLabel}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleHud}
          aria-pressed={isHudVisible}
          title={isHudVisible ? "Hide side HUD panels" : "Show side HUD panels"}
          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
            isHudVisible
              ? "border-[#27272A] bg-zinc-900/80 text-zinc-300 hover:border-zinc-600 hover:text-zinc-100"
              : "border-amber-500/60 bg-amber-500/15 text-amber-300"
          }`}
        >
          {isHudVisible ? (
            <Eye className="h-3.5 w-3.5 text-zinc-400" />
          ) : (
            <EyeOff className="h-3.5 w-3.5" />
          )}
          HUD
        </button>

        <button
          type="button"
          onClick={onResetCamera}
          className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-zinc-900/80 px-2.5 py-1 font-mono text-[11px] text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100"
        >
          <RotateCcw className="h-3.5 w-3.5 text-zinc-400" />
          Reset Camera
        </button>

        <button
          type="button"
          onClick={onToggleInspector}
          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
            isInspectorOpen
              ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
              : "border-[#27272A] bg-zinc-900/80 text-zinc-300 hover:border-zinc-600 hover:text-zinc-100"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          DSL Inspector
        </button>
      </div>
    </header>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import {
  DEFAULT_MODEL,
  type ExplainResponse,
  type ExplainTelemetryMeta,
  type VerletModelId,
} from "@/lib/ai/types";
import {
  SceneDSLSchema,
  SCENE_PRESETS,
  getPresetById,
  type SceneDSL,
  type SimulationConfig,
} from "@/lib/verlet-core";
import { StudioHeader } from "./layout/StudioHeader";
import { StepScrubber } from "./controls/StepScrubber";
import { BreakItPanel } from "./controls/BreakItPanel";
import { TelemetryDrawer } from "./controls/TelemetryDrawer";
import { PromptBar } from "./prompt/PromptBar";

const VerletScene = dynamic(
  () => import("@/lib/verlet-core").then((mod) => mod.VerletScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#09090B]">
        <div className="rounded border border-[#27272A] bg-zinc-950 px-4 py-2 font-mono text-xs text-zinc-400">
          INITIALIZING 3D VIEWPORT // WEBGL
        </div>
      </div>
    ),
  }
);

export function VerletStudio() {
  const initialPreset = SCENE_PRESETS[0];

  const [activePresetId, setActivePresetId] = useState<string | null>(
    initialPreset.id
  );
  const [baseScene, setBaseScene] = useState<SceneDSL>(() =>
    structuredClone(initialPreset.scene)
  );
  const [scene, setScene] = useState<SceneDSL>(() =>
    structuredClone(initialPreset.scene)
  );
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [cameraRevision, setCameraRevision] = useState<number>(0);
  const [isModified, setIsModified] = useState<boolean>(false);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);
  const [isHudVisible, setIsHudVisible] = useState<boolean>(true);
  const [validationState, setValidationState] = useState<{
    isValid: boolean;
    errors: string[];
  }>({ isValid: true, errors: [] });

  // Phase 2 live AI state
  const [selectedModel, setSelectedModel] =
    useState<VerletModelId>(DEFAULT_MODEL);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [telemetry, setTelemetry] = useState<ExplainTelemetryMeta | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Projectile playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [resetSignal, setResetSignal] = useState<number>(0);

  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = getPresetById(presetId);
    const cloned = structuredClone(preset.scene);
    setActivePresetId(preset.id);
    setBaseScene(cloned);
    setScene(structuredClone(cloned));
    setActiveStepIndex(0);
    setCameraRevision((r) => r + 1);
    setIsModified(false);
    setValidationState({ isValid: true, errors: [] });
    setTelemetry(null);
    setErrorMessage(null);
    setIsPlaying(true);
    setResetSignal((s) => s + 1);
  }, []);

  const handleSelectStep = useCallback((index: number) => {
    setActiveStepIndex(index);
    setCameraRevision((r) => r + 1);
  }, []);

  const handleResetCamera = useCallback(() => {
    setCameraRevision((r) => r + 1);
  }, []);

  const handleUpdateSimulation = useCallback(
    (nextSimulation: SimulationConfig) => {
      const candidate: SceneDSL = {
        ...scene,
        simulation: nextSimulation,
      };
      const parsed = SceneDSLSchema.safeParse(candidate);
      if (parsed.success) {
        setScene(parsed.data);
        setIsModified(true);
        setValidationState({ isValid: true, errors: [] });
      } else {
        setValidationState({
          isValid: false,
          errors: parsed.error.issues.map(
            (issue) => `${issue.path.join(".")}: ${issue.message}`
          ),
        });
      }
    },
    [scene]
  );

  const handleResetPreset = useCallback(() => {
    setScene(structuredClone(baseScene));
    setIsModified(false);
    setValidationState({ isValid: true, errors: [] });
    setResetSignal((s) => s + 1);
  }, [baseScene]);

  const handlePromptSubmit = useCallback(
    async (query: string) => {
      const trimmed = query.trim();
      if (!trimmed || isGenerating) return;

      setIsGenerating(true);
      setErrorMessage(null);

      try {
        const response = await fetch("/api/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: trimmed,
            model: selectedModel,
          }),
        });

        const payload = (await response.json()) as Partial<ExplainResponse> & {
          error?: string;
        };

        if (!response.ok || !payload.scene || !payload.meta) {
          setErrorMessage(
            payload.error ?? `Request failed (HTTP ${response.status}).`
          );
          return;
        }

        const parsed = SceneDSLSchema.safeParse(payload.scene);
        if (!parsed.success) {
          setValidationState({
            isValid: false,
            errors: parsed.error.issues.map(
              (issue) => `${issue.path.join(".")}: ${issue.message}`
            ),
          });
          setErrorMessage("Returned scene failed client schema validation.");
          return;
        }

        const validatedScene = parsed.data;
        setActivePresetId(null);
        setBaseScene(structuredClone(validatedScene));
        setScene(validatedScene);
        setActiveStepIndex(0);
        setCameraRevision((r) => r + 1);
        setIsModified(false);
        setValidationState({ isValid: true, errors: [] });
        setTelemetry(payload.meta);
        setIsPlaying(true);
        setResetSignal((s) => s + 1);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Network error calling /api/explain."
        );
      } finally {
        setIsGenerating(false);
      }
    },
    [isGenerating, selectedModel]
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#09090B]">
      {/* Full-viewport 3D Canvas */}
      <div className="absolute inset-0 z-0">
        <VerletScene
          scene={scene}
          activeStepIndex={activeStepIndex}
          cameraRevision={cameraRevision}
          isPlaying={isPlaying}
          playbackSpeed={playbackSpeed}
          resetSignal={resetSignal}
        />
      </div>

      {/* Floating Precision HUD Layer */}
      <div className="pointer-events-none relative z-10 flex h-full w-full flex-col justify-between">
        <StudioHeader
          presets={SCENE_PRESETS}
          activePresetId={activePresetId}
          isInspectorOpen={isInspectorOpen}
          isHudVisible={isHudVisible}
          onSelectPreset={handleSelectPreset}
          onResetCamera={handleResetCamera}
          onToggleInspector={() => setIsInspectorOpen((prev) => !prev)}
          onToggleHud={() => setIsHudVisible((prev) => !prev)}
        />

        <div className="flex min-h-0 flex-1 items-start justify-between gap-4 px-4 py-3">
          {isHudVisible ? (
            <>
              <StepScrubber
                scene={scene}
                activeStepIndex={activeStepIndex}
                onSelectStep={handleSelectStep}
                isPlaying={isPlaying}
                playbackSpeed={playbackSpeed}
                onTogglePlay={() => setIsPlaying((p) => !p)}
                onResetPlayback={() => setResetSignal((s) => s + 1)}
                onChangeSpeed={setPlaybackSpeed}
              />

              <BreakItPanel
                simulation={scene.simulation}
                isModified={isModified}
                onUpdateSimulation={handleUpdateSimulation}
                onResetPreset={handleResetPreset}
              />
            </>
          ) : null}
        </div>

        <div className="px-4 pb-3">
          <PromptBar
            selectedModel={selectedModel}
            onChangeModel={setSelectedModel}
            onSubmitPrompt={handlePromptSubmit}
            isLoading={isGenerating}
            telemetry={telemetry}
            errorMessage={errorMessage}
          />
        </div>
      </div>

      <TelemetryDrawer
        isOpen={isInspectorOpen}
        scene={scene}
        isValid={validationState.isValid}
        validationErrors={validationState.errors}
        telemetry={telemetry}
        onClose={() => setIsInspectorOpen(false)}
      />
    </div>
  );
}

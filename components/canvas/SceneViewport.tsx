"use client";

import { useMemo } from "react";
import type { CameraPose, SceneDSL, SimulationConfig } from "@/lib/dsl/schema";
import { VerletScene } from "@/lib/verlet-core/VerletScene";

interface SceneViewportProps {
  simulation: SimulationConfig;
  cameraPose: CameraPose;
  cameraRevision: number;
  isPlaying: boolean;
  playbackSpeed: number;
  resetSignal: number;
}

/**
 * Backward-compatible wrapper delegating to the reusable `VerletScene` primitive.
 */
export default function SceneViewport({
  simulation,
  cameraPose,
  cameraRevision,
  isPlaying,
  playbackSpeed,
  resetSignal,
}: SceneViewportProps) {
  const scene: SceneDSL = useMemo(
    () => ({
      title: "Verlet Viewport",
      summary: "Deterministic R3F simulation scene.",
      camera: cameraPose,
      steps: [
        {
          title: "Scene Overview",
          caption: "Deterministic simulation viewport.",
          camera: cameraPose,
        },
      ],
      simulation,
    }),
    [cameraPose, simulation]
  );

  return (
    <VerletScene
      scene={scene}
      activeStepIndex={0}
      cameraRevision={cameraRevision}
      isPlaying={isPlaying}
      playbackSpeed={playbackSpeed}
      resetSignal={resetSignal}
    />
  );
}

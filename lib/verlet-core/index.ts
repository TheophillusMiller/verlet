// Schemas & Types
export {
  Vec3Schema,
  BoundedVec3Schema,
  CameraPoseSchema,
  SceneStepSchema,
  ProjectileSimulationSchema,
  VectorCrossSimulationSchema,
  SurfaceEquationSchema,
  SurfaceGraphSimulationSchema,
  SimulationSchema,
  SceneDSLSchema,
  type Vec3,
  type CameraPose,
  type SceneStep,
  type ProjectileSimulation,
  type VectorCrossSimulation,
  type SurfaceEquation,
  type SurfaceGraphSimulation,
  type SimulationConfig,
  type SceneDSL,
} from "@/lib/dsl/schema";

// Standalone R3F Scene Primitive
export { VerletScene, type VerletSceneProps } from "./VerletScene";

// Deterministic Simulation Engines
export { ProjectileEngine } from "@/components/canvas/engines/ProjectileEngine";
export { VectorCrossEngine } from "@/components/canvas/engines/VectorCrossEngine";
export { SurfaceGraphEngine } from "@/components/canvas/engines/SurfaceGraphEngine";

// Pure Math Utilities & Presets
export * as kinematics from "@/lib/math/kinematics";
export * as vectors from "@/lib/math/vectors";
export * as surfaces from "@/lib/math/surfaces";
export * as presets from "@/lib/dsl/presets";

export {
  SCENE_PRESETS,
  getPresetById,
  type PresetEntry,
} from "@/lib/dsl/presets";

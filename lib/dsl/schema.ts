import { z } from "zod";

export const Vec3Schema = z.tuple([
  z.number().finite(),
  z.number().finite(),
  z.number().finite(),
]);

export const BoundedVec3Schema = z.tuple([
  z.number().finite().min(-5).max(5),
  z.number().finite().min(-5).max(5),
  z.number().finite().min(-5).max(5),
]);

export const CameraPoseSchema = z.object({
  position: Vec3Schema,
  target: Vec3Schema,
});

export const SceneStepSchema = z.object({
  title: z.string().min(1),
  caption: z.string().min(1),
  highlight: z.string().optional(),
  camera: CameraPoseSchema.optional(),
});

export const ProjectileSimulationSchema = z.object({
  engine: z.literal("projectile"),
  initialSpeed: z.number().finite().min(1).max(100),
  launchAngleDeg: z.number().finite().min(1).max(89),
  gravity: z.number().finite().min(0.5).max(30).default(9.81),
  initialHeight: z.number().finite().min(0).max(50).default(0),
  showVelocityVectors: z.boolean().default(true),
});

export const VectorCrossSimulationSchema = z.object({
  engine: z.literal("vector_cross"),
  vectorA: BoundedVec3Schema,
  vectorB: BoundedVec3Schema,
  showParallelogram: z.boolean().default(true),
  showRightHandArc: z.boolean().default(true),
});

export const SurfaceEquationSchema = z.enum([
  "saddle",
  "paraboloid",
  "wave_interference",
  "gaussian_bell",
]);

export const SurfaceGraphSimulationSchema = z.object({
  engine: z.literal("surface_graph"),
  presetEquation: SurfaceEquationSchema,
  amplitude: z.number().finite().min(0.2).max(5),
  frequency: z.number().finite().min(0.2).max(4),
  domain: z.number().finite().min(2).max(10),
  showWireframe: z.boolean().default(true),
  showGradientVector: z.boolean().default(false),
});

export const SimulationSchema = z.discriminatedUnion("engine", [
  ProjectileSimulationSchema,
  VectorCrossSimulationSchema,
  SurfaceGraphSimulationSchema,
]);

export const SceneDSLSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  camera: CameraPoseSchema,
  steps: z.array(SceneStepSchema).min(1).max(5),
  simulation: SimulationSchema,
});

export type Vec3 = z.infer<typeof Vec3Schema>;
export type CameraPose = z.infer<typeof CameraPoseSchema>;
export type SceneStep = z.infer<typeof SceneStepSchema>;
export type ProjectileSimulation = z.infer<typeof ProjectileSimulationSchema>;
export type VectorCrossSimulation = z.infer<typeof VectorCrossSimulationSchema>;
export type SurfaceEquation = z.infer<typeof SurfaceEquationSchema>;
export type SurfaceGraphSimulation = z.infer<typeof SurfaceGraphSimulationSchema>;
export type SimulationConfig = z.infer<typeof SimulationSchema>;
export type SceneDSL = z.infer<typeof SceneDSLSchema>;

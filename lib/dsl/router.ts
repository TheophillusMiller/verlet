import { getPresetById } from "./presets";
import { SceneDSL, SceneDSLSchema } from "./schema";

export interface OfflineRouteResult {
  presetId: string;
  scene: SceneDSL;
  matchNote: string;
}

export function routeOfflinePrompt(query: string): OfflineRouteResult {
  const q = query.trim().toLowerCase();

  if (
    q.includes("moon") ||
    q.includes("lunar") ||
    q.includes("cliff") ||
    q.includes("elevated") ||
    q.includes("low gravity")
  ) {
    const preset = getPresetById("projectile-lunar-cliff");
    return {
      presetId: preset.id,
      scene: SceneDSLSchema.parse(structuredClone(preset.scene)),
      matchNote: "Matched Lunar Cliff Projectile preset",
    };
  }

  if (
    q.includes("cross") ||
    q.includes("parallelogram") ||
    q.includes("right hand") ||
    q.includes("right-hand") ||
    q.includes("normal") ||
    q.includes("vector")
  ) {
    const preset = getPresetById("vector-cross-area");
    return {
      presetId: preset.id,
      scene: SceneDSLSchema.parse(structuredClone(preset.scene)),
      matchNote: "Matched Vector Cross Product preset",
    };
  }

  if (
    q.includes("saddle") ||
    q.includes("hyperbolic") ||
    q.includes("paraboloid") ||
    q.includes("gaussian") ||
    q.includes("bell") ||
    q.includes("wave") ||
    q.includes("interference") ||
    q.includes("gradient") ||
    q.includes("surface")
  ) {
    const preset = getPresetById("surface-wave-saddle");
    const cloned = structuredClone(preset.scene);

    if (cloned.simulation.engine === "surface_graph") {
      if (q.includes("saddle") || q.includes("hyperbolic")) {
        cloned.simulation.presetEquation = "saddle";
        cloned.simulation.amplitude = 1.4;
        cloned.simulation.frequency = 1.2;
        return {
          presetId: preset.id,
          scene: SceneDSLSchema.parse(cloned),
          matchNote: "Matched 3D Surface preset (saddle equation)",
        };
      }
      if (q.includes("paraboloid")) {
        cloned.simulation.presetEquation = "paraboloid";
        cloned.simulation.amplitude = 1.6;
        cloned.simulation.frequency = 1.3;
        return {
          presetId: preset.id,
          scene: SceneDSLSchema.parse(cloned),
          matchNote: "Matched 3D Surface preset (paraboloid equation)",
        };
      }
      if (q.includes("gaussian") || q.includes("bell")) {
        cloned.simulation.presetEquation = "gaussian_bell";
        cloned.simulation.amplitude = 1.8;
        cloned.simulation.frequency = 1.5;
        return {
          presetId: preset.id,
          scene: SceneDSLSchema.parse(cloned),
          matchNote: "Matched 3D Surface preset (gaussian_bell equation)",
        };
      }
    }

    return {
      presetId: preset.id,
      scene: SceneDSLSchema.parse(cloned),
      matchNote: "Matched 3D Surface Wave Interference preset",
    };
  }

  if (
    q.includes("projectile") ||
    q.includes("45") ||
    q.includes("range") ||
    q.includes("ballistic") ||
    q.includes("parabola") ||
    q.includes("velocity")
  ) {
    const preset = getPresetById("projectile-optimal");
    return {
      presetId: preset.id,
      scene: SceneDSLSchema.parse(structuredClone(preset.scene)),
      matchNote: "Matched 45° Optimal Range Projectile preset",
    };
  }

  const fallback = getPresetById("projectile-optimal");
  return {
    presetId: fallback.id,
    scene: SceneDSLSchema.parse(structuredClone(fallback.scene)),
    matchNote: "Defaulted to 45° Optimal Range (try: lunar cliff, cross product, saddle, gaussian)",
  };
}

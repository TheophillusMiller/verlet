import { SceneDSL, SceneDSLSchema } from "./schema";

export interface PresetEntry {
  id: string;
  shortLabel: string;
  scene: SceneDSL;
}

const RAW_PRESETS: Array<{ id: string; shortLabel: string; scene: SceneDSL }> = [
  {
    id: "projectile-optimal",
    shortLabel: "45° Range",
    scene: {
      title: "Projectile: 45° Optimal Range",
      summary:
        "Symmetric ballistic kinematics on flat ground demonstrating why θ = 45° maximizes horizontal range under uniform gravity.",
      camera: {
        position: [5.0, 4.2, 15.4],
        target: [5.0, 1.5, 0.0],
      },
      steps: [
        {
          title: "Launch Decomposition",
          caption:
            "At t = 0, initial speed v₀ splits equally into horizontal vₓ = v₀ cos(45°) and vertical vᵧ = v₀ sin(45°) components.",
          highlight: "vₓ = vᵧ = v₀ / √2",
          camera: {
            position: [4.8, 3.8, 14.8],
            target: [4.8, 1.4, 0.0],
          },
        },
        {
          title: "Apex Equilibrium",
          caption:
            "Gravity decelerates vᵧ linearly until vᵧ = 0 at the apex, while vₓ remains invariant throughout flight.",
          highlight: "vᵧ(t_apex) = 0 m/s",
          camera: {
            position: [5.0, 4.2, 6.8],
            target: [5.0, 2.2, 0.0],
          },
        },
        {
          title: "Symmetric Descent",
          caption:
            "On level terrain (y₀ = 0), descent mirrors ascent in time and curvature, striking ground at −45°.",
          highlight: "t_flight = 2 v₀ sin(θ) / g",
          camera: {
            position: [7.8, 2.6, 8.6],
            target: [7.6, 0.9, 0.0],
          },
        },
        {
          title: "Full Ballistic Envelope",
          caption:
            "Inspect the complete parabola and adjust launch angle or gravity in Break It mode to verify R = v₀² sin(2θ) / g.",
          highlight: "R_max at θ = 45°",
          camera: {
            position: [5.0, 4.2, 15.4],
            target: [5.0, 1.5, 0.0],
          },
        },
      ],
      simulation: {
        engine: "projectile",
        initialSpeed: 28,
        launchAngleDeg: 45,
        gravity: 9.81,
        initialHeight: 0,
        showVelocityVectors: true,
      },
    },
  },
  {
    id: "projectile-lunar-cliff",
    shortLabel: "Lunar Cliff",
    scene: {
      title: "Projectile: Cliff Launch & Lunar Gravity",
      summary:
        "Elevated launch (y₀ = 18 m) in lunar gravity (g = 1.62 m/s²), stretching flight time and shifting optimal angle below 45°.",
      camera: {
        position: [5.2, 4.6, 15.6],
        target: [4.9, 1.5, 0.0],
      },
      steps: [
        {
          title: "Elevated Launch Platform",
          caption:
            "Starting at y₀ = 18 m grants gravitational potential headroom before crossing y = 0, extending downrange travel.",
          highlight: "y₀ = 18.0 m",
          camera: {
            position: [4.8, 4.2, 14.8],
            target: [4.6, 1.4, 0.0],
          },
        },
        {
          title: "Low-g Apex Drift",
          caption:
            "With g = 1.62 m/s² (1/6 Earth), vertical deceleration is gentle, producing a wide, long-duration arc.",
          highlight: "g = 1.62 m/s²",
          camera: {
            position: [4.0, 4.5, 7.6],
            target: [3.4, 2.0, 0.0],
          },
        },
        {
          title: "Asymmetric Impact",
          caption:
            "Because the projectile falls below its launch altitude, total flight time exceeds 2·t_apex and impact speed exceeds v₀.",
          highlight: "|v_impact| > v₀",
          camera: {
            position: [7.8, 2.8, 8.8],
            target: [7.6, 0.8, 0.0],
          },
        },
        {
          title: "Lunar Trajectory Overview",
          caption:
            "Compare Earth vs. Moon gravity presets in Break It mode to observe how reduced gravity scales both range and apex.",
          highlight: "Range > 200 m",
          camera: {
            position: [5.2, 4.6, 15.6],
            target: [4.9, 1.5, 0.0],
          },
        },
      ],
      simulation: {
        engine: "projectile",
        initialSpeed: 18,
        launchAngleDeg: 32,
        gravity: 1.62,
        initialHeight: 18,
        showVelocityVectors: true,
      },
    },
  },
  {
    id: "vector-cross-area",
    shortLabel: "Cross Product",
    scene: {
      title: "Vector Cross Product & Area",
      summary:
        "3D geometric interpretation of A × B: orthogonal orientation via the right-hand rule and magnitude equal to the spanned parallelogram area.",
      camera: {
        position: [8.6, 7.0, 9.6],
        target: [1.0, 2.7, 1.0],
      },
      steps: [
        {
          title: "Basis Vectors A & B",
          caption:
            "Two non-collinear vectors A (cyan) and B (amber) originate at the origin and define a unique 2D plane in ℝ³.",
          highlight: "span(A, B) ⊂ ℝ³",
          camera: {
            position: [8.4, 6.4, 9.4],
            target: [1.0, 2.6, 1.0],
          },
        },
        {
          title: "Spanned Parallelogram Area",
          caption:
            "The shaded quad spanned by A and B has exact area |A × B| = |A| |B| sin(θ), vanishing when vectors align.",
          highlight: "Area = |A × B|",
          camera: {
            position: [3.2, 6.8, 3.8],
            target: [1.4, 0.3, 1.4],
          },
        },
        {
          title: "Right-Hand Sweep Arc",
          caption:
            "Curling fingers from A toward B through the green arc θ points the thumb along the signed normal A × B.",
          highlight: "A × B = −(B × A)",
          camera: {
            position: [4.4, 4.2, 5.2],
            target: [1.0, 1.6, 1.0],
          },
        },
        {
          title: "Orthogonal Normal Vector",
          caption:
            "The surgical-red resultant A × B is strictly perpendicular to both A and B: A·(A×B) = 0 and B·(A×B) = 0.",
          highlight: "A × B ⊥ A, B",
          camera: {
            position: [8.6, 7.0, 9.6],
            target: [1.0, 2.7, 1.0],
          },
        },
      ],
      simulation: {
        engine: "vector_cross",
        vectorA: [0.5, 0.2, 2.6],
        vectorB: [2.6, 0.3, 0.5],
        showParallelogram: true,
        showRightHandArc: true,
      },
    },
  },
  {
    id: "surface-wave-saddle",
    shortLabel: "3D Surface",
    scene: {
      title: "3D Surface: Saddle & Wave Interference",
      summary:
        "Scalar field f(x, z) rendered over a continuous domain with elevation colormap, wireframe topology, and analytical gradient vector ∇f.",
      camera: {
        position: [8.4, 6.8, 9.2],
        target: [0.0, 0.2, 0.0],
      },
      steps: [
        {
          title: "Dual-Source Wave Interference",
          caption:
            "Two coherent radial wave emitters superpose constructively at crests (amber/red) and destructively at troughs (deep blue).",
          highlight: "z = A(sin ωr₁ + sin ωr₂)",
          camera: {
            position: [0.0, 9.6, 7.2],
            target: [0.0, 0.0, 0.0],
          },
        },
        {
          title: "Wireframe Topology & Curvature",
          caption:
            "The 72×72 procedural grid exposes local curvature, saddle passes, and nodal valleys across the domain.",
          highlight: "72 × 72 Mesh Grid",
          camera: {
            position: [7.6, 3.8, 7.6],
            target: [0.0, 0.2, 0.0],
          },
        },
        {
          title: "Steepest Ascent Gradient ∇f",
          caption:
            "At the sample point, the red tangent vector points uphill in the direction of ∇f = (∂f/∂x, ∂f/∂z).",
          highlight: "∇f = (∂f/∂x, ∂f/∂z)",
          camera: {
            position: [6.2, 5.4, 6.8],
            target: [1.2, 0.4, 0.8],
          },
        },
        {
          title: "Multivariable Field Explorer",
          caption:
            "Switch equations between Wave Interference, Saddle, Paraboloid, and Gaussian Bell in Break It mode.",
          highlight: "f : ℝ² → ℝ",
          camera: {
            position: [8.4, 6.8, 9.2],
            target: [0.0, 0.2, 0.0],
          },
        },
      ],
      simulation: {
        engine: "surface_graph",
        presetEquation: "wave_interference",
        amplitude: 1.6,
        frequency: 1.8,
        domain: 5,
        showWireframe: true,
        showGradientVector: true,
      },
    },
  },
];

export const SCENE_PRESETS: PresetEntry[] = RAW_PRESETS.map((entry) => ({
  id: entry.id,
  shortLabel: entry.shortLabel,
  scene: SceneDSLSchema.parse(entry.scene),
}));

export function getPresetById(id: string): PresetEntry {
  return SCENE_PRESETS.find((preset) => preset.id === id) ?? SCENE_PRESETS[0];
}

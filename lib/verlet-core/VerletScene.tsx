"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ComponentRef,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Grid, Line, OrbitControls } from "@react-three/drei";
import gsap from "gsap";
import type { CameraPose, SceneDSL, Vec3 } from "@/lib/dsl/schema";
import { SceneBadge3D } from "@/components/canvas/primitives/SceneBadge3D";
import { ProjectileEngine } from "@/components/canvas/engines/ProjectileEngine";
import { VectorCrossEngine } from "@/components/canvas/engines/VectorCrossEngine";
import { SurfaceGraphEngine } from "@/components/canvas/engines/SurfaceGraphEngine";

export interface VerletSceneProps {
  scene: SceneDSL;
  activeStepIndex?: number;
  cameraRevision?: number;
  isPlaying?: boolean;
  playbackSpeed?: number;
  resetSignal?: number;
  showGrid?: boolean;
  showAxes?: boolean;
  className?: string;
}

type OrbitControlsHandle = ComponentRef<typeof OrbitControls>;

const emptySubscribe = () => () => {};

interface CameraRigProps {
  cameraPose: CameraPose;
  cameraRevision: number;
  controlsRef: React.RefObject<OrbitControlsHandle | null>;
}

function CameraRig({
  cameraPose,
  cameraRevision,
  controlsRef,
}: CameraRigProps) {
  const { camera } = useThree();
  const tweenRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const killActiveTween = () => {
      if (tweenRef.current) {
        tweenRef.current.kill();
        tweenRef.current = null;
      }
    };

    controls.addEventListener("start", killActiveTween);
    return () => {
      controls.removeEventListener("start", killActiveTween);
      killActiveTween();
    };
  }, [controlsRef]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (tweenRef.current) {
      tweenRef.current.kill();
      tweenRef.current = null;
    }

    const tl = gsap.timeline({
      onUpdate: () => {
        controls.update();
      },
      onComplete: () => {
        tweenRef.current = null;
      },
    });

    tl.to(
      camera.position,
      {
        x: cameraPose.position[0],
        y: cameraPose.position[1],
        z: cameraPose.position[2],
        duration: 1.1,
        ease: "power3.inOut",
      },
      0
    ).to(
      controls.target,
      {
        x: cameraPose.target[0],
        y: cameraPose.target[1],
        z: cameraPose.target[2],
        duration: 1.1,
        ease: "power3.inOut",
      },
      0
    );

    tweenRef.current = tl;

    return () => {
      tl.kill();
    };
  }, [camera, cameraPose, cameraRevision, controlsRef]);

  return null;
}

function CoordinateAxes() {
  const axisLen = 6;
  const xPoints: Vec3[] = [
    [0, 0.005, 0],
    [axisLen, 0.005, 0],
  ];
  const yPoints: Vec3[] = [
    [0, 0, 0],
    [0, axisLen, 0],
  ];
  const zPoints: Vec3[] = [
    [0, 0.005, 0],
    [0, 0.005, axisLen],
  ];

  return (
    <group>
      <Line
        points={xPoints}
        color="#E53935"
        lineWidth={1.2}
        transparent
        opacity={0.75}
      />
      <Line
        points={yPoints}
        color="#10B981"
        lineWidth={1.2}
        transparent
        opacity={0.75}
      />
      <Line
        points={zPoints}
        color="#38BDF8"
        lineWidth={1.2}
        transparent
        opacity={0.75}
      />

      <SceneBadge3D
        position={[axisLen + 0.35, 0.14, 0]}
        text="+X"
        textColor="#F87171"
        worldHeight={0.32}
        minimal
      />
      <SceneBadge3D
        position={[0, axisLen + 0.32, 0]}
        text="+Y"
        textColor="#34D399"
        worldHeight={0.32}
        minimal
      />
      <SceneBadge3D
        position={[0, 0.14, axisLen + 0.35]}
        text="+Z"
        textColor="#38BDF8"
        worldHeight={0.32}
        minimal
      />
    </group>
  );
}

/**
 * Standalone, drop-in React Three Fiber scene primitive for rendering any
 * Zod-validated `SceneDSL` with GSAP camera choreography, coordinate grid,
 * and deterministic physics/math engines.
 */
export function VerletScene({
  scene,
  activeStepIndex = 0,
  cameraRevision = 0,
  isPlaying = true,
  playbackSpeed = 1,
  resetSignal = 0,
  showGrid = true,
  showAxes = true,
  className,
}: VerletSceneProps) {
  const controlsRef = useRef<OrbitControlsHandle | null>(null);
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const activeCameraPose: CameraPose = useMemo(() => {
    const stepCam = scene.steps[activeStepIndex]?.camera;
    return stepCam ?? scene.camera;
  }, [activeStepIndex, scene.camera, scene.steps]);

  const containerClassName = className
    ? `relative h-full w-full bg-[#09090B] ${className}`
    : "relative h-full w-full bg-[#09090B]";

  if (!isMounted) {
    return (
      <div className={containerClassName}>
        <div className="flex h-full w-full items-center justify-center bg-[#09090B]">
          <div className="rounded border border-[#27272A] bg-zinc-950 px-4 py-2 font-mono text-xs text-zinc-400">
            INITIALIZING 3D VIEWPORT // WEBGL
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={containerClassName}>
      <Canvas
        dpr={[1, 2]}
        camera={{
          position: [8, 6, 12],
          fov: 42,
          near: 0.1,
          far: 200,
        }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#09090B"]} />
        <fog attach="fog" args={["#09090B", 26, 68]} />

        <ambientLight intensity={0.45} />
        <hemisphereLight args={["#94A3B8", "#09090B", 0.35]} />
        <directionalLight position={[10, 16, 10]} intensity={1.1} />
        <directionalLight
          position={[-8, 6, -8]}
          intensity={0.4}
          color="#38BDF8"
        />

        {showGrid ? (
          <Grid
            position={[0, 0, 0]}
            args={[40, 40]}
            cellSize={1}
            cellThickness={0.55}
            cellColor="#18181B"
            sectionSize={5}
            sectionThickness={1}
            sectionColor="#27272A"
            fadeDistance={36}
            fadeStrength={1.2}
            infiniteGrid
          />
        ) : null}

        {showAxes ? <CoordinateAxes /> : null}

        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={2}
          maxDistance={45}
        />

        <CameraRig
          cameraPose={activeCameraPose}
          cameraRevision={cameraRevision}
          controlsRef={controlsRef}
        />

        {scene.simulation.engine === "projectile" ? (
          <ProjectileEngine
            simulation={scene.simulation}
            isPlaying={isPlaying}
            playbackSpeed={playbackSpeed}
            resetSignal={resetSignal}
          />
        ) : null}

        {scene.simulation.engine === "vector_cross" ? (
          <VectorCrossEngine simulation={scene.simulation} />
        ) : null}

        {scene.simulation.engine === "surface_graph" ? (
          <SurfaceGraphEngine simulation={scene.simulation} />
        ) : null}
      </Canvas>
    </div>
  );
}

export default VerletScene;

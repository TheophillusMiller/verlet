"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import type { ProjectileSimulation, Vec3 } from "@/lib/dsl/schema";
import {
  computeProjectileMetrics,
  sampleProjectileAt,
} from "@/lib/math/kinematics";
import { SceneBadge3D } from "../primitives/SceneBadge3D";

interface ProjectileEngineProps {
  simulation: ProjectileSimulation;
  isPlaying: boolean;
  playbackSpeed: number;
  resetSignal: number;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const TEMP_DIR = new THREE.Vector3();
const TEMP_QUAT = new THREE.Quaternion();

interface ImperativeArrowRefs {
  group: THREE.Group | null;
  shaft: THREE.Mesh | null;
  head: THREE.Mesh | null;
}

function updateImperativeArrow(
  refs: ImperativeArrowRefs,
  vx: number,
  vy: number,
  scale: number
) {
  const { group, shaft, head } = refs;
  if (!group || !shaft || !head) return;

  const dx = vx * scale;
  const dy = vy * scale;
  const len = Math.hypot(dx, dy);

  if (len < 0.04) {
    group.visible = false;
    return;
  }

  group.visible = true;
  TEMP_DIR.set(dx / len, dy / len, 0);

  if (TEMP_DIR.y < -0.9999) {
    TEMP_QUAT.setFromAxisAngle(X_AXIS, Math.PI);
  } else {
    TEMP_QUAT.setFromUnitVectors(UP_AXIS, TEMP_DIR);
  }
  group.quaternion.copy(TEMP_QUAT);

  const headLen = Math.min(0.24, len * 0.42);
  const shaftLen = Math.max(0.001, len - headLen);
  shaft.scale.set(1, shaftLen, 1);
  shaft.position.set(0, shaftLen / 2, 0);
  head.scale.set(1, headLen, 1);
  head.position.set(0, shaftLen + headLen / 2, 0);
}

export function ProjectileEngine({
  simulation,
  isPlaying,
  playbackSpeed,
  resetSignal,
}: ProjectileEngineProps) {
  const metrics = useMemo(
    () => computeProjectileMetrics(simulation),
    [simulation]
  );

  const {
    trajectoryPoints,
    groundShadowPoints,
    apexDropPoints,
    apexPos,
    landingPos,
    launchPos,
    cliffHeightWorld,
    arrowScale,
    cycleDuration,
  } = useMemo(() => {
    const samples = 120;
    const pts: Vec3[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = (metrics.timeOfFlight * i) / samples;
      const sample = sampleProjectileAt(simulation, metrics, t);
      pts.push([
        sample.x * metrics.worldScale,
        sample.y * metrics.worldScale,
        0,
      ]);
    }

    const landingX = metrics.horizontalRange * metrics.worldScale;
    const apexXWorld = metrics.apexX * metrics.worldScale;
    const apexYWorld = metrics.maxHeight * metrics.worldScale;
    const cliffH = simulation.initialHeight * metrics.worldScale;

    const maxSpeed = Math.max(simulation.initialSpeed, metrics.impactSpeed, 1);
    const vArrowScale = 1.9 / maxSpeed;
    const duration = Math.min(5.8, Math.max(2.6, metrics.timeOfFlight));

    return {
      trajectoryPoints: pts,
      groundShadowPoints: [
        [0, 0.015, 0] as Vec3,
        [landingX, 0.015, 0] as Vec3,
      ],
      apexDropPoints: [
        [apexXWorld, 0.015, 0] as Vec3,
        [apexXWorld, apexYWorld, 0] as Vec3,
      ],
      apexPos: [apexXWorld, apexYWorld, 0] as Vec3,
      landingPos: [landingX, 0.02, 0] as Vec3,
      launchPos: [0, cliffH, 0] as Vec3,
      cliffHeightWorld: cliffH,
      arrowScale: vArrowScale,
      cycleDuration: duration,
    };
  }, [metrics, simulation]);

  const phaseRef = useRef(0.28);
  const projectileGroupRef = useRef<THREE.Group>(null);

  const vGroupRef = useRef<THREE.Group>(null);
  const vShaftRef = useRef<THREE.Mesh>(null);
  const vHeadRef = useRef<THREE.Mesh>(null);

  const vxGroupRef = useRef<THREE.Group>(null);
  const vxShaftRef = useRef<THREE.Mesh>(null);
  const vxHeadRef = useRef<THREE.Mesh>(null);

  const vyGroupRef = useRef<THREE.Group>(null);
  const vyShaftRef = useRef<THREE.Mesh>(null);
  const vyHeadRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    phaseRef.current = 0;
  }, [resetSignal]);

  useFrame((_, delta) => {
    if (isPlaying) {
      const clampedDelta = Math.min(delta, 0.1);
      phaseRef.current =
        (phaseRef.current + (clampedDelta * playbackSpeed) / cycleDuration) %
        1;
    }

    const t = phaseRef.current * metrics.timeOfFlight;
    const sample = sampleProjectileAt(simulation, metrics, t);

    if (projectileGroupRef.current) {
      projectileGroupRef.current.position.set(
        sample.x * metrics.worldScale,
        sample.y * metrics.worldScale,
        0
      );
    }

    if (simulation.showVelocityVectors) {
      updateImperativeArrow(
        {
          group: vGroupRef.current,
          shaft: vShaftRef.current,
          head: vHeadRef.current,
        },
        sample.vx,
        sample.vy,
        arrowScale
      );
      updateImperativeArrow(
        {
          group: vxGroupRef.current,
          shaft: vxShaftRef.current,
          head: vxHeadRef.current,
        },
        sample.vx,
        0,
        arrowScale
      );
      updateImperativeArrow(
        {
          group: vyGroupRef.current,
          shaft: vyShaftRef.current,
          head: vyHeadRef.current,
        },
        0,
        sample.vy,
        arrowScale
      );
    }
  });

  return (
    <group>
      {/* Cliff launch pedestal when initialHeight > 0 */}
      {cliffHeightWorld > 0.01 ? (
        <group>
          <mesh position={[-0.6, cliffHeightWorld / 2, 0]}>
            <boxGeometry args={[1.2, cliffHeightWorld, 1.1]} />
            <meshStandardMaterial
              color="#18181B"
              roughness={0.85}
              metalness={0.1}
            />
          </mesh>
          <mesh position={[-0.6, cliffHeightWorld, 0]}>
            <boxGeometry args={[1.22, 0.04, 1.12]} />
            <meshStandardMaterial
              color="#3F3F46"
              roughness={0.5}
              metalness={0.2}
            />
          </mesh>
        </group>
      ) : null}

      {/* Launch origin marker */}
      <mesh position={launchPos}>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={0.4}
        />
      </mesh>

      {/* Parabolic trajectory curve */}
      <Line
        points={trajectoryPoints}
        color="#38BDF8"
        lineWidth={2.5}
        transparent
        opacity={0.92}
      />

      {/* Ground range projection line */}
      <Line
        points={groundShadowPoints}
        color="#27272A"
        lineWidth={1.5}
        dashed
        dashSize={0.18}
        gapSize={0.12}
      />

      {/* Apex vertical drop line & marker */}
      <Line
        points={apexDropPoints}
        color="#F59E0B"
        lineWidth={1.2}
        dashed
        dashSize={0.14}
        gapSize={0.1}
        transparent
        opacity={0.55}
      />
      <mesh position={apexPos}>
        <octahedronGeometry args={[0.14, 0]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#F59E0B"
          emissiveIntensity={0.45}
        />
      </mesh>
      <SceneBadge3D
        position={[apexPos[0], apexPos[1] + 0.42, 0]}
        text={`APEX H = ${metrics.maxHeight.toFixed(1)}m`}
        accentColor="#F59E0B"
        textColor="#FCD34D"
        worldHeight={0.38}
      />

      {/* Landing ring & crosshair */}
      <group position={landingPos}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.22, 0.3, 32]} />
          <meshBasicMaterial
            color="#10B981"
            side={THREE.DoubleSide}
            transparent
            opacity={0.9}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.04, 0.08, 24]} />
          <meshBasicMaterial color="#10B981" side={THREE.DoubleSide} />
        </mesh>
        <SceneBadge3D
          position={[0, 0.4, 0]}
          text={`RANGE = ${metrics.horizontalRange.toFixed(1)}m`}
          accentColor="#10B981"
          textColor="#6EE7B7"
          worldHeight={0.38}
        />
      </group>

      {/* Animated projectile + imperative velocity vectors */}
      <group ref={projectileGroupRef} position={launchPos}>
        <mesh>
          <sphereGeometry args={[0.16, 24, 24]} />
          <meshStandardMaterial
            color="#E53935"
            emissive="#E53935"
            emissiveIntensity={0.55}
            roughness={0.25}
            metalness={0.2}
          />
        </mesh>

        {simulation.showVelocityVectors ? (
          <group>
            {/* Total velocity v (surgical red) */}
            <group ref={vGroupRef}>
              <mesh ref={vShaftRef}>
                <cylinderGeometry args={[0.032, 0.032, 1, 12]} />
                <meshStandardMaterial
                  color="#E53935"
                  emissive="#E53935"
                  emissiveIntensity={0.35}
                />
              </mesh>
              <mesh ref={vHeadRef}>
                <coneGeometry args={[0.09, 1, 14]} />
                <meshStandardMaterial
                  color="#E53935"
                  emissive="#E53935"
                  emissiveIntensity={0.4}
                />
              </mesh>
            </group>

            {/* Horizontal component vx (cyan) */}
            <group ref={vxGroupRef}>
              <mesh ref={vxShaftRef}>
                <cylinderGeometry args={[0.024, 0.024, 1, 10]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#38BDF8"
                  emissiveIntensity={0.3}
                />
              </mesh>
              <mesh ref={vxHeadRef}>
                <coneGeometry args={[0.072, 1, 12]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#38BDF8"
                  emissiveIntensity={0.35}
                />
              </mesh>
            </group>

            {/* Vertical component vy (emerald) */}
            <group ref={vyGroupRef}>
              <mesh ref={vyShaftRef}>
                <cylinderGeometry args={[0.024, 0.024, 1, 10]} />
                <meshStandardMaterial
                  color="#10B981"
                  emissive="#10B981"
                  emissiveIntensity={0.3}
                />
              </mesh>
              <mesh ref={vyHeadRef}>
                <coneGeometry args={[0.072, 1, 12]} />
                <meshStandardMaterial
                  color="#10B981"
                  emissive="#10B981"
                  emissiveIntensity={0.35}
                />
              </mesh>
            </group>
          </group>
        ) : null}
      </group>
    </group>
  );
}

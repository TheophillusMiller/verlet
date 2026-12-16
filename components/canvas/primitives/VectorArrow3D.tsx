"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "@/lib/dsl/schema";
import { SceneBadge3D } from "./SceneBadge3D";

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);

export function computeArrowQuaternion(dir: THREE.Vector3): THREE.Quaternion {
  const q = new THREE.Quaternion();
  if (dir.y < -0.9999) {
    q.setFromAxisAngle(X_AXIS, Math.PI);
  } else {
    q.setFromUnitVectors(UP_AXIS, dir);
  }
  return q;
}

interface VectorArrow3DProps {
  origin?: Vec3;
  direction: Vec3;
  color: string;
  radius?: number;
  headLength?: number;
  headRadius?: number;
  label?: string;
  labelPosition?: "tip" | "mid";
  maxVisualLength?: number;
}

export function VectorArrow3D({
  origin = [0, 0, 0],
  direction,
  color,
  radius = 0.045,
  headLength = 0.28,
  headRadius = 0.12,
  label,
  labelPosition = "tip",
  maxVisualLength,
}: VectorArrow3DProps) {
  const layout = useMemo(() => {
    const rawVec = new THREE.Vector3(direction[0], direction[1], direction[2]);
    const rawLength = rawVec.length();
    if (rawLength < 1e-4) {
      return null;
    }

    const visualLength =
      maxVisualLength !== undefined
        ? Math.min(rawLength, maxVisualLength)
        : rawLength;

    const unitDir = rawVec.clone().divideScalar(rawLength);
    const quaternion = computeArrowQuaternion(unitDir);

    const effectiveHeadLen = Math.min(headLength, visualLength * 0.45);
    const shaftLen = Math.max(0.001, visualLength - effectiveHeadLen);

    const tipOffset = visualLength + 0.28;
    const tipPos: Vec3 = [
      origin[0] + unitDir.x * tipOffset,
      origin[1] + unitDir.y * tipOffset,
      origin[2] + unitDir.z * tipOffset,
    ];
    const midPos: Vec3 = [
      origin[0] + unitDir.x * (visualLength * 0.55),
      origin[1] + unitDir.y * (visualLength * 0.55),
      origin[2] + unitDir.z * (visualLength * 0.55),
    ];

    return {
      quaternion,
      effectiveHeadLen,
      shaftLen,
      labelPos: labelPosition === "mid" ? midPos : tipPos,
    };
  }, [direction, headLength, labelPosition, maxVisualLength, origin]);

  if (!layout) {
    return null;
  }

  return (
    <group>
      <group position={origin} quaternion={layout.quaternion}>
        <mesh position={[0, layout.shaftLen / 2, 0]}>
          <cylinderGeometry args={[radius, radius, layout.shaftLen, 14]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.28}
            roughness={0.35}
            metalness={0.15}
          />
        </mesh>
        <mesh position={[0, layout.shaftLen + layout.effectiveHeadLen / 2, 0]}>
          <coneGeometry args={[headRadius, layout.effectiveHeadLen, 16]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.35}
            roughness={0.3}
            metalness={0.15}
          />
        </mesh>
      </group>
      {label ? (
        <SceneBadge3D
          position={layout.labelPos}
          text={label}
          accentColor={color}
          showDot
          worldHeight={0.36}
        />
      ) : null}
    </group>
  );
}

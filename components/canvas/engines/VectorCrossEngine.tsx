"use client";

import { useEffect, useMemo } from "react";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import type { Vec3, VectorCrossSimulation } from "@/lib/dsl/schema";
import { computeVectorCrossMetrics } from "@/lib/math/vectors";
import { SceneBadge3D } from "../primitives/SceneBadge3D";
import {
  VectorArrow3D,
  computeArrowQuaternion,
} from "../primitives/VectorArrow3D";

interface VectorCrossEngineProps {
  simulation: VectorCrossSimulation;
}

export function VectorCrossEngine({ simulation }: VectorCrossEngineProps) {
  const metrics = useMemo(
    () => computeVectorCrossMetrics(simulation),
    [simulation]
  );

  const parallelogramGeometry = useMemo(() => {
    if (!simulation.showParallelogram || metrics.isCollinear) {
      return null;
    }
    const [ax, ay, az] = simulation.vectorA;
    const [bx, by, bz] = simulation.vectorB;
    const abx = ax + bx;
    const aby = ay + by;
    const abz = az + bz;

    const positions = new Float32Array([
      0, 0, 0,
      ax, ay, az,
      abx, aby, abz,
      0, 0, 0,
      abx, aby, abz,
      bx, by, bz,
    ]);

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.computeVertexNormals();
    return geom;
  }, [metrics.isCollinear, simulation.showParallelogram, simulation.vectorA, simulation.vectorB]);

  useEffect(() => {
    return () => {
      parallelogramGeometry?.dispose();
    };
  }, [parallelogramGeometry]);

  const parallelogramBorders = useMemo(() => {
    const [ax, ay, az] = simulation.vectorA;
    const [bx, by, bz] = simulation.vectorB;
    const sum: Vec3 = [ax + bx, ay + by, az + bz];
    const center: Vec3 = [sum[0] * 0.5, sum[1] * 0.5, sum[2] * 0.5];
    const areaLabelPos: Vec3 = [center[0], center[1] + 0.55, center[2]];
    return {
      edgeA: [simulation.vectorA, sum] as Vec3[],
      edgeB: [simulation.vectorB, sum] as Vec3[],
      center,
      areaLabelPos,
    };
  }, [simulation.vectorA, simulation.vectorB]);

  const arcData = useMemo(() => {
    if (
      !simulation.showRightHandArc ||
      metrics.isCollinear ||
      metrics.angleDeg <= 2
    ) {
      return null;
    }

    const vA = new THREE.Vector3(...simulation.vectorA).normalize();
    const axis = new THREE.Vector3(...metrics.cross).normalize();
    const angleRad = (metrics.angleDeg * Math.PI) / 180;
    const arcRadius = Math.max(
      0.55,
      Math.min(metrics.magA, metrics.magB, 2.2) * 0.55
    );

    const segments = 32;
    const points: Vec3[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = (angleRad * i) / segments;
      const p = vA.clone().applyAxisAngle(axis, t).multiplyScalar(arcRadius);
      points.push([p.x, p.y, p.z]);
    }

    const endVec = vA
      .clone()
      .applyAxisAngle(axis, angleRad)
      .multiplyScalar(arcRadius);
    const tangent = axis.clone().cross(endVec).normalize();
    const coneQuat = computeArrowQuaternion(tangent);

    const midVec = vA
      .clone()
      .applyAxisAngle(axis, angleRad * 0.5)
      .multiplyScalar(arcRadius + 0.3);

    return {
      points,
      conePos: [endVec.x, endVec.y, endVec.z] as Vec3,
      coneQuat,
      labelPos: [midVec.x, midVec.y - 0.12, midVec.z] as Vec3,
    };
  }, [
    metrics.angleDeg,
    metrics.cross,
    metrics.isCollinear,
    metrics.magA,
    metrics.magB,
    simulation.showRightHandArc,
    simulation.vectorA,
  ]);

  const orthoCornerPoints = useMemo(() => {
    if (metrics.isCollinear) return null;
    const uA = new THREE.Vector3(...simulation.vectorA).normalize().multiplyScalar(0.38);
    const uN = new THREE.Vector3(...metrics.cross).normalize().multiplyScalar(0.38);
    const p1: Vec3 = [uA.x, uA.y, uA.z];
    const p2: Vec3 = [uA.x + uN.x, uA.y + uN.y, uA.z + uN.z];
    const p3: Vec3 = [uN.x, uN.y, uN.z];
    return [p1, p2, p3];
  }, [metrics.cross, metrics.isCollinear, simulation.vectorA]);

  const crossLabel = `A×B (${metrics.cross[0].toFixed(1)}, ${metrics.cross[1].toFixed(1)}, ${metrics.cross[2].toFixed(1)})`;

  return (
    <group>
      {/* Origin sphere */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshStandardMaterial color="#E4E4E7" />
      </mesh>

      {/* Vector A (cyan) */}
      <VectorArrow3D
        direction={simulation.vectorA}
        color="#38BDF8"
        label={`A (${simulation.vectorA.map((n) => n.toFixed(1)).join(", ")})`}
      />

      {/* Vector B (amber) */}
      <VectorArrow3D
        direction={simulation.vectorB}
        color="#F59E0B"
        label={`B (${simulation.vectorB.map((n) => n.toFixed(1)).join(", ")})`}
      />

      {/* Cross product A × B (surgical red) */}
      {!metrics.isCollinear ? (
        <VectorArrow3D
          direction={metrics.cross}
          color="#E53935"
          radius={0.055}
          headLength={0.34}
          headRadius={0.14}
          maxVisualLength={10}
          label={crossLabel}
        />
      ) : null}

      {/* Orthogonal right-angle marker between A and A × B */}
      {orthoCornerPoints ? (
        <Line
          points={orthoCornerPoints}
          color="#E53935"
          lineWidth={1.3}
          transparent
          opacity={0.7}
        />
      ) : null}

      {/* Shaded parallelogram spanned by A and B */}
      {parallelogramGeometry ? (
        <group>
          <mesh geometry={parallelogramGeometry}>
            <meshStandardMaterial
              color="#10B981"
              emissive="#10B981"
              emissiveIntensity={0.15}
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <Line
            points={parallelogramBorders.edgeA}
            color="#10B981"
            lineWidth={1.25}
            dashed
            dashSize={0.16}
            gapSize={0.1}
            transparent
            opacity={0.7}
          />
          <Line
            points={parallelogramBorders.edgeB}
            color="#10B981"
            lineWidth={1.25}
            dashed
            dashSize={0.16}
            gapSize={0.1}
            transparent
            opacity={0.7}
          />
          <SceneBadge3D
            position={parallelogramBorders.areaLabelPos}
            text={`AREA = ${metrics.magCross.toFixed(2)}`}
            accentColor="#10B981"
            textColor="#6EE7B7"
            worldHeight={0.36}
          />
        </group>
      ) : null}

      {/* Right-hand rule sweep arc */}
      {arcData ? (
        <group>
          <Line points={arcData.points} color="#10B981" lineWidth={2.2} />
          <mesh position={arcData.conePos} quaternion={arcData.coneQuat}>
            <coneGeometry args={[0.075, 0.2, 14]} />
            <meshStandardMaterial
              color="#10B981"
              emissive="#10B981"
              emissiveIntensity={0.4}
            />
          </mesh>
          <SceneBadge3D
            position={arcData.labelPos}
            text={`θ = ${metrics.angleDeg.toFixed(1)}°`}
            accentColor="#10B981"
            textColor="#6EE7B7"
            worldHeight={0.36}
          />
        </group>
      ) : null}
    </group>
  );
}

"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { SurfaceGraphSimulation, Vec3 } from "@/lib/dsl/schema";
import { computeSurfaceMetrics, evaluateSurface } from "@/lib/math/surfaces";
import { SceneBadge3D } from "../primitives/SceneBadge3D";
import { VectorArrow3D } from "../primitives/VectorArrow3D";

interface SurfaceGraphEngineProps {
  simulation: SurfaceGraphSimulation;
}

const COLOR_STOPS = [
  new THREE.Color("#1E3A8A"), // deep blue (trough)
  new THREE.Color("#38BDF8"), // cyan
  new THREE.Color("#F59E0B"), // amber
  new THREE.Color("#E53935"), // surgical red (peak)
];

function sampleHeightColor(t: number, target: THREE.Color) {
  const clamped = Math.min(1, Math.max(0, t));
  const scaled = clamped * (COLOR_STOPS.length - 1);
  const idx = Math.min(COLOR_STOPS.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  target.copy(COLOR_STOPS[idx]).lerp(COLOR_STOPS[idx + 1], frac);
}

export function SurfaceGraphEngine({ simulation }: SurfaceGraphEngineProps) {
  const metrics = useMemo(
    () => computeSurfaceMetrics(simulation),
    [simulation]
  );

  const geometry = useMemo(() => {
    const segs = 72;
    const vertsPerSide = segs + 1;
    const totalVerts = vertsPerSide * vertsPerSide;

    const positions = new Float32Array(totalVerts * 3);
    const colors = new Float32Array(totalVerts * 3);
    const indices: number[] = [];

    const minY = metrics.minY;
    const spanY = Math.max(metrics.maxY - minY, 1e-4);
    const tempColor = new THREE.Color();

    let ptr = 0;
    for (let iz = 0; iz <= segs; iz++) {
      const mathZ = -simulation.domain + (2 * simulation.domain * iz) / segs;
      for (let ix = 0; ix <= segs; ix++) {
        const mathX = -simulation.domain + (2 * simulation.domain * ix) / segs;
        const { y } = evaluateSurface(
          simulation.presetEquation,
          mathX,
          mathZ,
          simulation.amplitude,
          simulation.frequency
        );

        positions[ptr * 3] = mathX * metrics.xyScale;
        positions[ptr * 3 + 1] = y * metrics.yScale;
        positions[ptr * 3 + 2] = mathZ * metrics.xyScale;

        sampleHeightColor((y - minY) / spanY, tempColor);
        colors[ptr * 3] = tempColor.r;
        colors[ptr * 3 + 1] = tempColor.g;
        colors[ptr * 3 + 2] = tempColor.b;
        ptr++;
      }
    }

    for (let iz = 0; iz < segs; iz++) {
      for (let ix = 0; ix < segs; ix++) {
        const a = iz * vertsPerSide + ix;
        const b = a + 1;
        const c = a + vertsPerSide;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }, [
    metrics.maxY,
    metrics.minY,
    metrics.xyScale,
    metrics.yScale,
    simulation.amplitude,
    simulation.domain,
    simulation.frequency,
    simulation.presetEquation,
  ]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const gradientVisual = useMemo(() => {
    if (!simulation.showGradientVector) return null;

    const origin: Vec3 = [
      metrics.sampleX * metrics.xyScale,
      metrics.sampleY * metrics.yScale,
      metrics.sampleZ * metrics.xyScale,
    ];

    const rawTangent = new THREE.Vector3(
      metrics.gradX * metrics.xyScale,
      (metrics.gradX * metrics.gradX + metrics.gradZ * metrics.gradZ) *
        metrics.yScale,
      metrics.gradZ * metrics.xyScale
    );
    const tangentLen = rawTangent.length();
    const tangentDir: Vec3 =
      tangentLen > 1e-4
        ? (() => {
            const scaled = rawTangent
              .clone()
              .normalize()
              .multiplyScalar(Math.min(2.1, Math.max(0.8, tangentLen * 0.45)));
            return [scaled.x, scaled.y, scaled.z];
          })()
        : [0, 0, 0];

    const rawHoriz = new THREE.Vector3(
      metrics.gradX * metrics.xyScale,
      0,
      metrics.gradZ * metrics.xyScale
    );
    const horizLen = rawHoriz.length();
    const horizDir: Vec3 =
      horizLen > 1e-4
        ? (() => {
            const scaled = rawHoriz
              .clone()
              .normalize()
              .multiplyScalar(Math.min(1.8, Math.max(0.7, horizLen * 0.45)));
            return [scaled.x, scaled.y, scaled.z];
          })()
        : [0, 0, 0];

    return {
      origin,
      tangentDir,
      horizDir,
    };
  }, [metrics, simulation.showGradientVector]);

  return (
    <group>
      {/* Shaded height-mapped surface */}
      <mesh geometry={geometry}>
        <meshStandardMaterial
          vertexColors
          side={THREE.DoubleSide}
          roughness={0.48}
          metalness={0.08}
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Crisp wireframe topology overlay */}
      {simulation.showWireframe ? (
        <mesh geometry={geometry}>
          <meshBasicMaterial
            color="#E4E4E7"
            wireframe
            transparent
            opacity={0.14}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      ) : null}

      {/* Sample point + steepest-ascent gradient vector */}
      {gradientVisual ? (
        <group>
          <mesh position={gradientVisual.origin}>
            <sphereGeometry args={[0.11, 18, 18]} />
            <meshStandardMaterial
              color="#F59E0B"
              emissive="#F59E0B"
              emissiveIntensity={0.5}
            />
          </mesh>

          <VectorArrow3D
            origin={gradientVisual.origin}
            direction={gradientVisual.tangentDir}
            color="#E53935"
            radius={0.04}
            headLength={0.24}
            headRadius={0.1}
            label={`∇f = (${metrics.gradX.toFixed(2)}, ${metrics.gradZ.toFixed(2)})`}
          />

          <VectorArrow3D
            origin={gradientVisual.origin}
            direction={gradientVisual.horizDir}
            color="#38BDF8"
            radius={0.025}
            headLength={0.18}
            headRadius={0.07}
          />

          <SceneBadge3D
            position={[
              gradientVisual.origin[0],
              gradientVisual.origin[1] - 0.35,
              gradientVisual.origin[2],
            ]}
            text={`|∇f| = ${metrics.gradMag.toFixed(2)}`}
            accentColor="#F59E0B"
            textColor="#FCD34D"
            worldHeight={0.36}
          />
        </group>
      ) : null}
    </group>
  );
}

"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "@/lib/dsl/schema";

interface SceneBadge3DProps {
  position: Vec3;
  text: string;
  accentColor?: string;
  textColor?: string;
  showDot?: boolean;
  worldHeight?: number;
  minimal?: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function SceneBadge3D({
  position,
  text,
  accentColor = "#3F3F46",
  textColor = "#F4F4F5",
  showDot = false,
  worldHeight = 0.36,
  minimal = false,
}: SceneBadge3DProps) {
  const { texture, aspect } = useMemo(() => {
    if (typeof document === "undefined") {
      return { texture: null, aspect: 1 };
    }

    const fontSize = 44;
    const fontFamily =
      '600 44px "JetBrains Mono", "Cascadia Code", ui-monospace, Consolas, monospace';

    const measureCanvas = document.createElement("canvas");
    const mCtx = measureCanvas.getContext("2d");
    if (!mCtx) {
      return { texture: null, aspect: 1 };
    }
    mCtx.font = fontFamily;
    const metrics = mCtx.measureText(text);
    const textWidth = Math.ceil(metrics.width);

    const padX = minimal ? 14 : 26;
    const padY = minimal ? 10 : 18;
    const dotRadius = 9;
    const dotSpace = showDot && !minimal ? dotRadius * 2 + 16 : 0;

    const width = Math.max(48, textWidth + padX * 2 + dotSpace);
    const height = Math.max(40, fontSize + padY * 2);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { texture: null, aspect: 1 };
    }

    ctx.clearRect(0, 0, width, height);

    if (!minimal) {
      const inset = 2;
      drawRoundedRect(
        ctx,
        inset,
        inset,
        width - inset * 2,
        height - inset * 2,
        14
      );
      ctx.fillStyle = "rgba(9, 9, 11, 0.92)";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = accentColor;
      ctx.stroke();

      if (showDot) {
        const cx = padX + dotRadius;
        const cy = height / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, dotRadius, 0, Math.PI * 2);
        ctx.fillStyle = accentColor;
        ctx.fill();
      }
    }

    ctx.font = fontFamily;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = textColor;
    ctx.fillText(text, padX + dotSpace, height / 2 + 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;

    return {
      texture: tex,
      aspect: width / height,
    };
  }, [accentColor, minimal, showDot, text, textColor]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  if (!texture) return null;

  const scaledHeight = worldHeight * 0.8;
  const scaledWidth = scaledHeight * aspect;

  return (
    <sprite
      position={position}
      scale={[scaledWidth, scaledHeight, 1]}
      renderOrder={20}
    >
      <spriteMaterial
        map={texture}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </sprite>
  );
}

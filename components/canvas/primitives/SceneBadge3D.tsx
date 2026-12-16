"use client";

import { CanvasBadge, type CanvasBadgeProps } from "r3f-canvas-badge";
import type { Vec3 } from "@/lib/dsl/schema";

export interface SceneBadge3DProps {
  position: Vec3;
  text: string;
  accentColor?: string;
  textColor?: string;
  showDot?: boolean;
  worldHeight?: number;
  minimal?: boolean;
}

const VERLET_BADGE_FONT =
  '"JetBrains Mono", "Cascadia Code", ui-monospace, Consolas, monospace';

/**
 * Thin Verlet-themed wrapper around `r3f-canvas-badge`'s `<CanvasBadge />`,
 * preserving Verlet's dark zinc-950 monospace pill styling and coordinate-axis
 * minimal label sizing without any DOM overlays.
 */
export function SceneBadge3D({
  position,
  text,
  accentColor = "#3F3F46",
  textColor = "#F4F4F5",
  showDot = false,
  worldHeight = 0.36,
  minimal = false,
}: SceneBadge3DProps) {
  return (
    <CanvasBadge
      position={position}
      text={text}
      color={textColor}
      backgroundColor={minimal ? "transparent" : "rgba(9, 9, 11, 0.92)"}
      borderColor={minimal ? "transparent" : accentColor}
      borderWidth={minimal ? 0 : 2}
      borderRadius={9}
      dotColor={showDot && !minimal ? accentColor : undefined}
      fontFamily={VERLET_BADGE_FONT}
      fontSize={28}
      fontWeight={600}
      paddingX={minimal ? 9 : 16}
      paddingY={minimal ? 4 : 7}
      scale={worldHeight * 0.8}
      renderOrder={20}
      depthTest={false}
      depthWrite={false}
    />
  );
}

export { CanvasBadge, type CanvasBadgeProps };

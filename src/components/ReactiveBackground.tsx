"use client";

import { useEffect } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import type { AppStep } from "@/lib/types";

interface ReactiveBackgroundProps {
  step: AppStep;
  isRecording: boolean;
}

const STEP_ORBS: Record<
  AppStep,
  { primary: string; secondary: string; scale: number }
> = {
  language: {
    primary: "rgba(30, 64, 175, 0.14)",
    secondary: "rgba(217, 119, 6, 0.10)",
    scale: 1,
  },
  speak: {
    primary: "rgba(29, 78, 216, 0.16)",
    secondary: "rgba(14, 116, 144, 0.10)",
    scale: 1.04,
  },
  understanding: {
    primary: "rgba(30, 64, 175, 0.22)",
    secondary: "rgba(217, 119, 6, 0.14)",
    scale: 1.12,
  },
  clarify: {
    primary: "rgba(217, 119, 6, 0.16)",
    secondary: "rgba(30, 64, 175, 0.12)",
    scale: 1.05,
  },
  confirm: {
    primary: "rgba(30, 64, 175, 0.14)",
    secondary: "rgba(5, 150, 105, 0.10)",
    scale: 1,
  },
  letter: {
    primary: "rgba(5, 150, 105, 0.15)",
    secondary: "rgba(30, 64, 175, 0.12)",
    scale: 1.03,
  },
  emergency: {
    primary: "rgba(185, 28, 28, 0.18)",
    secondary: "rgba(217, 119, 6, 0.14)",
    scale: 1.1,
  },
  off_topic: {
    primary: "rgba(217, 119, 6, 0.16)",
    secondary: "rgba(100, 116, 139, 0.10)",
    scale: 1,
  },
};

export function ReactiveBackground({
  step,
  isRecording,
}: ReactiveBackgroundProps) {
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 45, damping: 20 });
  const smoothY = useSpring(pointerY, { stiffness: 45, damping: 20 });

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 48;
      const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 48;
      pointerX.set(nx);
      pointerY.set(ny);
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, [pointerX, pointerY]);

  const palette = isRecording
    ? {
        primary: "rgba(185, 28, 28, 0.20)",
        secondary: "rgba(30, 64, 175, 0.12)",
        scale: 1.16,
      }
    : STEP_ORBS[step];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(rgba(15, 23, 42, 0.06) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <motion.div
        style={{ x: smoothX, y: smoothY }}
        animate={{
          scale: isRecording ? [1.08, 1.18, 1.08] : palette.scale,
          backgroundColor: palette.primary,
        }}
        transition={{
          scale: isRecording
            ? { duration: 1.8, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
          backgroundColor: { duration: 0.45 },
        }}
        className="absolute -top-28 -left-24 w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] rounded-full blur-3xl will-change-transform"
      />

      <motion.div
        animate={{
          scale: step === "understanding" ? [1, 1.12, 1] : 1,
          backgroundColor: palette.secondary,
        }}
        transition={{
          scale:
            step === "understanding"
              ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
              : { duration: 0.6 },
          backgroundColor: { duration: 0.45 },
        }}
        className="absolute -bottom-32 -right-24 w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] rounded-full blur-3xl will-change-transform"
      />
    </div>
  );
}

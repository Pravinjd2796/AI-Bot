"use client";

import { useRef, useEffect, useState, useCallback } from "react";

interface DogAvatarProps {
  state?: "idle" | "listening" | "thinking" | "speaking";
  amplitude?: number;
}

export function DogAvatar({ state = "idle", amplitude = 0 }: DogAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef    = useRef<HTMLImageElement | null>(null);
  const rafRef    = useRef<number>(0);
  const stateRef  = useRef(state);
  const ampRef    = useRef(amplitude);
  const timeRef   = useRef(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => { stateRef.current = state; },     [state]);
  useEffect(() => { ampRef.current   = amplitude; }, [amplitude]);

  // Load image once
  useEffect(() => {
    const img = new Image();
    img.src = "/buddy-dog.jpg";
    img.onload = () => { imgRef.current = img; setLoaded(true); };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img    = imgRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const CW = canvas.width;
    const CH = canvas.height;
    timeRef.current += 0.016;
    const t   = timeRef.current;
    const st  = stateRef.current;
    const amp = ampRef.current;

    ctx.clearRect(0, 0, CW, CH);

    // ── Draw dog photo with per-state body animation ──────────────────────
    const scale = Math.min(CW / img.width, CH / img.height);
    const sw = img.width  * scale;
    const sh = img.height * scale;
    const sx = (CW - sw) / 2;
    const sy = (CH - sh) / 2;

    const cx = sx + sw / 2;
    const cy = sy + sh / 2;

    ctx.save();
    ctx.translate(cx, cy);

    if (st === "idle") {
      // Gentle float — slow sine breath
      ctx.translate(0, Math.sin(t * 0.9) * 3);

    } else if (st === "listening") {
      // Lean forward + ear-perk wiggle
      ctx.rotate(Math.sin(t * 1.4) * 0.025);
      ctx.translate(0, -2 + Math.sin(t * 2.0) * 1.5);

    } else if (st === "thinking") {
      // Curious head tilt, slow
      ctx.rotate(Math.sin(t * 1.0) * 0.055);
      ctx.translate(Math.sin(t * 0.7) * 1.5, 0);

    } else if (st === "speaking") {
      // Energetic full-body bounce driven by audio amplitude
      const bounce = Math.sin(t * 6.0) * (3 + amp * 12);
      const nod    = Math.sin(t * 5.5) * (0.02 + amp * 0.06);
      const squish = 1 + Math.abs(Math.sin(t * 6.0)) * amp * 0.04;

      ctx.scale(1 / squish, squish);   // squash-and-stretch
      ctx.rotate(nod);
      ctx.translate(0, bounce);
    }

    ctx.translate(-cx, -cy);
    ctx.drawImage(img, sx, sy, sw, sh);
    ctx.restore();

    // ── State glow overlay (no mouth drawn) ───────────────────────────────
    if (st !== "idle") {
      const glowColor =
        st === "listening" ? "rgba(59,130,246,"  :   // blue
        st === "thinking"  ? "rgba(245,158,11,"  :   // amber
                             "rgba(74,222,128,";     // green

      const pulse = 0.07 + Math.abs(Math.sin(t * 2.5)) * 0.09;
      const grd = ctx.createRadialGradient(
        cx, sy + sh * 0.28, sw * 0.02,
        cx, sy + sh * 0.28, sw * 0.48,
      );
      grd.addColorStop(0,   glowColor + (pulse * 1.6).toFixed(2) + ")");
      grd.addColorStop(0.5, glowColor + (pulse * 0.5).toFixed(2) + ")");
      grd.addColorStop(1,   glowColor + "0)");

      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.ellipse(cx, sy + sh * 0.28, sw * 0.46, sh * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }, []);

  // Animation loop
  useEffect(() => {
    if (!loaded) return;
    const loop = () => { draw(); rafRef.current = requestAnimationFrame(loop); };
    loop();
    return () => cancelAnimationFrame(rafRef.current);
  }, [loaded, draw]);

  const ringColor =
    state === "listening" ? "ring-blue-400"  :
    state === "thinking"  ? "ring-amber-400" :
    state === "speaking"  ? "ring-green-400" : "";

  return (
    <div className="flex flex-col items-center gap-3">
      <div className={`relative rounded-2xl overflow-hidden shadow-2xl transition-all duration-300 ${
        state !== "idle" ? `ring-4 ring-offset-2 ${ringColor}` : ""
      }`}>
        {loaded ? (
          <canvas
            ref={canvasRef}
            width={640}
            height={462}
            style={{
              display: "block",
              maxWidth: "100%",
              filter: state === "speaking"
                ? "brightness(1.07) drop-shadow(0 0 12px rgba(74,222,128,0.4))"
                : "brightness(1.0)",
              transition: "filter 0.3s ease",
            }}
          />
        ) : (
          <div className="w-[640px] h-[462px] flex items-center justify-center bg-black rounded-2xl text-7xl animate-bounce">
            🐕
          </div>
        )}
      </div>

      {state !== "idle" && (
        <span className={`px-4 py-1.5 rounded-full text-sm font-semibold text-white shadow-md ${
          state === "listening" ? "bg-blue-500"  :
          state === "thinking"  ? "bg-amber-500" : "bg-green-500"
        }`}>
          {state === "listening" && "🎤 Listening…"}
          {state === "thinking"  && "💭 Thinking…"}
          {state === "speaking"  && "🗣️ Speaking…"}
        </span>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

export function SolvevareIntro() {
  const [phase, setPhase] = useState<"idle" | "in" | "out" | "done">("idle");
  const [curtainUp, setCurtainUp] = useState(false);

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setPhase("in"), 80),
      window.setTimeout(() => setPhase("out"), 1800),
      window.setTimeout(() => setCurtainUp(true), 1900),
      window.setTimeout(() => setPhase("done"), 4200),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  if (phase === "done") return null;

  const letters = "SOLVEVARE".split("");

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none" aria-hidden="true">
      <div
        className="absolute inset-x-0 top-0"
        style={{
          bottom: curtainUp ? "100%" : "0%",
          transition: curtainUp ? "bottom 1.3s cubic-bezier(0.76, 0, 0.24, 1)" : "none",
          background: "#f5f4f0",
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex" style={{ gap: "0.04em" }}>
          {letters.map((letter, index) => {
            const idle = phase === "idle";
            const incoming = phase === "in";
            const opacity = idle ? 0 : incoming ? 1 : 0;
            const blur = idle ? 36 : incoming ? 0 : 24;
            const translateY = idle ? 48 : incoming ? 0 : -20;
            return (
              <span
                key={`${letter}-${index}`}
                className="font-light leading-none text-[#111111]"
                style={{
                  fontSize: "clamp(36px, 7vw, 96px)",
                  letterSpacing: "0.03em",
                  opacity,
                  filter: `blur(${blur}px)`,
                  transform: `translateY(${translateY}px)`,
                  transition: incoming
                    ? `opacity 700ms cubic-bezier(0.16,1,0.3,1) ${index * 90}ms,
                      filter 700ms cubic-bezier(0.16,1,0.3,1) ${index * 90}ms,
                      transform 700ms cubic-bezier(0.16,1,0.3,1) ${index * 90}ms`
                    : `opacity 450ms cubic-bezier(0.4,0,1,1) ${index * 55}ms,
                      filter 450ms cubic-bezier(0.4,0,1,1) ${index * 55}ms,
                      transform 450ms cubic-bezier(0.4,0,1,1) ${index * 55}ms`,
                  willChange: "opacity, filter, transform",
                }}
              >
                {letter}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

type IntroPhase = "idle" | "entering" | "leaving" | "words" | "revealing" | "done";

const INTRO_WORDS = ["How", "can", "Solvevare", "help", "you?"];

export function SolvevareIntro() {
  const [phase, setPhase] = useState<IntroPhase>("idle");
  const timers = useRef<number[]>([]);

  const finishIntro = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    document.documentElement.dataset.homeIntro = "complete";
    setPhase("done");
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.dataset.homeIntro = "complete";
      return;
    }

    root.dataset.homeIntro = "active";
    timers.current = [
      window.setTimeout(() => setPhase("entering"), 80),
      window.setTimeout(() => setPhase("leaving"), 2700),
      window.setTimeout(() => setPhase("words"), 3350),
      window.setTimeout(() => setPhase("revealing"), 4650),
      window.setTimeout(finishIntro, 5550),
    ];

    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current = [];
      if (root.dataset.homeIntro === "active") delete root.dataset.homeIntro;
    };
  }, [finishIntro]);

  if (phase === "done") return null;

  const isLeaving = phase === "leaving" || phase === "words" || phase === "revealing";
  const isRevealing = phase === "revealing";

  return (
    <div
      className={`solvevare-intro${phase === "entering" ? " is-entering" : ""}${isLeaving ? " is-leaving" : ""}${isRevealing ? " is-revealing" : ""}`}
    >
      <div className="solvevare-intro-scene" aria-hidden="true">
        <div className="solvevare-intro-perspective">
          <div className="solvevare-intro-logo">
            <Image src="/images/solvevare-intro-logo.png" width={1200} height={632} alt="" preload />
            <span className="solvevare-intro-logo-mask">
              <span className="solvevare-intro-sheen" />
            </span>
          </div>
        </div>
      </div>

      <div className={`solvevare-intro-phrase${phase === "words" ? " is-visible" : ""}`} aria-hidden="true">
        {INTRO_WORDS.map((word, index) => (
          <span key={word} style={{ transitionDelay: `${index * 85}ms` }}>
            {word}
          </span>
        ))}
      </div>

      <button className="solvevare-intro-skip" type="button" onClick={finishIntro}>
        Skip intro
      </button>
    </div>
  );
}

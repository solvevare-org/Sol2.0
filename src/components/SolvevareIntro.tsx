"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { HOME_INTRO_SEEN_KEY } from "@/lib/home-intro";

const INTRO_WORDS = ["How", "can", "Solvevare", "help", "you?"];
const EXPO = "cubic-bezier(.16,1,.3,1)";

export function SolvevareIntro() {
  const [done, setDone] = useState(false);
  const started = useRef(false);
  const introRef = useRef<HTMLDivElement>(null);
  const backgroundRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLSpanElement>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const animations = useRef<Animation[]>([]);
  const timers = useRef<number[]>([]);

  const finishIntro = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    animations.current.forEach((animation) => animation.cancel());
    animations.current = [];
    document.documentElement.dataset.homeIntroSeen = "true";
    document.documentElement.dataset.homeIntro = "complete";
    setDone(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.dataset.homeIntro = "complete";
      return;
    }

    if (!started.current) {
      let hasSeenIntro = root.dataset.homeIntroSeen === "true";
      if (!hasSeenIntro) {
        try {
          hasSeenIntro = window.localStorage.getItem(HOME_INTRO_SEEN_KEY) === "true";
        } catch (error) {
          console.warn("Could not read the saved homepage intro state.", error);
        }
      }

      if (hasSeenIntro) {
        root.dataset.homeIntroSeen = "true";
        root.dataset.homeIntro = "complete";
        return;
      }

      started.current = true;
      try {
        window.localStorage.setItem(HOME_INTRO_SEEN_KEY, "true");
      } catch (error) {
        console.warn("Could not save the homepage intro state.", error);
      }
    }

    root.dataset.homeIntro = "active";
    const play = (
      element: Element | null,
      keyframes: Keyframe[],
      options: KeyframeAnimationOptions,
    ) => {
      if (element) {
        animations.current.push(element.animate(keyframes, { fill: "both", ...options }));
      }
    };

    const logo = logoRef.current;
    const logoImage = logo?.querySelector("img") ?? null;
    const sheen = logo?.querySelector(".solvevare-intro-sheen") ?? null;

    play(
      logo,
      [
        { opacity: 0, transform: "translateY(70px) rotateX(34deg) scale(0.84)", filter: "blur(10px)" },
        { opacity: 1, transform: "translateY(0) rotateX(0) scale(1)", filter: "blur(0)" },
      ],
      { delay: 120, duration: 1000, easing: EXPO },
    );
    play(
      sheen,
      [{ transform: "translateX(0%) rotate(12deg)" }, { transform: "translateX(520%) rotate(12deg)" }],
      { delay: 1000, duration: 1150, easing: "cubic-bezier(.4,0,.2,1)" },
    );
    play(
      logoImage,
      [{ filter: "brightness(0.3)" }, { filter: "brightness(1)" }],
      { delay: 260, duration: 1100, easing: "cubic-bezier(.4,0,.2,1)" },
    );
    play(
      logo,
      [{ transform: "scale(1)" }, { transform: "scale(1.045)", offset: 0.45 }, { transform: "scale(1)" }],
      { delay: 2150, duration: 520, easing: "cubic-bezier(.34,1.56,.64,1)" },
    );
    play(
      logoImage,
      [
        { filter: "brightness(1) drop-shadow(0 0 0px rgba(255,255,255,0))" },
        { filter: "brightness(1) drop-shadow(0 0 26px rgba(255,255,255,0.6))", offset: 0.4 },
        { filter: "brightness(1) drop-shadow(0 0 0px rgba(255,255,255,0))" },
      ],
      { delay: 2150, duration: 800, easing: "ease-in-out" },
    );
    play(
      logo,
      [
        { opacity: 1, transform: "translateY(0) rotateX(0) scale(1)" },
        { opacity: 1, transform: "translateY(40px) rotateX(-30deg) scale(0.86)", offset: 0.45 },
        { opacity: 0, transform: "translateY(160px) rotateX(-64deg) scale(0.7)" },
      ],
      { delay: 2700, duration: 780, easing: "cubic-bezier(.65,0,.35,1)" },
    );

    wordRefs.current.forEach((word, index) => {
      play(
        word,
        [
          { opacity: 0, transform: "translateY(26px)", filter: "blur(14px)" },
          { opacity: 1, transform: "translateY(0)", filter: "blur(0)" },
        ],
        { delay: 3350 + index * 85, duration: 850, easing: EXPO },
      );
    });

    const revealPage = () => {
      root.dataset.homeIntro = "revealing";
      introRef.current?.style.setProperty("pointer-events", "none");

      play(backgroundRef.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: "ease" });

      const question = questionRef.current;
      const target = document.querySelector(".solvevare-chat-morph-target");
      if (question && target) {
        const questionRect = question.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const scale = questionRect.height ? targetRect.height / questionRect.height : 0.27;
        const x = targetRect.left - questionRect.left;
        const y = targetRect.top - questionRect.top;
        play(
          question,
          [
            { transform: "translate(0px, 0px) scale(1)", color: "#F5F5F7" },
            { transform: `translate(${x}px, ${y}px) scale(${scale})`, color: "#1D1D1F" },
          ],
          { duration: 950, easing: "cubic-bezier(.32,.72,0,1)" },
        );
        play(question, [{ opacity: 1 }, { opacity: 0 }], { delay: 900, duration: 160, easing: "linear" });
      }

      play(
        document.querySelector(".agentic-nav-shell"),
        [
          { opacity: 0, transform: "translateX(-50%) translateY(-10px)" },
          { opacity: 1, transform: "translateX(-50%) translateY(0)" },
        ],
        { delay: 150, duration: 900, easing: EXPO },
      );
      play(
        document.querySelector(".home-hero-copy"),
        [
          { opacity: 0, transform: "translateY(26px) scale(0.985)", filter: "blur(10px)" },
          { opacity: 1, transform: "translateY(0) scale(1)", filter: "blur(0)" },
        ],
        { delay: 200, duration: 1000, easing: EXPO },
      );
      play(
        document.querySelector(".solvevare-chat-launch"),
        [
          { opacity: 0, transform: "translateY(30px) scale(0.9)" },
          { opacity: 1, transform: "translateY(0) scale(1)" },
        ],
        { delay: 250, duration: 820, easing: EXPO },
      );
      play(
        document.querySelector(".solvevare-chat-caption"),
        [{ opacity: 0 }, { opacity: 1 }],
        { delay: 650, duration: 600, easing: "ease" },
      );
      play(
        target,
        [{ opacity: 0 }, { opacity: 1 }],
        { delay: 880, duration: 180, easing: "linear" },
      );
      play(
        target,
        [
          { opacity: 1, transform: "translateY(0)", filter: "blur(0)" },
          { opacity: 0, transform: "translateY(-10px)", filter: "blur(4px)" },
        ],
        { delay: 1700, duration: 450, easing: "cubic-bezier(.32,.72,0,1)" },
      );
      play(
        document.querySelector(".solvevare-chat-prompt"),
        [{ opacity: 0 }, { opacity: 1 }],
        { delay: 1700, duration: 450, easing: "cubic-bezier(.32,.72,0,1)" },
      );
    };

    timers.current = [
      window.setTimeout(revealPage, 4650),
      window.setTimeout(finishIntro, 7000),
    ];

    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      animations.current.forEach((animation) => animation.cancel());
      animations.current = [];
      if (root.dataset.homeIntro !== undefined) delete root.dataset.homeIntro;
    };
  }, [finishIntro]);

  if (done) return null;

  return (
    <div className="solvevare-intro" ref={introRef}>
      <div className="solvevare-intro-background" ref={backgroundRef} />
      <div className="solvevare-intro-scene" aria-hidden="true">
        <div className="solvevare-intro-perspective">
          <div className="solvevare-intro-logo" ref={logoRef}>
            <Image src="/images/solvevare-intro-logo.png" width={1200} height={632} alt="" preload />
            <span className="solvevare-intro-logo-mask">
              <span className="solvevare-intro-sheen" />
            </span>
          </div>
        </div>
      </div>

      <div className="solvevare-intro-phrase" aria-hidden="true">
        <span className="solvevare-intro-question" ref={questionRef}>
          {INTRO_WORDS.map((word, index) => (
            <span
              key={word}
              style={{ marginRight: index < INTRO_WORDS.length - 1 ? "0.25em" : undefined }}
              ref={(element) => {
                wordRefs.current[index] = element;
              }}
            >
              {word}
            </span>
          ))}
        </span>
      </div>

      <button className="solvevare-intro-skip" type="button" onClick={finishIntro}>
        Skip intro
      </button>
    </div>
  );
}

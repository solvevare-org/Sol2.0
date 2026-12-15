"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

export function BentoCard({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      { threshold: 0.1 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mouse-x", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--mouse-y", `${event.clientY - rect.top}px`);
  };

  return (
    <div
      ref={ref}
      className={`agentic-bento group ${className}`}
      data-revealed={inView}
      style={{
        opacity: inView ? 1 : 0,
        transition: `opacity 700ms ease ${delay}ms, transform 700ms cubic-bezier(.16,1,.3,1) ${delay}ms, border-color 300ms ease, background 300ms ease, box-shadow 300ms ease`,
      }}
      onMouseMove={handleMouseMove}
    >
      <div className="agentic-bento-glow" />
      {children}
    </div>
  );
}

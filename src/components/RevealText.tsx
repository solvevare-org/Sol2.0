"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3" | "p";
  stagger?: number;
  duration?: number;
};

export function RevealText({
  children,
  className = "",
  as: Tag = "h2",
  stagger = 80,
  duration = 700,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (typeof children !== "string") {
    return (
      <Tag className={className}>
        {children}
      </Tag>
    );
  }

  const words = children.split(/(\n)/g).flatMap((part, partIndex) => {
    if (part === "\n") return [{ word: "\n", key: `br-${partIndex}` }];
    return part.split(" ").filter(Boolean).map((word, wordIndex) => ({
      word: wordIndex < part.split(" ").filter(Boolean).length - 1 ? `${word}\u00A0` : word,
      key: `${partIndex}-${wordIndex}-${word}`,
    }));
  });

  return (
    <div ref={ref} style={{ display: "block", overflow: "hidden" }}>
      <Tag className={className}>
        {words.map((item, itemIndex) => {
        if (item.word === "\n") return <br key={item.key} />;
        const delay = itemIndex * stagger;
        return (
          <span
            key={item.key}
            className="inline-block"
            style={{
              opacity: visible ? 1 : 0,
              filter: visible ? "blur(0px)" : "blur(8px)",
              transform: visible ? "translateY(0)" : "translateY(12px)",
              transition: `opacity ${duration}ms cubic-bezier(0.16,1,0.3,1) ${delay}ms,
                filter ${duration}ms cubic-bezier(0.16,1,0.3,1) ${delay}ms,
                transform ${duration}ms cubic-bezier(0.16,1,0.3,1) ${delay}ms`,
            }}
          >
            {item.word}
          </span>
        );
        })}
      </Tag>
    </div>
  );
}

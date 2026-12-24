"use client";

export function HomepageActions({ variant = "hero" }: { variant?: "hero" | "somethingElse" }) {
  const openChat = (message: string) => {
    window.dispatchEvent(new CustomEvent("solvevare-chat-open", { detail: message }));
  };

  if (variant === "somethingElse") {
    return (
      <button
        type="button"
        className="something-else-button"
        onClick={() => openChat("I have something else in mind.")}
      >
        Something else
      </button>
    );
  }

  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <button
        type="button"
        className="primary-button"
        onClick={() => openChat("I need help choosing the right service.")}
      >
        Talk to us
      </button>
      <a className="secondary-button" href="https://calendly.com/solvevare">
        Book a 15-minute call
      </a>
    </div>
  );
}

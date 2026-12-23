import type { ReactNode } from "react";

export function ServiceDisclosure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="service-disclosure">
      <summary>
        <span>{title}</span>
        <span className="service-disclosure-indicator" aria-hidden="true" />
      </summary>
      <div className="service-disclosure-content">{children}</div>
    </details>
  );
}

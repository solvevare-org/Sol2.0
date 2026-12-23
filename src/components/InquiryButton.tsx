"use client";

import type { ComponentPropsWithoutRef } from "react";

export function InquiryButton({
  message,
  ...props
}: Omit<ComponentPropsWithoutRef<"button">, "onClick" | "type"> & { message: string }) {
  return (
    <button
      {...props}
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("solvevare-chat-open", {
        detail: { message },
      }))}
    />
  );
}

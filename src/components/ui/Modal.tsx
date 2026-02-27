"use client";

import { ReactNode, useEffect, useCallback } from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  /** Höherer z-index für Modals über anderen Modals (z.B. Idle-Warning) */
  priority?: boolean;
}

const sizeStyles = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
};

export default function Modal({ open, onClose, children, size = "md", priority }: ModalProps) {
  // ESC-Taste schließt Modal
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (open) {
      document.addEventListener("keydown", handleKeyDown);
      // Body-Scroll verhindern wenn Modal offen
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, handleKeyDown]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 bg-black/70 flex items-center justify-center ${
        priority ? "z-[60]" : "z-50"
      } p-4`}
      onClick={(e) => {
        // Klick auf Backdrop schließt Modal
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-neutral-900 border border-neutral-800 rounded-2xl p-8 w-full ${sizeStyles[size]} shadow-2xl`}
        role="dialog"
        aria-modal="true"
      >
        {children}
      </div>
    </div>
  );
}

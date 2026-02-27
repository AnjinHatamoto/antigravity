import { ReactNode } from "react";

type AlertVariant = "error" | "warning" | "info" | "success";

interface AlertProps {
  variant?: AlertVariant;
  children: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const variantStyles: Record<AlertVariant, { container: string; text: string }> = {
  error: {
    container: "bg-red-950 border border-red-800",
    text: "text-red-400",
  },
  warning: {
    container: "bg-amber-950 border border-amber-800",
    text: "text-amber-400",
  },
  info: {
    container: "bg-blue-950 border border-blue-800",
    text: "text-blue-400",
  },
  success: {
    container: "bg-green-950 border border-green-800",
    text: "text-green-400",
  },
};

export default function Alert({ variant = "error", children, onDismiss, className = "" }: AlertProps) {
  const styles = variantStyles[variant];

  return (
    <div className={`${styles.container} rounded-lg px-4 py-2.5 ${className}`}>
      <div className="flex items-center justify-between">
        <p className={`${styles.text} text-sm`}>{children}</p>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className={`${styles.text} hover:opacity-70 ml-3 text-lg leading-none`}
            aria-label="Schließen"
          >
            &times;
          </button>
        )}
      </div>
    </div>
  );
}

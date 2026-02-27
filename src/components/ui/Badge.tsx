import { ReactNode } from "react";

type BadgeVariant = "blue" | "green" | "amber" | "rose" | "purple" | "orange" | "neutral";

interface BadgeProps {
  variant?: BadgeVariant;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  blue: "bg-blue-950 text-blue-300 border-blue-800",
  green: "bg-green-950 text-green-300 border-green-800",
  amber: "bg-amber-950 text-amber-300 border-amber-800",
  rose: "bg-rose-950 text-rose-300 border-rose-800",
  purple: "bg-purple-950 text-purple-300 border-purple-800",
  orange: "bg-orange-950 text-orange-300 border-orange-800",
  neutral: "bg-neutral-800 text-neutral-300 border-neutral-700",
};

export default function Badge({ variant = "neutral", icon, children, className = "" }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center gap-1 text-xs font-medium
        px-2 py-0.5 rounded-full border
        ${variantStyles[variant]}
        ${className}
      `.trim()}
    >
      {icon && <span>{icon}</span>}
      {children}
    </span>
  );
}

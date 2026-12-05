import React from "react";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "primary" | "pro" | "verified" | "neutral" | "danger";
  size?: "sm" | "md";
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "neutral",
  size = "sm",
  className = "",
}) => {
  const sizeClasses = {
    sm: "px-2 py-0.5 text-[11px]",
    md: "px-2.5 py-1 text-xs",
  };

  const variantClasses = {
    primary: "bg-[#FFC629]/15 text-[#FFC629] border border-[#FFC629]/35 font-semibold",
    pro: "bg-[#FFC629] text-[#121110] font-bold shadow-xs",
    verified: "bg-[#10b981]/15 text-[#10b981] border border-[#10b981]/30 font-semibold",
    neutral: "bg-[#22201d] text-[#C9C6C1] border border-[#322f2b]",
    danger: "bg-red-500/15 text-red-400 border border-red-500/30",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md font-medium select-none ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

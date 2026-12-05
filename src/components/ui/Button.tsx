"use client";

import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled,
  className = "",
  ...props
}) => {
  const baseClasses =
    "inline-flex items-center justify-center font-semibold rounded-lg transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC629]/60 disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.99]";

  const sizeClasses = {
    sm: "px-3.5 py-2 text-xs",
    md: "px-4 py-2.5 text-sm",
    lg: "px-5 py-3 text-sm",
  };

  const variantClasses = {
    primary:
      "bg-[#FFC629] hover:bg-[#F3B916] text-[#121110] font-bold shadow-sm",
    secondary:
      "bg-[#22201d] text-[#F5F4F2] hover:bg-[#2b2824] border border-[#36332e]",
    outline:
      "bg-transparent text-[#F5F4F2] border border-[#3a3731] hover:border-[#FFC629] hover:text-[#FFC629]",
    danger:
      "bg-red-500/15 text-red-400 border border-red-500/35 hover:bg-red-500/25 font-semibold",
    ghost:
      "bg-transparent text-[#959088] hover:text-[#F5F4F2] hover:bg-[#22201d]",
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center gap-2">
          <svg
            className="animate-spin h-4 w-4 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            ></path>
          </svg>
          Loading...
        </span>
      ) : (
        children
      )}
    </button>
  );
};

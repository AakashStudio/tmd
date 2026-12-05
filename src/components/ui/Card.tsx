import React from "react";

interface CardProps {
  children: React.ReactNode;
  id?: string;
  className?: string;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, id, className = "", onClick }) => {
  const hasPadding = /(^|\s)p[xytbrl]?-/.test(className);
  return (
    <div
      id={id}
      onClick={onClick}
      className={`rounded-xl bg-[#191816] border border-[#2e2c28] ${
        hasPadding ? "" : "p-4"
      } text-[#F5F4F2] shadow-sm ${
        onClick ? "cursor-pointer hover:border-[#FFC629]/45 transition-colors" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
};

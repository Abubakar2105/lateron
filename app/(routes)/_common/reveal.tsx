import React from "react";

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  as?: "div" | "section" | "li";
  className?: string;
}

export default function Reveal({ children, as = "div", className }: RevealProps) {
  return React.createElement(as, { className }, children);
}

"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { revealItem } from "./landing-motion";

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  as?: "div" | "section" | "li";
  className?: string;
}

export default function Reveal({ children, delay = 0, as = "div", className }: RevealProps) {
  const reduceMotion = useReducedMotion();
  const MotionTag = motion[as];

  return (
    <MotionTag
      initial={reduceMotion ? false : "hidden"}
      whileInView={reduceMotion ? undefined : "visible"}
      viewport={{ once: true, amount: 0.12, margin: "0px 0px -8% 0px" }}
      variants={reduceMotion ? undefined : revealItem}
      transition={delay ? { delay: delay / 1000 } : undefined}
      className={className}
    >
      {children}
    </MotionTag>
  );
}

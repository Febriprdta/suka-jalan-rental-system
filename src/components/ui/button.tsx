"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-orange-500 to-orange-600 text-white border border-orange-400/40 shadow-[0_6px_22px_rgba(249,115,22,0.38)] hover:from-orange-400 hover:to-orange-500 hover:shadow-[0_10px_28px_rgba(249,115,22,0.52)] focus-visible:ring-orange-400",
  secondary:
    "bg-white text-zinc-950 border border-white/80 shadow-[0_6px_20px_rgba(255,255,255,0.18)] hover:bg-orange-50 hover:shadow-[0_10px_26px_rgba(255,255,255,0.28)] focus-visible:ring-white",
  outline:
    "bg-white/[0.06] text-white border border-white/20 backdrop-blur-md hover:bg-white/[0.14] hover:border-orange-400/50 focus-visible:ring-orange-400",
  danger:
    "bg-gradient-to-r from-rose-600 to-red-600 text-white border border-rose-400/40 shadow-[0_6px_20px_rgba(225,29,72,0.35)] hover:from-rose-500 hover:to-red-500 focus-visible:ring-rose-400",
  ghost:
    "bg-transparent text-zinc-200 hover:bg-white/10 hover:text-white focus-visible:ring-white/60",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3.5 py-1.5 text-xs",
  md: "min-h-11 px-4.5 py-2 text-sm",
  lg: "min-h-12 px-6 py-2.5 text-base",
};

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  disabled,
  onClick,
  children,
  ...props
}: ButtonProps) {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    if (!disabled) {
      const rect = e.currentTarget.getBoundingClientRect();
      const rippleSize = Math.max(rect.width, rect.height);
      const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
      const id = Date.now() + Math.random();

      setRipples((prev) => [...prev.slice(-2), { id, x, y, size: rippleSize }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 560);
    }
    onClick?.(e);
  }

  return (
    <button
      disabled={disabled}
      onClick={handleClick}
      className={cn(
        "btn-tactile inline-flex items-center justify-center gap-2 rounded-xl font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090a0f] disabled:cursor-not-allowed disabled:opacity-45",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className="btn-ripple-circle"
          style={{
            left: r.x,
            top: r.y,
            width: r.size,
            height: r.size,
          }}
        />
      ))}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}

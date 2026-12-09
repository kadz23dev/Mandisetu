"use client";

import React from "react";
import Image from "next/image";

interface MandiSetuLogoProps {
  brandName: string;
  brandTagline: string;
  size?: "sm" | "md";
}

/**
 * Reusable MandiSetu brand mark pairing the uploaded sunrise-seedling icon
 * with localized brand name and dynamic tagline.
 */
export function MandiSetuLogo({
  brandName,
  brandTagline,
  size = "md",
}: MandiSetuLogoProps) {
  const iconDim = size === "sm" ? "h-10 w-10" : "h-11 w-11";
  const titleSize = size === "sm" ? "text-lg" : "text-xl";

  return (
    <div className="flex items-center gap-3">
      <Image
        src="/images/mandisetu-logo.png"
        alt={`${brandName} logo`}
        width={44}
        height={44}
        priority
        className={`${iconDim} shrink-0 rounded-xl object-cover shadow-sm`}
      />
      <div className="min-w-0">
        <span
          className={`block ${titleSize} font-extrabold leading-tight tracking-tight text-[#153F18]`}
        >
          {brandName}
        </span>
        <svg
          viewBox="0 0 120 6"
          className="my-0.5 h-1.5 w-24 text-[#1B5E20]"
          aria-hidden="true"
        >
          <path
            d="M2 4.5 Q 60 0.5 118 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        <span className="block truncate text-xs font-medium text-[#4B574B]">
          {brandTagline}
        </span>
      </div>
    </div>
  );
}

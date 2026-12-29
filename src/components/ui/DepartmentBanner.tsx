"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

type DepartmentBannerProps = {
  src?: string;
  alt: string;
  fallback: ReactNode;
  children?: ReactNode;
  variant?: "card" | "feature";
};

export default function DepartmentBanner({
  src,
  alt,
  fallback,
  children,
  variant = "card",
}: DepartmentBannerProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className={variant === "feature"
      ? "relative flex h-full w-full items-center justify-center overflow-hidden bg-white"
      : "relative aspect-video w-full overflow-hidden bg-white"}
    >
      {src && !imageFailed ? (
        <Image
          unoptimized={src.startsWith("/api/")} src={src}
          alt={alt}
          fill
          sizes={variant === "card"
            ? "(min-width: 1280px) 296px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            : "(min-width: 1280px) 690px, (min-width: 768px) 56vw, 100vw"}
          className="h-full w-full object-contain"
          onError={() => setImageFailed(true)}
        />
      ) : (
        fallback
      )}
      {children}
    </div>
  );
}

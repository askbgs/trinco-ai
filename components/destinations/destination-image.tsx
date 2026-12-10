"use client";

import { useState } from "react";
import { DestinationArt } from "./destination-art";
import { cn } from "@/lib/utils";

export function DestinationImage({
  src,
  alt,
  seed,
  category,
  className,
  priority,
}: {
  src: string | null | undefined;
  alt: string;
  seed: string;
  category?: string;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={cn("relative overflow-hidden", className)} role="img" aria-label={alt}>
        <DestinationArt seed={seed} category={category} />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}

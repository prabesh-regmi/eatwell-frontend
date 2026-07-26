"use client";

import { ChevronLeft, ChevronRight, ImageIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

export function ImageCarousel({
  images,
  alt = "Image",
  className,
  showControls = true,
  intervalMs = 4000,
}: {
  images: string[];
  alt?: string;
  className?: string;
  showControls?: boolean;
  intervalMs?: number;
}) {
  const [index, setIndex] = useState(0);
  const count = images.length;

  const imagesKey = images.join("|");
  useEffect(() => {
    setIndex(0);
  }, [imagesKey]);

  useEffect(() => {
    if (count <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [count, intervalMs]);

  if (count === 0) {
    return (
      <div
        className={cn(
          "flex aspect-video w-full items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground",
          className,
        )}
      >
        <ImageIcon className="size-10 opacity-40" aria-hidden />
        <span className="sr-only">No image</span>
      </div>
    );
  }

  const go = (dir: -1 | 1) => {
    setIndex((prev) => (prev + dir + count) % count);
  };

  return (
    <div
      className={cn(
        "relative aspect-video w-full overflow-hidden rounded-md bg-muted",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={images[index]}
        alt={`${alt} ${index + 1}`}
        className="h-full w-full object-cover transition-opacity duration-500"
      />
      {count > 1 && showControls ? (
        <>
          <button
            type="button"
            aria-label="Previous image"
            className="absolute left-2 top-1/2 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/55"
            onClick={() => go(-1)}
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Next image"
            className="absolute right-2 top-1/2 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/55"
            onClick={() => go(1)}
          >
            <ChevronRight className="size-4" />
          </button>
        </>
      ) : null}
      {count > 1 ? (
        <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to image ${i + 1}`}
              className={cn(
                "size-2 rounded-full transition-colors",
                i === index ? "bg-white" : "bg-white/45 hover:bg-white/70",
              )}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

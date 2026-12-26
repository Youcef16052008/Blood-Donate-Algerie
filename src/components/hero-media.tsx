"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/**
 * Warm hero visual: real documentary photo when available, with optional video.
 * Honours prefers-reduced-motion and Save-Data, and falls back gracefully.
 */
export function HeroMedia({ alt, chip }: { alt: string; chip?: string }) {
  const [mode, setMode] = useState<"image" | "video">("image");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (reduced || saveData) return;
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.onloadedmetadata = () => setMode("video");
    probe.onerror = () => setFailed(true);
    probe.src = "/media/hero-hope.mp4";
    return () => {
      probe.onloadedmetadata = null;
      probe.onerror = null;
    };
  }, []);

  return (
    <div className="group relative mx-auto w-full max-w-[21rem] overflow-hidden rounded-[2rem] border border-line/60 bg-slate-100 shadow-lift sm:max-w-md lg:max-w-none dark:bg-slate-900">
      {mode === "video" && !failed ? (
        <video
          autoPlay
          muted
          loop
          playsInline
          poster="/images/hero-donor-cts.jpg"
          aria-label={alt}
          onError={() => setFailed(true)}
          className="h-80 w-full object-cover sm:h-[420px] lg:h-[520px]"
        >
          <source src="/media/hero-hope.mp4" type="video/mp4" />
        </video>
      ) : (
        <Image
          src="/images/hero-donor-cts.jpg"
          alt={alt}
          width={1536}
          height={1024}
          priority
          sizes="(min-width: 1024px) 600px, 92vw"
          className="h-80 w-full object-cover transition-transform duration-700 group-hover:scale-[1.02] sm:h-[420px] lg:h-[520px]"
        />
      )}
      {chip && (
        <span className="absolute bottom-4 start-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-1.5 text-sm font-bold text-crimson-deep shadow-card backdrop-blur">
          <span className="size-2 shrink-0 rounded-full bg-crimson" aria-hidden="true" />
          <bdi>{chip}</bdi>
        </span>
      )}
    </div>
  );
}

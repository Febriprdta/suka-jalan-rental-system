"use client";

import React from "react";
import { Icon8 } from "./ui/icon8";

export function SecureFilePreview({
  url,
  mimeType,
  alt,
  className = "h-40 w-full object-cover rounded-xl border border-white/15 bg-black/40",
}: {
  url: string;
  mimeType?: string | null;
  alt: string;
  className?: string;
}) {
  const isPdf = mimeType === "application/pdf";

  if (isPdf) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between rounded-xl border border-white/15 bg-white/[0.06] p-3 text-sm font-medium text-orange-300 transition-colors hover:bg-white/[0.12] hover:text-orange-200"
      >
        <span className="flex items-center gap-2">
          <Icon8 name="file-text" className="text-xl text-orange-400" />
          Buka Dokumen PDF ({alt})
        </span>
        <Icon8 name="external-link" className="text-base" />
      </a>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative block overflow-hidden rounded-xl"
    >
      <img src={url} alt={alt} className={className} />
      <span className="no-print absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-lg border border-white/20 bg-black/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md transition-opacity group-hover:bg-orange-500">
        <Icon8 name="external-link" className="text-sm" /> Perbesar
      </span>
    </a>
  );
}

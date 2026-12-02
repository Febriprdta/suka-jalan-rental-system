import React from "react";
import { cn } from "@/lib/utils";

const ICON8_MAP = {
  car: "la-car-side",
  dashboard: "la-tachometer-alt",
  "user-check": "la-user-check",
  "user-circle": "la-user-circle",
  "user-tie": "la-user-tie",
  "clipboard-check": "la-clipboard-check",
  "credit-card": "la-credit-card",
  history: "la-history",
  report: "la-file-invoice-dollar",
  "shield-check": "la-shield-alt",
  "shield-alert": "la-exclamation-triangle",
  "file-check": "la-file-contract",
  "file-text": "la-file-alt",
  "check-circle": "la-check-circle",
  "alert-triangle": "la-exclamation-triangle",
  "arrow-left": "la-arrow-left",
  calendar: "la-calendar-alt",
  "calendar-clock": "la-calendar-check",
  "calendar-week": "la-calendar-week",
  clock: "la-clock",
  users: "la-users",
  fuel: "la-gas-pump",
  upload: "la-cloud-upload-alt",
  download: "la-cloud-download-alt",
  printer: "la-print",
  lock: "la-lock",
  key: "la-key",
  search: "la-search",
  plus: "la-plus-circle",
  wrench: "la-wrench",
  pen: "la-signature",
  eraser: "la-eraser",
  "external-link": "la-external-link-alt",
  logout: "la-sign-out-alt",
  menu: "la-bars",
  close: "la-times",
  bolt: "la-bolt",
  plane: "la-plane-arrival",
  building: "la-building",
  heart: "la-heart",
  route: "la-route",
  phone: "la-phone-alt",
  envelope: "la-envelope",
  "map-marker": "la-map-marker-alt",
  quote: "la-quote-left",
  star: "la-star",
  question: "la-question-circle",
  camera: "la-camera",
  image: "la-image",
  "chevron-down": "la-angle-down",
  copy: "la-copy",
  check: "la-check",
  wallet: "la-wallet",
  cog: "la-cog",
  trash: "la-trash-alt",
  qrcode: "la-qrcode",
  university: "la-university",
} as const;

export type Icon8Name = keyof typeof ICON8_MAP;

interface Icon8Props {
  name: Icon8Name;
  className?: string;
  label?: string;
}

/**
 * Komponen ikon berbasis Icons8 Line Awesome (bundled lokal).
 */
export function Icon8({ name, className, label }: Icon8Props) {
  const laClass = ICON8_MAP[name];
  return (
    <i
      className={cn("las", laClass, "leading-none shrink-0", className)}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    />
  );
}

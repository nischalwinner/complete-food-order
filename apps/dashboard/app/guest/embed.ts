"use client";

import { useEffect } from "react";

function isFramed(): boolean {
  return window.self !== window.top;
}

/** Fits a guest page into the website widget and tells the widget how tall it is. */
export function useEmbed(): void {
  useEffect(() => {
    if (!isFramed()) return undefined;
    const page = document.documentElement;
    // Kept across page changes inside the frame, where the address loses its query.
    page.dataset.embed ??= new URLSearchParams(window.location.search).get("embed") === "inline" ? "inline" : "popup";
    const report = (): void => window.parent.postMessage({ restaurantHeight: document.body.scrollHeight }, "*");
    const observer = new ResizeObserver(report);
    observer.observe(document.body);
    report();
    return () => observer.disconnect();
  }, []);
}

/** Stripe won't load inside a frame, so the widget moves the whole tab there. */
export function goToPayment(url: string): void {
  if (!isFramed()) {
    window.location.assign(url);
    return;
  }
  window.parent.postMessage({ restaurantPay: url }, "*");
  // For sites that framed the page themselves, without the widget script.
  window.setTimeout(() => window.open(url, "_top"), 1500);
}

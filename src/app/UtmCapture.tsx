"use client";

import { useEffect } from "react";
import { captureFirstTouch, type FirstTouch } from "../lib/utm";
import { visitId } from "../lib/analytics";
import { recordVisit } from "./visit";

async function send(id: string, touch: FirstTouch) {
  const success = await recordVisit(id, touch.utms).catch(() => false);
  if (!success) {
    await new Promise(resolve => setTimeout(resolve, 600));
    await recordVisit(id, touch.utms).catch(() => false);
  }
}

export function UtmCapture() {
  useEffect(() => {
    const touch = captureFirstTouch(window.location.search, window);
    if (!touch) return;
    const id = visitId(true);
    if (id) void send(id, touch);
  }, []);

  return null;
}

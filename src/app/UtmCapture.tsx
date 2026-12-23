"use client";

import { useEffect } from "react";
import { captureFirstTouch, type FirstTouch } from "../lib/utm";
import { visitId } from "../lib/analytics";
import { recordVisit } from "./visit";

const confirmedKey = "metacerta:visit-confirmed:v2";

async function send(id: string, touch: FirstTouch) {
  if (sessionStorage.getItem(confirmedKey) === id) return;
  for (const delay of [0, 600]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    if (await recordVisit(id, touch.utms).catch(() => false)) {
      sessionStorage.setItem(confirmedKey, id);
      return;
    }
  }
}

export function UtmCapture() {
  useEffect(() => {
    const touch = captureFirstTouch(window.location.search, window);
    if (!touch) return;
    const id = visitId(true);
    if (id) {
      void send(id, touch).catch(() => {
        // A aba pode perder acesso ao armazenamento após a confirmação.
      });
    }
  }, []);

  return null;
}

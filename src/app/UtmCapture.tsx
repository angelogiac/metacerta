"use client";

import { useEffect } from "react";
import { captureFirstTouch } from "../lib/utm";

export function UtmCapture() {
  useEffect(() => {
    captureFirstTouch(window.location.search, window);
  }, []);

  return null;
}

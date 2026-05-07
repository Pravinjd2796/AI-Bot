"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "freshpet-buddy-dark-mode";

export function useDarkMode() {
  const [isDark, setIsDark] = useState(false);

  // On mount: read saved preference, fall back to system preference
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const prefersDark =
      saved !== null
        ? saved === "true"
        : window.matchMedia("(prefers-color-scheme: dark)").matches;

    setIsDark(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
  }, []);

  const toggle = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  };

  return { isDark, toggle };
}

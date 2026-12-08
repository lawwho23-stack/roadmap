"use client";

import { useCallback, useEffect, useState } from "react";
import { UI_COPY, type Language } from "@/data/i18n";

const LANG_STORAGE_KEY = "ac-lang";

export function useLanguage() {
  const [lang, setLangState] = useState<Language>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "my" || saved === "en") {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "en" ? "my" : "en");
  }, [lang, setLang]);

  return {
    lang,
    setLang,
    toggleLang,
    t: UI_COPY[lang],
  };
}

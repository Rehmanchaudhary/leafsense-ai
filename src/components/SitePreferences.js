"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const Ctx = createContext({ lang: "en", setLang: () => {}, farmerMode: false, toggleFarmerMode: () => {} });
export const useSitePreferences = () => useContext(Ctx);

export default function SitePreferences({ children }) {
  const [lang, setLangState] = useState("en");
  const [farmerMode, setFarmerMode] = useState(false);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("assistantLang");
      if (savedLang === "ur" || savedLang === "en") setLangState(savedLang);
      setFarmerMode(localStorage.getItem("leafsenseFarmerMode") === "true");
    } catch { /* noop */ }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "ur" ? "ur" : "en";
    document.documentElement.dataset.farmerMode = farmerMode ? "true" : "false";
  }, [lang, farmerMode]);

  const setLang = useCallback((next) => {
    setLangState(next);
    try { localStorage.setItem("assistantLang", next); } catch { /* noop */ }
    window.dispatchEvent(new CustomEvent("leafsense-lang", { detail: next }));
  }, []);

  const toggleFarmerMode = useCallback(() => {
    setFarmerMode((current) => {
      const next = !current;
      try { localStorage.setItem("leafsenseFarmerMode", String(next)); } catch { /* noop */ }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ lang, setLang, farmerMode, toggleFarmerMode }),
    [lang, setLang, farmerMode, toggleFarmerMode]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

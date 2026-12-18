"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

/* Shared landing-page preferences: language (en | ur) and Farmer Mode.
 * Language reuses the existing assistants' localStorage key
 * ("assistantLang", values "en" | "ur") so the chatbot and voice
 * assistant stay in sync; a window event lets already-mounted panels
 * react without a reload. Farmer Mode is a presentation/accessibility
 * mode for the public landing experience: it sets
 * data-farmer-mode="true" on <html> and persists on the device. */
const SitePreferencesContext = createContext({
  lang: "en",
  setLang: () => {},
  farmerMode: false,
  setFarmerMode: () => {},
});

export function useSitePreferences() {
  return useContext(SitePreferencesContext);
}

export default function SitePreferences({ children }) {
  const [lang, setLangState] = useState("en");
  const [farmerMode, setFarmerModeState] = useState(false);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("assistantLang");
      if (savedLang === "ur" || savedLang === "en") setLangState(savedLang);
      if (localStorage.getItem("leafsenseFarmerMode") === "true") setFarmerModeState(true);
    } catch { /* storage unavailable: defaults apply */ }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.farmerMode = farmerMode ? "true" : "false";
    document.documentElement.lang = lang === "ur" ? "ur" : "en";
  }, [farmerMode, lang]);

  const setLang = useCallback((next) => {
    if (next !== "en" && next !== "ur") return;
    setLangState(next);
    try { localStorage.setItem("assistantLang", next); } catch { /* noop */ }
    window.dispatchEvent(new CustomEvent("leafsense-lang", { detail: next }));
  }, []);

  const setFarmerMode = useCallback((next) => {
    setFarmerModeState(Boolean(next));
    try { localStorage.setItem("leafsenseFarmerMode", String(Boolean(next))); } catch { /* noop */ }
  }, []);

  return (
    <SitePreferencesContext.Provider value={{ lang, setLang, farmerMode, setFarmerMode }}>
      {children}
    </SitePreferencesContext.Provider>
  );
}

import "./globals.css";
import "./landing.css";
import { Noto_Nastaliq_Urdu, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import AuthProvider from "@/components/AuthProvider";
import Assistants from "@/components/Assistants";
import ServiceWorker from "@/components/ServiceWorker";
import SitePreferences from "@/components/SitePreferences";

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-ls-display",
  display: "swap",
});
const body = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-ls-body",
  display: "swap",
});
const urdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  variable: "--font-ls-urdu",
  display: "swap",
});

export const viewport = { themeColor: "#0f2a1a" };

export const metadata = {
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
  title: "LeafSense AI — Crop Health, Made Simple",
  description:
    "Scan a leaf, verify confidence, and get field-ready treatment guidance — on-device and offline-capable, in English or Urdu. Low-confidence scans are rejected, never guessed.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-farmer-mode="false">
      <body className={`${display.variable} ${body.variable} ${urdu.variable}`}>
        <SitePreferences>
          <AuthProvider>
            <Nav />
            {children}
            <Footer />
            <Assistants />
          </AuthProvider>
        </SitePreferences>
        <ServiceWorker />
      </body>
    </html>
  );
}

import "./globals.css";
import "./experience.css";
import "./tailwind.css";
import { Plus_Jakarta_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import AuthProvider from "@/components/AuthProvider";
import SitePreferences from "@/components/SitePreferences";
import Assistants from "@/components/Assistants";
import ServiceWorker from "@/components/ServiceWorker";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-lx", display: "swap" });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-lx-urdu", display: "swap" });

export const viewport = { themeColor: "#f4f4ef" };
export const metadata = {
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
  title: "LeafSense AI — Grow Smarter. Diagnose Better.",
  description:
    "On-device leaf disease diagnosis with confidence verification and field-ready guidance in English and Urdu, even offline.",
  openGraph: {
    title: "LeafSense AI — Grow Smarter. Diagnose Better.",
    description: "Confidence-verified, on-device crop diagnosis in English and Urdu.",
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${nastaliq.variable}`}>
      <body>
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

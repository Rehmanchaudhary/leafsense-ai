import "./globals.css";
import Nav from "@/components/Nav";
import AuthProvider from "@/components/AuthProvider";
import Assistants from "@/components/Assistants";
import ServiceWorker from "@/components/ServiceWorker";
import MouseGlow from "@/components/MouseGlow";
import PremiumCursor from "@/components/PremiumCursor";

export const viewport = { themeColor: "#0c1710" };

export const metadata = {
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
  title: "Intelligent Crop Health & Robotic Scouting Platform",
  description:
    "Leaf disease detection, treatment guidance, transparent outbreak-risk scoring and a simulated greenhouse robotic scout — built for farmers, designed to work offline.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="progressbar" id="progressbar" />
        <MouseGlow />
        <PremiumCursor />
        <AuthProvider>
          <Nav />
          {children}
          <footer>
            <div className="wrap" style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <span>Intelligent Crop Health &amp; Robotic Scouting Platform</span>
              <span>Disease detection runs on-device in your browser; low-confidence scans are rejected, never guessed.</span>
            </div>
          </footer>
          <Assistants />
        </AuthProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}

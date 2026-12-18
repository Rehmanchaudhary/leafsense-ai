import LandingExperience from "@/components/landing/LandingExperience";

export const metadata = {
  title: "LeafSense AI — Crop Health, Made Simple",
  description:
    "Scan a leaf, verify confidence, and get field-ready treatment guidance — on-device and offline-capable, in English or Urdu. Low-confidence scans are rejected, never guessed.",
  openGraph: {
    title: "LeafSense AI — Crop Health, Made Simple",
    description:
      "On-device leaf disease detection with confidence gating, verified treatment guidance, Urdu voice assistance and a simulated robotic scout.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "LeafSense AI — Crop Health, Made Simple",
    description:
      "Scan a leaf, verify confidence, and get field-ready treatment guidance — even offline, in English or Urdu.",
  },
};

export default function Home() {
  return <LandingExperience />;
}

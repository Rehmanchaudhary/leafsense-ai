/* Demo Mode sample data — presentation only.
 *
 * Shown on Dashboard/Reports ONLY when the user has zero real scans,
 * always behind a clear banner, with a toggle to hide it. The moment
 * a real scan exists, demo data disappears and never mixes into real
 * counts. These are invented sample records for demonstrating the
 * interface — not real farmer diagnoses, and every surface that
 * renders them labels them as demo/sample.
 *
 * Dates are relative to today so the 7-day charts look alive during
 * a presentation whenever it happens. Shape matches the real scan
 * queue items (src/lib/scans.js) so the same rendering code is used. */

const DEMO_ROWS = [
  // [daysAgo, hour, file, label|null, confidence|null, discoloured%]
  [0, 9, "tomato-leaf-row4.jpg", "Tomato___Late_blight", 0.94, 38],
  [0, 11, "tomato-leaf-row7.jpg", "Tomato___Late_blight", 0.91, 31],
  [1, 16, "potato-leaf-north.jpg", "Potato___Early_blight", 0.88, 22],
  [1, 10, "tomato-healthy-check.jpg", "Tomato___healthy", 0.97, 3],
  [2, 14, "pepper-leaf-closeup.jpg", "Pepper,_bell___Bacterial_spot", 0.82, 18],
  [2, 8, "blurry-leaf-retake.jpg", null, null, null],
  [3, 17, "tomato-leaf-row9.jpg", "Tomato___Early_blight", 0.86, 26],
  [3, 12, "corn-leaf-east.jpg", "Corn_(maize)___Common_rust_", 0.93, 15],
  [4, 15, "grape-leaf-vine2.jpg", "Grape___Black_rot", 0.9, 29],
  [4, 9, "apple-leaf-orchard.jpg", "Apple___Apple_scab", 0.89, 20],
  [5, 13, "potato-healthy-south.jpg", "Potato___healthy", 0.96, 2],
  [5, 10, "tomato-septoria.jpg", "Tomato___Septoria_leaf_spot", 0.84, 24],
  [6, 16, "strawberry-leaf.jpg", "Strawberry___Leaf_scorch", 0.92, 17],
  [6, 11, "orange-leaf-grove.jpg", "Orange___Haunglongbing_(Citrus_greening)", 0.87, 21],
  [6, 8, "shadowed-leaf-retake.jpg", null, null, null],
];

export function getDemoScans(now = new Date()) {
  return DEMO_ROWS.map(([daysAgo, hour, name, label, confidence, discoloured], i) => {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, 14);
    return {
      clientId: `demo-sample-${i + 1}`,
      sample: true,
      name,
      at: at.toISOString(),
      greenCoverage: label ? 62 + ((i * 7) % 30) : 18,
      discolouredCoverage: discoloured,
      brightness: 128,
      status: "sample demo record",
      outcome: label ? "done" : "rejected",
      diagnosis: label ? { label, confidence } : null,
      modelVersion: "sample",
      source: "demo",
    };
  }).sort((a, b) => new Date(b.at) - new Date(a.at));
}

/* Sample weather for the demo dashboard card — labelled sample
 * wherever rendered. Live weather (Open-Meteo) is in the automation
 * centre below it on the same page. */
export const DEMO_WEATHER = {
  location: "Lahore (sample)",
  tempC: 18,
  humidity: 84,
  rainMm7d: 12,
  leafWetness: "High (sample)",
  riskScore: 68,
  riskLabel: "Elevated outbreak risk (sample)",
};

/* Demo outbreak-risk trend, last 7 days (sample scores 0–100). */
export const DEMO_RISK_TREND = [34, 41, 38, 52, 57, 63, 68];

export const DEMO_BANNER_TEXT =
  "Demo data — sample records for presentation, not real farmer diagnoses";

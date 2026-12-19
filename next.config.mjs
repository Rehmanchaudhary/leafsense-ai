/** @type {import('next').NextConfig} */
const nextConfig = {
  // The /api/diagnose route loads onnxruntime-web (WASM) and sharp at
  // runtime in Node; keep both out of the webpack server bundle so
  // their native/WASM payloads resolve from node_modules as-is.
  serverExternalPackages: ["onnxruntime-web", "sharp"],
  // The backend route reads the model, labels and self-hosted WASM
  // from public/ via fs at runtime. On Vercel, public/ assets are
  // served from the CDN and are not automatically inside the
  // serverless function bundle, so trace them in explicitly.
  outputFileTracingIncludes: {
    "/api/diagnose": ["./public/models/**/*", "./public/ort/**/*"],
  },
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(self)" },
      { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob:; connect-src 'self' https://*.supabase.co https://api.open-meteo.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'" },
    ]}];
  },
};
export default nextConfig;

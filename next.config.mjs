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
};
export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native canvas and the pdf.js Node build must load from node_modules, not from the server bundle.
  serverExternalPackages: ["pdfjs-dist", "@napi-rs/canvas"],
  // The fonts are opened by a runtime path (src/infrastructure/pdf/fonts.ts), so file tracing cannot see them.
  outputFileTracingIncludes: {
    "/**": ["./node_modules/pdfjs-dist/standard_fonts/**/*"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

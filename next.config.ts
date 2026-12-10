import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native canvas and the pdf.js Node build must load from node_modules, not from the server bundle.
  serverExternalPackages: ["pdfjs-dist", "@napi-rs/canvas"],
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

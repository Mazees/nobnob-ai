/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["receivers-norman-gem-enquiries.trycloudflare.com"],
  distDir: process.env.NOBNOB_TEST_BUILD_DIR || ".next",
  // Bundle pg to avoid external-package junctions on Windows workspaces.
  transpilePackages: ["pg"],
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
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

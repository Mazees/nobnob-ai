/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NOBNOB_TEST_BUILD_DIR || ".next",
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

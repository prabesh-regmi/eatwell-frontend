import type { NextConfig } from "next";

/** Set automatically by GitHub Actions; override with BASE_PATH for custom domains. */
const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1];
const basePath =
  process.env.BASE_PATH ??
  (process.env.GITHUB_PAGES === "true" && repoName ? `/${repoName}` : "");

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  basePath,
  assetPrefix: basePath || undefined,
  trailingSlash: Boolean(basePath),
  // Expose to client so public asset URLs work with next/image (unoptimized).
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

export default nextConfig;

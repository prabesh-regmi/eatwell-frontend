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
};

export default nextConfig;

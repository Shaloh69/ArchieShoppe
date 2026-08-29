
/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  // The redesign added a root-level package.json for Playwright (Phase 0 §0.0), which
  // made Turbopack infer the monorepo root as this app's root and warn on every boot.
  // Each app is self-contained with its own lockfile, so pin the root explicitly.
  turbopack: {
    root: __dirname,
  },
};

module.exports = nextConfig;

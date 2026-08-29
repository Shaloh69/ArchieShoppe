const path = require("path");

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },

  // The shared design system (packages/design-system) is symlinked source TypeScript and
  // CSS, not a prebuilt package, so Next has to compile it rather than treat it as a
  // ready-made dependency.
  transpilePackages: ["@unithrift/design-system"],

  turbopack: {
    // Must be the REPO root, not this app directory.
    //
    // Phase 0 pinned this to __dirname to silence a multi-lockfile warning, on the
    // assumption each app was self-contained. Phase 1 made that false: resolving the
    // symlinked design system from a root pinned here yields
    // "leaves the filesystem root" and panics Turbopack outright.
    root: path.resolve(__dirname, "../.."),
  },
};

module.exports = nextConfig;

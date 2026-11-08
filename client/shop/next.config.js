const path = require("path");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Phase 5D gate (qa/scripts/gate.ts) builds into .next-gate/ so `next build` can run beside a
  // dev server that owns .next/. Unset, everything builds where it always has.
  distDir: process.env.NEXT_DIST_DIR || ".next",

  eslint: {
    ignoreDuringBuilds: true,
  },

  // The shared design system (packages/design-system) is symlinked source TypeScript and
  // CSS, not a prebuilt package, so Next has to compile it rather than treat it as a
  // ready-made dependency.
  transpilePackages: ["@unithrift/design-system"],

  // Same-origin proxy to the API. The browser only ever talks to THIS app's origin, using
  // relative /api, /media and /ws paths, so nothing in the client bundle depends on the public
  // hostname — which is a Cloudflare quick tunnel that changes whenever cloudflared restarts
  // (Phase 6 §6.4). The destination is the API on the same machine, a stable localhost value,
  // and it is read when `next build` runs (rewrites are compiled into the routes manifest):
  //   API_INTERNAL_URL=http://127.0.0.1:31001 npm run build
  // Cookies also become plain same-site, which is what the refresh-token cookie wants.
  async rewrites() {
    const api = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3001";
    return [
      { source: "/api/:path*", destination: `${api}/api/:path*` },
      { source: "/media/:path*", destination: `${api}/media/:path*` },
      // ONLY /ws/admin. /ws/esp (the kiosk hardware) and /ws/camera are deliberately not proxied:
      // this app is reachable from the public internet through the quick tunnel, and hardware
      // traffic reaches the API directly over Tailscale instead (Phase 6 §6.1).
      { source: "/ws/admin", destination: `${api}/ws/admin` },
      // Phase 5E E7.2: listing chat delivery (token-authenticated, any signed-in user, accepts no commands).
      { source: "/ws/chat", destination: `${api}/ws/chat` },
    ];
  },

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

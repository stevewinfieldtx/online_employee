/** @type {import('next').NextConfig} */
const nextConfig = {
  // ---- 1. Fix watchpack on Windows ----
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Only client-side – watchpack is used by the dev server
      config.watchOptions = {
        ...config.watchOptions,
        ignored: [
          // POSIX style – works on Windows too
          '**/node_modules/**',
          '**/.git/**',
          '**/.next/**',
          '**/C:/Windows/**',
          '**/C:/Program Files/**',
          '**/C:/Program Files (x86)/**',
        ],
      };
    }
    return config;
  },

  // ---- 2. Optional: tiny perf boost ----
  swcMinify: true,
};

module.exports = nextConfig;
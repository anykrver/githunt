/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  compress: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "github.com",
      },
    ],
  },
  experimental: {
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/data/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=300, stale-while-revalidate=3600",
          },
        ],
      },
      {
        source:
          "/:file(favicon\\.ico|favicon-48x48\\.png|favicon-96x96\\.png|android-chrome-192x192\\.png|android-chrome-512x512\\.png|apple-touch-icon\\.png|icon\\.svg|og-image\\.png)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "query", key: "col", value: "all" }],
        destination: "/collections",
        permanent: true,
      },
      {
        source: "/",
        has: [{ type: "query", key: "col", value: "(?<col>(?!all$).+)" }],
        destination: "/collections?col=:col",
        permanent: true,
      },
      {
        source: "/",
        has: [{ type: "query", key: "alt", value: "(?<alt>.+)" }],
        destination: "/alternatives/:alt",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

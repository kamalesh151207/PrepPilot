import type { NextConfig } from "next";

const firebaseProjectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
const firebaseHostingHost =
  firebaseProjectId && !firebaseProjectId.startsWith("your-")
    ? `${firebaseProjectId}.firebaseapp.com`
    : process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
    ],
  },
  async rewrites() {
    if (!firebaseHostingHost || firebaseHostingHost.startsWith("your-")) {
      return [];
    }
    return [
      {
        source: "/__/auth/:path*",
        destination: `https://${firebaseHostingHost}/__/auth/:path*`,
      },
    ];
  },
};

export default nextConfig;

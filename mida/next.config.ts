import type { NextConfig } from 'next';

// Static export: the same build is served as a PWA (any static host / Vercel)
// and bundled inside the Android APK by Capacitor.
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};
export default nextConfig;

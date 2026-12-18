import type { NextConfig } from 'next'

// Every page is private and per-request (sign-in check), so the app uses classic
// dynamic rendering with a 60s data cache rather than Cache Components.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
}

export default nextConfig

import type { NextConfig } from "next";

const extraAllowedDevOrigins =
  process.env.NEXT_ALLOWED_DEV_ORIGINS?.split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean) ?? [];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // In dev, Next validates requests to /_next/* (CSS, JS, HMR). If you open the app via a
  // forwarded URL, Codespace, or tunnel, the browser origin may not match localhost and
  // those assets can return 403 while HTML still loads — the page looks unstyled.
  // Add hosts you use: NEXT_ALLOWED_DEV_ORIGINS=my.preview.host,*.example.com
  allowedDevOrigins: [
    "127.0.0.1",
    "*.github.dev",
    "*.app.github.dev",
    "*.githubpreview.dev",
    "*.vercel.app",
    "*.e2b.app",
    "*.ngrok.io",
    "*.ngrok-free.app",
    "*.trycloudflare.com",
    "*.loca.lt",
    "*.cursor.sh",
    "*.cursor.com",
    ...extraAllowedDevOrigins
  ]
};

export default nextConfig;

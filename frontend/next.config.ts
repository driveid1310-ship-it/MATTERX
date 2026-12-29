import type { NextConfig } from "next";

function getConnectSources(): string {
  const rawApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  const sources = new Set<string>(["'self'", "https://accounts.google.com"]);

  if (rawApiUrl) {
    try {
      const origin = new URL(rawApiUrl).origin;
      sources.add(origin);
      if (origin === "http://localhost:8000") {
        sources.add("http://127.0.0.1:8000");
      } else if (origin === "http://127.0.0.1:8000") {
        sources.add("http://localhost:8000");
      }
    } catch {
      sources.add("http://localhost:8000");
      sources.add("http://127.0.0.1:8000");
    }
  } else {
    sources.add("http://localhost:8000");
    sources.add("http://127.0.0.1:8000");
  }

  return Array.from(sources).join(" ");
}

const isDev = process.env.NODE_ENV !== "production";
const scriptSrc = isDev
  ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com"
  : "script-src 'self' 'unsafe-inline' https://accounts.google.com";

const cspPolicy = [
  "default-src 'self'",
  scriptSrc,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https://lh3.googleusercontent.com",
  "font-src 'self' data:",
  "frame-src 'self' https://accounts.google.com",
  `connect-src ${getConnectSources()}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const backendProxyTarget = (
  process.env.BACKEND_INTERNAL_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendProxyTarget}/api/v1/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Content-Security-Policy", value: cspPolicy },
        ],
      },
    ];
  },
};

export default nextConfig;

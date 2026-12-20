import type { NextConfig } from "next";

function getConnectSources(): string {
  const rawApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  const sources = new Set<string>(["'self'"]);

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
  ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
  : "script-src 'self' 'unsafe-inline'";

const cspPolicy = [
  "default-src 'self'",
  scriptSrc,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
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
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Content-Security-Policy", value: cspPolicy },
        ],
      },
    ];
  },
};

export default nextConfig;

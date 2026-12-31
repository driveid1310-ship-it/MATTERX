import type { Metadata } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import { AuthProvider } from "@/components/layout/AuthProvider";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://matterx.vercel.app"),
  title: {
    default: "MATTERX | Material Science & Transformation Intelligence Platform",
    template: "%s | MATTERX",
  },
  description:
    "Understand every material. Discover what it can become. Explore material composition, dissolution, degradation, decomposition, separation, recycling, and transformation pathways.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/brand/matterx-mark.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.svg",
    apple: "/brand/matterx-mark.svg",
  },
  openGraph: {
    title: "MATTERX | Material Science & Transformation Intelligence Platform",
    description:
      "Open, source-attributed material-science index connecting molecular identity, sourced engineering properties, lifecycle boundaries, and non-operational transformation pathways.",
    url: "https://matterx.vercel.app",
    siteName: "MATTERX",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "MATTERX | Material Science & Transformation Intelligence Platform",
    description:
      "Source-attributed material dossiers, transformation pathways, provenance, and grounded research intelligence.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} ${instrumentSerif.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased bg-canvas text-ink">
        <ThemeProvider>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

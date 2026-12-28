import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        subtle: "var(--bg-subtle)",
        ink: {
          DEFAULT: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
        },
        line: {
          DEFAULT: "var(--border-default)",
          strong: "var(--border-strong)",
        },
        brand: {
          DEFAULT: "var(--accent-primary)",
          hover: "var(--accent-primary-hover)",
          soft: "var(--accent-primary-soft)",
          fg: "var(--accent-primary-fg)",
        },
        copper: {
          DEFAULT: "var(--accent-copper)",
          soft: "var(--accent-copper-soft)",
        },
        graphite: {
          950: "#101214",
          900: "#171a1d",
          850: "#1f2428",
          800: "#262c31",
          700: "#2a3036",
          600: "#3b434b",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      boxShadow: {
        panel: "0 1px 2px 0 rgba(15, 23, 42, 0.05)",
        elevated: "0 4px 16px -4px rgba(15, 23, 42, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;

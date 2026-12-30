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
        warning: {
          DEFAULT: "var(--accent-warning)",
          soft: "var(--accent-warning-soft)",
          fg: "var(--accent-warning-fg)",
        },
        hazard: {
          DEFAULT: "var(--accent-hazard)",
          soft: "var(--accent-hazard-soft)",
          fg: "var(--accent-hazard-fg)",
        },
        graphite: {
          950: "#0E1116",
          900: "#171C23",
          850: "#1F2630",
          800: "#242C37",
          700: "#2A323D",
          600: "#3A4554",
        },
      },
      borderRadius: {
        sm: "2px",
        md: "4px",
        lg: "6px",
        xl: "6px",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-instrument-serif)", "Georgia", "serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      boxShadow: {
        panel: "var(--shadow-panel)",
        elevated: "var(--shadow-elevated)",
      },
    },
  },
  plugins: [],
};

export default config;

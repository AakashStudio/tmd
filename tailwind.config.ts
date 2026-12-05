import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Oracle Sans"', "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "Roboto", "sans-serif"],
      },
      colors: {
        background: "var(--bg-primary)",
        foreground: "var(--text-primary)",
        // Oracle Redwood-Inspired Dark Neutral & Gold Tokens
        redwood: {
          canvas: "#121110",
          surface: "#191816",
          elevated: "#22201d",
          border: "#2e2c28",
          text: "#f5f4f2",
          secondary: "#c9c6c1",
          muted: "#959088",
          accent: "#FFC629",
          accentDark: "#D49B27",
        },
        aura: {
          gold: "#FFC629",
          amber: "#F59E0B",
          metallic: "#D4AF37",
          dark: "#121110",
          surface: "#191816",
          elevated: "#22201d",
          border: "#2e2c28",
          muted: "#959088",
        },
      },
      // Redwood Design System Curvature Scale (clean, restrained, architectural)
      borderRadius: {
        none: "0px",
        sm: "4px",
        DEFAULT: "6px",
        md: "6px",
        lg: "8px",
        xl: "10px",
        "2xl": "12px",
        "3xl": "14px",
        full: "9999px",
      },
    },
  },
  plugins: [],
};
export default config;

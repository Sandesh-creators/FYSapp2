import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // Plus Jakarta Sans is loaded via next/font in src/app/layout.tsx
        // and exposed as the --font-sans CSS variable on <body>.
        sans: ["var(--font-sans)", ...defaultTheme.fontFamily.sans],
        mono: [...defaultTheme.fontFamily.mono],
      },
      colors: {
        brand: {
          50: "#eef6ff",
          100: "#d9eaff",
          200: "#bcdaff",
          300: "#8ec3ff",
          400: "#59a1ff",
          500: "#327dff",
          600: "#1b5ef5",
          700: "#1549e1",
          800: "#183cb6",
          900: "#1a378f",
          950: "#142357",
        },
      },
      keyframes: {
        // Subtle entrance animations (no animation library needed).
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeInFast: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        scaleIn: {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fadeIn 180ms ease-out both",
        "fade-in-fast": "fadeInFast 100ms ease-out both",
        "scale-in": "scaleIn 160ms ease-out both",
        "slide-up": "slideUp 200ms ease-out both",
      },
    },
  },
  plugins: [],
};
export default config;

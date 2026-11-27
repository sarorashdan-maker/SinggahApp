import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#090D16",
        midnight: "#111827",
        amberGlow: "#F59E0B",
        tealPulse: "#14B8A6",
      },
      keyframes: {
        foilShimmer: {
          "0%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
          "100%": { backgroundPosition: "0% 50%" },
        },
        lurePulse: {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.08)", opacity: "0.85" },
        },
      },
      animation: {
        "foil-shimmer": "foilShimmer 3s linear infinite",
        "lure-pulse": "lurePulse 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;

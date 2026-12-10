import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        alabaster: "#FDFBFC",
        line: "#ECE6EA",
        olive: { DEFAULT: "#7286D3", soft: "#5C70BF", tint: "#EEF0FA" },
        rose: { DEFAULT: "#E2ABB7", tint: "#FBF0F3", deep: "#9A4A5E" },
        carbon: "#1E1E24",
        taupe: "#6E6860",
      },
      fontFamily: {
        display: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: { soft: "0 1px 2px rgba(28,27,26,.04), 0 8px 24px -12px rgba(28,27,26,.08)" },
    },
  },
  plugins: [],
};
export default config;

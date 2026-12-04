import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#182321",
        muted: "#687672",
        canvas: "#f5f7f5",
        line: "#e4eae6",
        brand: { DEFAULT: "#236b56", dark: "#174b3d", soft: "#e8f3ee" },
      },
      boxShadow: { panel: "0 12px 40px rgba(23, 48, 39, .06)" },
    },
  },
  plugins: [],
};
export default config;
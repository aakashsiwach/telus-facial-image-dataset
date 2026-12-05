import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#182321",
        muted: "#687672",
        line: "#e4eae6",
        brand: "#236b56",
      },
    },
  },
  plugins: [],
};
export default config;
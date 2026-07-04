import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eefdf6",
          100: "#d6f9e7",
          500: "#10b77f",
          600: "#0c9a69",
          700: "#0a7d56",
        },
      },
    },
  },
  plugins: [],
};
export default config;

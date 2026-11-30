import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#effaf8",
          100: "#d8f2ed",
          600: "#0f766e",
          700: "#0f766e",
          800: "#115e59",
        },
        navy: "#0f172a",
      },
      boxShadow: {
        card: "0 12px 40px -24px rgba(15, 23, 42, .2)",
      },
    },
  },
  plugins: [],
};

export default config;

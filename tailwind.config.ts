import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#101827",
        paper: "#f7f8fb",
        brand: "#176b5b"
      },
      boxShadow: {
        soft: "0 18px 50px rgba(15, 23, 42, 0.07)"
      }
    }
  },
  plugins: []
};

export default config;

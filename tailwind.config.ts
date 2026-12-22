import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "#F8F5F0",
        maroon: {
          DEFAULT: "#3A1319",
          dark: "#250B0F",
          light: "#5C212A",
        },
      },
    },
  },
  plugins: [],
};
export default config;

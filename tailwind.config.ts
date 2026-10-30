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
        background: "var(--background)",
        foreground: "var(--foreground)",
        kosmo: {
          navy: "#16202A",
          "navy-light": "#223040",
          green: "#10B981",
          "green-dark": "#059669",
          mist: "#F4F7F6",
        },
      },
    },
  },
  plugins: [],
};
export default config;

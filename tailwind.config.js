/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ptn: {
          navy: "#070d18",
          surface: "#0d1526",
          surface2: "#131d33",
          border: "#1e2d4a",
          gold: "#d4a843",
          "gold-dim": "#a07c2e",
          text: "#e8eaf0",
          text2: "#9ba3b8",
          muted: "#5a6380",
        },
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

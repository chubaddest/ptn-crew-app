/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ptn: {
          navy: "#050a14",
          surface: "#0a1220",
          surface2: "#0f1a2e",
          surface3: "#141f35",
          border: "#1a2744",
          gold: "#d4a843",
          "gold-dim": "#a07c2e",
          text: "#e4e8f0",
          text2: "#8a94ab",
          muted: "#4a5570",
          blue: "#5b7cfd",
          green: "#2dd4a8",
          red: "#ef4444",
          teal: "#2dd4bf",
        },
      },
      fontFamily: {
        sans: ["Space Grotesk", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      boxShadow: {
        glow: "0 0 20px rgba(212, 168, 67, 0.15)",
        "glow-strong": "0 0 40px rgba(212, 168, 67, 0.25)",
        "glow-blue": "0 0 20px rgba(91, 124, 253, 0.15)",
      },
    },
  },
  plugins: [],
};

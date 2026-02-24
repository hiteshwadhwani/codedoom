/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        doom: {
          bg: "#0a0a0a",
          card: "#1a1a2e",
          accent: "#e94560",
          success: "#0f3460",
          text: "#eaeaea",
          muted: "#6b7280",
          border: "#2a2a3e",
        },
      },
    },
  },
  plugins: [],
};

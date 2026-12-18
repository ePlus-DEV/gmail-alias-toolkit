/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
    "../src/components/motion/theme-toggle.tsx",
    "../src/components/motion/action-swap.tsx",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        surface: {
          DEFAULT: "#ffffff",
          muted: "#f8fafc",
          dark: "#111318",
          "dark-card": "#191b21",
          "dark-elevated": "#20232b",
        },
      },
      boxShadow: {
        glow: "0 24px 80px rgba(37, 99, 235, 0.22)",
      },
    },
  },
  plugins: [],
};

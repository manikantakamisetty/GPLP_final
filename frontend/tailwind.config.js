/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#1D4ED8",
        "primary-container": "#1E40AF",
        "primary-soft": "#EFF6FF",
        success: "#047857",
        "success-soft": "#DCFCE7",
        error: "#DC2626",
        surface: "#F8FAFC",
        "surface-card": "#FFFFFF",
        "surface-low": "#F1F5F9",
        "outline-variant": "#E2E8F0",
        "on-surface": "#0F172A",
        "on-surface-variant": "#475569",
        outline: "#64748B",
      },
      fontFamily: {
        display: ['"Red Hat Display"', "sans-serif"],
        sans: ["Commissioner", "sans-serif"],
        mono: ['"Source Code Pro"', "monospace"],
      },
      boxShadow: {
        card: "0 2px 12px rgba(15, 23, 42, 0.04)",
        assistant: "0 4px 14px rgba(29, 78, 216, 0.25)",
      },
    },
  },
  plugins: [],
};

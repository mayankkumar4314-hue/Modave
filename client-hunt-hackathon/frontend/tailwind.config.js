/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        modave: {
          bg: "#FFF9F5",
          cream: "#F7EFE7",
          pink: "#E8A6B5",
          rose: "#B76E79",
          ink: "#252124",
          muted: "#81777A",
          border: "#EADFD7",
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        atelier: "0 14px 40px -12px rgba(37, 33, 36, 0.08)",
        card: "0 6px 24px -8px rgba(37, 33, 36, 0.06)",
      },
    },
  },
  plugins: [],
};

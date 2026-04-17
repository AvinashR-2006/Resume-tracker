export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: "#534AB7",
        streak: "#1D9E75",
        warning: "#EF9F27",
        ink: "#0F1120",
        panel: "#171A2B"
      },
      boxShadow: {
        glow: "0 18px 45px rgba(83, 74, 183, 0.35)"
      },
      borderRadius: {
        panel: "1.5rem"
      }
    }
  },
  plugins: []
};

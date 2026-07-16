import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "#0B0B0D",
          surface: "#131316",
          raised: "#1B1B1F",
        },
        border: {
          DEFAULT: "#232327",
          strong: "#2E2E33",
        },
        text: {
          primary: "#EDEDEF",
          secondary: "#9A9AA2",
          muted: "#5F5F66",
        },
        accent: {
          DEFAULT: "#6E6BF5",
          muted: "#3A3878",
        },
        danger: "#E5584F",
        success: "#4FAE7D",
        warning: "#D9A441",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      borderRadius: {
        card: "12px",
      },
    },
  },
  plugins: [],
};
export default config;

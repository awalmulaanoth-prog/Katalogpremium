import type { Config } from "tailwindcss";

const c = (v: string) => `rgb(var(--${v}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: c("background"),
        surface: c("surface"),
        card: c("card"),
        foreground: c("foreground"),
        muted: c("muted"),
        primary: c("primary"),
        secondary: c("secondary"),
        accent: c("accent"),
        destructive: c("destructive"),
        success: c("success"),
        border: "var(--border)",
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      borderRadius: { xl: "1rem", "2xl": "1.5rem" },
      boxShadow: {
        glow: "0 0 32px -8px rgb(var(--primary) / 0.55)",
        card: "0 8px 30px -12px rgb(0 0 0 / 0.5)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, rgb(var(--primary)), rgb(var(--secondary)) 55%, rgb(var(--accent)))",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: { shimmer: "shimmer 1.6s infinite" },
    },
  },
  plugins: [],
};

export default config;

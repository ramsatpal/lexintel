// LexIntel brand system (British Racing Green). Colours are defined once, as CSS variables in
// src/input.css; use these token names in markup, never raw Tailwind palette colours or hex values.
const v = (name) => `rgb(var(--lx-${name}) / <alpha-value>)`;
module.exports = {
  content: ["./src/index.src.html"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: v("primary"), hover: v("primary-hover") },
        secondary: v("secondary"),
        accent: v("accent"),
        canvas: v("canvas"),
        surface: { DEFAULT: v("surface"), alt: v("surface-alt") },
        line: v("line"),
        ink: v("ink"),
        muted: v("muted"),
        disabled: v("disabled"),
        inverse: v("inverse"),
        success: v("success"),
        warning: { DEFAULT: v("warning"), ink: v("warning-ink") },
        error: v("error"),
        info: v("info"),
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        serif: ["Merriweather", "Georgia", "serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};

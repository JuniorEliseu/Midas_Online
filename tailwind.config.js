/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        blue: {
          50: 'hsla(var(--theme-hue), 80%, 95%, 1)',
          100: 'hsla(var(--theme-hue), 80%, 90%, 1)',
          400: 'hsl(var(--theme-hue), 80%, 65%)',
          500: 'hsl(var(--theme-hue), var(--theme-saturation), var(--theme-lightness-start))',
          600: 'hsl(var(--theme-hue), var(--theme-saturation), var(--theme-lightness-end))',
          700: 'hsl(var(--theme-hue), 80%, 35%)',
          800: 'hsl(var(--theme-hue), 80%, 25%)',
          900: 'hsla(var(--theme-hue), 80%, 20%, 1)',
          950: 'hsla(var(--theme-hue), 80%, 10%, 1)',
        },
        indigo: {
          50: 'hsla(var(--theme-hue), 80%, 95%, 1)',
          100: 'hsla(var(--theme-hue), 80%, 90%, 1)',
          400: 'hsl(var(--theme-hue), 80%, 70%)',
          500: 'hsl(var(--theme-hue), var(--theme-saturation), var(--theme-lightness-end))',
          600: 'hsl(var(--theme-hue), 80%, 45%)',
          700: 'hsl(var(--theme-hue), 80%, 40%)',
          800: 'hsl(var(--theme-hue), 80%, 30%)',
          900: 'hsla(var(--theme-hue), 80%, 20%, 1)',
          950: 'hsla(var(--theme-hue), 80%, 10%, 1)',
        },
        dark: {
          bg: '#0A0A0A',
          card: '#121212',
          border: '#222222',
          hover: '#1A1A1A',
          accent: '#2A2A2A',
        },
        gold: {
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
        },
        brand: {
          primary: 'hsl(var(--theme-hue), var(--theme-saturation), var(--theme-lightness-start))',
          secondary: 'hsl(var(--theme-hue), var(--theme-saturation), var(--theme-lightness-end))',
          emerald: '#10B981',
          rose: '#F43F5E',
          amber: '#F59E0B',
          cyan: '#06B6D4',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Outfit', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'glow-primary': '0 0 20px -5px hsla(var(--theme-hue), var(--theme-saturation), var(--theme-lightness-start), 0.5)',
        'glow-gold': '0 0 20px -5px rgba(245, 158, 11, 0.5)',
        'glow-emerald': '0 0 20px -5px rgba(16, 185, 129, 0.5)',
        'glow-purple': '0 0 20px -5px rgba(139, 92, 246, 0.5)',
        'glow-theme': '0 0 20px -5px hsla(var(--theme-hue), var(--theme-saturation), var(--theme-lightness-start), 0.5)',
      },
      backgroundImage: {
        'theme-gradient': 'linear-gradient(135deg, hsl(var(--theme-hue), var(--theme-saturation), var(--theme-lightness-start)) 0%, hsl(var(--theme-hue), var(--theme-saturation), var(--theme-lightness-end)) 100%)',
        'theme-gradient-soft': 'linear-gradient(135deg, hsla(var(--theme-hue), var(--theme-saturation), var(--theme-lightness-start), 0.1) 0%, hsla(var(--theme-hue), var(--theme-saturation), var(--theme-lightness-end), 0.05) 100%)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}

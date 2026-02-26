/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fefdf7',
          100: '#fdf9e7',
          200: '#f9f1c2',
          300: '#f4e68d',
          400: '#f0d958',
          500: '#C89B3C', // Main gold
          600: '#b8862b',
          700: '#9a6d1f',
          800: '#7d5519',
          900: '#5c3e11',
        },
        dark: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1a1a1a', // Deep black
          850: '#141414', // Darker black
          900: '#0a0a0a', // Deepest black
          950: '#000000', // Pure black
        },
        gold: {
          50: '#fefdf7',
          100: '#fdf9e7',
          200: '#f9f1c2',
          300: '#f4e68d',
          400: '#f0d958',
          500: '#C89B3C', // Main gold
          600: '#b8862b',
          700: '#9a6d1f',
          800: '#7d5519',
          900: '#5c3e11',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      animation: {
        'glow': 'glow 2s ease-in-out infinite alternate',
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'slide-in-left': 'slideInLeft 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'pulse-glow': 'pulseGlow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        glow: {
          '0%': { 
            boxShadow: '0 0 5px #C89B3C, 0 0 10px #C89B3C, 0 0 15px #C89B3C',
          },
          '100%': { 
            boxShadow: '0 0 10px #C89B3C, 0 0 20px #C89B3C, 0 0 30px #C89B3C',
          }
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' }
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' }
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' }
        },
        pulseGlow: {
          '0%, 100%': { 
            boxShadow: '0 0 5px rgba(200, 155, 60, 0.5)',
          },
          '50%': { 
            boxShadow: '0 0 20px rgba(200, 155, 60, 0.8), 0 0 30px rgba(200, 155, 60, 0.6)',
          }
        }
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'card-gradient': 'linear-gradient(145deg, rgba(26, 26, 26, 0.8), rgba(10, 10, 10, 0.9))',
        'button-gradient': 'linear-gradient(145deg, #C89B3C, #b8862b)',
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
} 
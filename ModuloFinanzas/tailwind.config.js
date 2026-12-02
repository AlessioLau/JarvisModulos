/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        jarvis: {
          dark: '#0b0f19',
          card: '#1e293b',
          border: '#334155',
          cyan: '#06b6d4',
          neon: '#22d3ee',
          duoGreen: '#58cc02',
          duoGreenDark: '#46a302',
          duoYellow: '#ffc800',
          duoOrange: '#ff9600',
          duoBlue: '#1cb0f6',
          duoPurple: '#ce82ff',
          duoRed: '#ff4b4b'
        }
      },
      boxShadow: {
        'duo-green': '0 4px 0 #46a302',
        'duo-emerald': '0 4px 0 #059669',
        'duo-cyan': '0 4px 0 #0891b2',
        'duo-yellow': '0 4px 0 #d97706',
        'duo-red': '0 4px 0 #dc2626',
        'duo-purple': '0 4px 0 #7e22ce',
        'duo-gray': '0 4px 0 #1e293b'
      },
      keyframes: {
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' }
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-4px)' },
          '75%': { transform: 'translateX(4px)' }
        }
      },
      animation: {
        bounceSubtle: 'bounceSubtle 2.2s infinite ease-in-out',
        fadeIn: 'fadeIn 0.22s ease-out',
        shake: 'shake 0.3s ease-in-out'
      }
    },
  },
  plugins: [],
}

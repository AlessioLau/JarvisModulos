/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      boxShadow: {
        'duo-green': '0 4px 0 #46a302',
        'duo-emerald': '0 4px 0 #059669',
        'duo-cyan': '0 4px 0 #0891b2',
        'duo-purple': '0 4px 0 #7e22ce',
        'duo-amber': '0 4px 0 #b45309',
        'duo-rose': '0 4px 0 #be123c',
        'duo-orange': '0 4px 0 #c2410c'
      },
      keyframes: {
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' }
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        }
      },
      animation: {
        bounceSubtle: 'bounceSubtle 2.2s infinite ease-in-out',
        fadeIn: 'fadeIn 0.2s ease-out'
      }
    },
  },
  plugins: [],
}

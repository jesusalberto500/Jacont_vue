/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#273e50',
          dark: '#1d2f3d',
          light: '#3d5870'
        },
        accent: {
          DEFAULT: '#00e0c7',
          strong: '#00b3a0',
          soft: '#e6fffb'
        },
        canvas: '#f9fafb'
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'system-ui', 'Avenir', 'Helvetica', 'Arial', 'sans-serif']
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.05)',
        panel: '0 20px 40px rgba(15, 23, 42, 0.18)'
      },
      borderRadius: {
        xl2: '1rem'
      }
    },
  },
  plugins: [],
}

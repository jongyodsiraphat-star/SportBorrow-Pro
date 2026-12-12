/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Kanit', 'sans-serif'] },
      colors: {
        brand: {
          blue: '#1E3A8A',
          lightBlue: '#3B82F6',
          orange: '#F97316',
          orangeHover: '#EA580C',
          dark: '#0F172A',
          bg: '#F8FAFC'
        }
      }
    }
  },
  plugins: []
};

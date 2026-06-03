/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        heading: ['Space Grotesk', 'sans-serif'],
      },
      colors: {
        navy: '#0D1B2A',
        card: '#1A2B3C',
        electric: '#00A8FF',
        neon: '#00FF9C',
        amber: '#F59E0B',
        steel: '#6B8CAE',
      },
      boxShadow: {
        'card-hover': '0 0 20px rgba(0, 168, 255, 0.15)',
      },
    },
  },
  plugins: [],
}

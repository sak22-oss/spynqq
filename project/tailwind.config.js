/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        spynq: {
          bg: '#1a0518',
          primary: '#ff6ba0',
          accent: '#f5c542',
          dark: '#120410',
          card: '#2a0d26',
          border: '#3d1538',
          muted: '#8a5a7a',
          light: '#f0d4e8',
        },
      },
      fontFamily: {
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

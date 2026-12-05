/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        leaf: {
          DEFAULT: '#2E6F40',
          dark: '#225430',
          light: '#E8F3EB',
        },
        cream: {
          DEFAULT: '#FAF6EE',
          card: '#FFFDF8',
          border: '#E7DFCE',
        },
        harvest: {
          DEFAULT: '#E67E22',
          dark: '#C96612',
          light: '#FDF1E5',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};

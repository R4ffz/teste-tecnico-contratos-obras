export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#faf8f4',
        ink: {
          DEFAULT: '#1c1b18',
          50: '#f7f6f3',
          100: '#edebe6',
          200: '#d8d4cb',
          300: '#b8b1a3',
          400: '#938a78',
          500: '#766c5b',
          600: '#5d5547',
          700: '#4b443a',
          800: '#3d3832',
          900: '#1c1b18',
        },
        signature: {
          DEFAULT: '#c2611d',
          50: '#fdf4ec',
          100: '#f9e3cf',
          200: '#f2c39c',
          300: '#ea9d63',
          400: '#e07d3a',
          500: '#c2611d',
          600: '#a44e16',
          700: '#833c15',
          800: '#6a3216',
          900: '#582c16',
        },
      },
      fontFamily: {
        display: ['Sora', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(28,27,24,0.06), 0 8px 24px -12px rgba(28,27,24,0.18)',
      },
      borderRadius: {
        xl2: '1rem',
      },
    },
  },
  plugins: [],
};

/** Design tokens: deep navy sidebar, indigo brand, soft grey canvas, violet accent. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'] },
      colors: {
        navy: { 950: '#070C22', 900: '#0B1230', 800: '#121B42', 700: '#1B2760', 600: '#2A3880' },
        brand: { 50: '#EEF2FF', 100: '#E0E7FF', 200: '#C7D2FE', 500: '#6366F1', 600: '#4F46E5', 700: '#4338CA' },
        canvas: '#F4F6FB',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.05)',
        pop: '0 16px 40px -12px rgba(16,24,40,.25)',
      },
      keyframes: {
        pop: { '0%': { opacity: 0, transform: 'translateY(6px) scale(.98)' }, '100%': { opacity: 1, transform: 'none' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: { pop: 'pop .16s ease-out' },
    },
  },
  plugins: [],
};

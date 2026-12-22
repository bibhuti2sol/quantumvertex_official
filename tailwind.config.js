/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        jakarta: ['Inter Tight', 'Georgia', 'serif'],
        dm: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        bg: {
          primary: '#D8D2EA',
          secondary: '#E6E2F2',
          card: '#F6F4FB',
        },
        accent: {
          cyan: '#8A57D6',
          amber: '#A67BE6',
          violet: '#6D3FBF',
        },
        brand: {
          text: '#2A2144',
          secondary: '#5E5680',
          muted: '#8A83A8',
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-hero': 'linear-gradient(135deg, #D8D2EA 0%, #E6E2F2 50%, #D8D2EA 100%)',
        'gradient-cyan': 'linear-gradient(135deg, #8A57D6, #8A57D6)',
        'gradient-card': 'linear-gradient(135deg, rgba(138,87,214,0.08), rgba(109,63,191,0.08))',
      },
      animation: {
        'float': 'floatY 6s ease-in-out infinite',
        'float-delayed': 'floatY2 8s ease-in-out infinite -2s',
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite',
        'spin-slow': 'spinSlow 20s linear infinite',
        'shimmer': 'shimmer 4s linear infinite',
        'fade-up': 'fadeInUp 0.8s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards',
      },
      keyframes: {
        floatY: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        floatY2: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(138,87,214,0.2)' },
          '50%': { boxShadow: '0 0 40px rgba(138,87,214,0.5)' },
        },
        spinSlow: {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        fadeInUp: {
          from: { opacity: '0', transform: 'translateY(32px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      boxShadow: {
        'glow-cyan': '0 0 40px rgba(138,87,214,0.15)',
        'glow-amber': '0 0 40px rgba(166,123,230,0.15)',
        'glow-violet': '0 0 40px rgba(109,63,191,0.15)',
        'card': '0 8px 32px rgba(90,70,150,0.35)',
        'card-hover': '0 24px 60px rgba(90,70,150,0.45)',
      },
      borderRadius: {
        '2xl': '0.875rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
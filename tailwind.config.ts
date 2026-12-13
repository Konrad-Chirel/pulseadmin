import type { Config } from 'tailwindcss';

const config: Config = {
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#F6F5F1',
        'on-background': '#14161C',
        surface: '#FFFFFF',
        'on-surface': '#14161C',
        'surface-subtle': '#FAFAF7',
        'on-surface-subtle': '#14161C',
        'surface-muted': '#F1EFE9',
        'on-surface-muted': '#14161C',
        'border-hairline': '#E7E5DE',
        'border-strong': '#D9D6CC',
        'border-hover': '#B9B5A8',
        'border-danger': '#E9B8B1',
        gridline: '#EFEDE6',
        primary: '#2547D0',
        'on-primary': '#FFFFFF',
        'primary-hover': '#1E3A8A',
        'primary-pressed': '#182F70',
        'primary-light': '#9DB0EE',
        'primary-wash': '#EAEFFC',
        'on-primary-wash': '#1E3A8A',
        'accent-tangerine': '#E8643A',
        success: '#1F7A55',
        'success-container': '#E6F3EC',
        'on-success-container': '#1F7A55',
        warning: '#A6690C',
        'warning-container': '#FBF1DD',
        'on-warning-container': '#9B620B',
        danger: '#B4362A',
        'danger-container': '#FBE9E6',
        'on-danger-container': '#B4362A',
        info: '#2547D0',
        'info-container': '#EAEFFC',
        'on-info-container': '#2547D0',
        ink: '#14161C',
        'ink-secondary': '#555B66',
        'ink-muted': '#8A8F98',
      },
      borderRadius: {
        badge: '6px',
        control: '10px',
        card: '14px',
      },
      fontFamily: {
        sans: ['var(--font-plus-jakarta)', 'system-ui', 'sans-serif'],
        display: ['var(--font-plus-jakarta)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-ibm-plex-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20, 22, 28, 0.04)',
        elevated: '0 12px 32px rgba(20, 22, 28, 0.12)',
      },
    },
  },
  plugins: [],
};

export default config;

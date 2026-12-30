import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0a1513',
        emeraldGlass: '#0f241f',
        petalRose: '#fda4af',
        saffronGold: '#f59e0b',
        sageMint: '#6ee7b7',
      },
      backdropBlur: {
        glass: '22px',
      },
    },
  },
  plugins: [],
};

export default config;

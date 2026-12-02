import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://likr715.github.io',

  /* 保留现有 URL：coming-soon.astro → /coming-soon.html，
     portfolio/index.astro → /portfolio/index.html，链接一条都不用改。 */
  build: { format: 'file' },

  /* 开发工具条会盖在页面上，影响和现版对照 */
  devToolbar: { enabled: false },

  integrations: [react()],
});

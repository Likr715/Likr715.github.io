import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://likr715.github.io',

  /* 必须用默认的 directory 格式：file 会把 portfolio/index.astro 压成
     /portfolio.html，现有目录式 URL（/portfolio/、/portfolio/projects/…/）
     和页面间的相对链接都会断。404 会照常输出成 404.html。 */
  build: { format: 'directory' },

  /* 开发工具条会盖在页面上，影响和现版对照 */
  devToolbar: { enabled: false },

  integrations: [react()],
});

import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import katex from 'katex';

function renderMath(node, context) {
  const value = katex.renderToString(node.value, {
    displayMode: node.type === 'math',
    strict: 'ignore',
  });
  context.replaceNode(node, { type: 'html', value });
}

export default defineConfig({
  site: 'https://JYuCao.github.io',
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    processor: satteri({
      features: { math: true },
      mdastPlugins: [{ name: 'katex', math: renderMath, inlineMath: renderMath }],
    }),
    shikiConfig: {
      theme: 'github-dark-default',
      wrap: true,
    },
  },
});

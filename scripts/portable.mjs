import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { build } from 'vite';

// Use the same entry point as the web and Capacitor builds. This static
// version runs directly from disk, including all artwork, fonts and music.
const track = await readFile('public/music.mp3', 'base64');
const { output } = await build({
  define: { 'import.meta.env.VITE_OFFLINE_MUSIC': JSON.stringify('data:audio/mpeg;base64,' + track) },
  build: {
    write: false,
    copyPublicDir: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } }
  }
});
const js = output.find(asset => asset.isEntry).code;
const css = output.find(asset => asset.fileName.endsWith('.css')).source;
const licenses = await readFile('public/licenses.txt', 'utf8');
const page = (await readFile('index.html', 'utf8'))
  .replace('</head>', () => `<style>${css}</style>\n</head>`)
  .replace('<script type="module" src="/src/main.jsx"></script>',
    () => `<script>${js.replace(/<\/script/gi, '<\\/script')}</script>`)
  .replace('</body>', () => `<!--\n${licenses}\n-->\n</body>`);
if (!page.includes('data:audio/mpeg;base64,') || !page.includes('<script>')) {
  throw new Error('Missing inline game entry point or music');
}
await mkdir('portable', { recursive: true });
await writeFile('portable/Noombineh-Christmas.html', page);

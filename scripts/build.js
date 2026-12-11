/**
 * Build du front : JSX -> JS minifié (esbuild), classes Tailwind -> CSS minifié,
 * copie de la police. Résultat dans public/assets/ (ignoré par git).
 *
 *   npm run build          build de production
 *   npm run build -- --watch   reconstruit à chaque modification
 */
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const out = path.join(root, 'public', 'assets');
const watch = process.argv.includes('--watch');

fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });

// Police (sous-ensembles latin et latin étendu)
const fontDir = path.join(root, 'node_modules', '@fontsource-variable', 'bricolage-grotesque', 'files');
for (const sub of ['latin', 'latin-ext']) {
  fs.copyFileSync(path.join(fontDir, `bricolage-grotesque-${sub}-wght-normal.woff2`), path.join(out, 'fonts', `bricolage-grotesque-${sub}.woff2`));
}

// CSS Tailwind
const tw = spawn(
  process.execPath,
  [require.resolve('tailwindcss/lib/cli.js'), '-i', 'src/client/styles.css', '-o', 'public/assets/app.css', '--minify', ...(watch ? ['--watch'] : [])],
  { cwd: root, stdio: 'inherit' },
);

// JavaScript
const options = {
  entryPoints: { site: 'src/client/site.jsx', admin: 'src/client/admin.jsx' },
  outdir: out,
  bundle: true,
  minify: !watch,
  sourcemap: watch,
  jsx: 'automatic',
  target: ['es2020'],
  define: { 'process.env.NODE_ENV': watch ? '"development"' : '"production"' },
  logLevel: 'info',
  absWorkingDir: root,
};

(async () => {
  if (watch) {
    const ctx = await esbuild.context(options);
    await ctx.watch();
  } else {
    await esbuild.build(options);
    tw.on('exit', (code) => process.exit(code ?? 0));
  }
})().catch(() => process.exit(1));

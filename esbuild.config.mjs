import esbuild from 'esbuild';

const isProd = process.argv.includes('production');

esbuild.build({
  entryPoints: ['main.ts'],
  bundle: true,
  minify: isProd,
  sourcemap: !isProd,
  target: 'es2020',
  platform: 'browser',
  format: 'cjs',
  outfile: 'main.js',
  external: ['obsidian', '@codemirror/state', '@codemirror/view'],
}).catch(() => process.exit(1));

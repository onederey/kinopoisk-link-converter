import esbuild from 'esbuild';
import path from 'path';

const isProd = process.argv.includes('production');

const config = {
  entryPoints: ['main.ts'],
  bundle: true,
  minify: isProd,
  sourcemap: !isProd,
  target: 'es2020',
  platform: 'browser',
  format: 'iife',
  outfile: 'main.js',
  external: ['obsidian'],
};

esbuild.build(config).catch(() => process.exit(1));

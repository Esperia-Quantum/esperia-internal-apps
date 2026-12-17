// Bundles Cloud Functions into dist/ with esbuild.
// Workspace packages (@esperia/*) are inlined; npm dependencies stay external
// and are listed in a generated dist/package.json so Cloud Build can install them.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import chalk from 'chalk';
import * as esbuild from 'esbuild';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outdir = path.join(root, 'dist');
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

/** @type {import('esbuild').BuildOptions} */
export const buildOptions = {
  entryPoints: [path.join(root, 'src/index.ts')],
  outfile: path.join(outdir, 'index.js'),
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: true,
  external: Object.keys(pkg.dependencies ?? {}),
  logLevel: 'warning',
};

export async function writeDeployManifest() {
  await mkdir(outdir, { recursive: true });
  const manifest = {
    name: 'esperia-functions',
    private: true,
    type: 'module',
    main: 'index.js',
    engines: { node: '22' },
    dependencies: pkg.dependencies,
  };
  await writeFile(path.join(outdir, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  const started = performance.now();
  await writeDeployManifest();
  await esbuild.build(buildOptions);
  const ms = Math.round(performance.now() - started);
  console.log(
    `${chalk.green('✔')} Functions bundled to ${chalk.cyan('dist/')} ${chalk.dim(`(${ms}ms)`)}`,
  );
}

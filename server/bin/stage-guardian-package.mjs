#!/usr/bin/env node
import { chmod, copyFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const manifest = new URL('./guardian-package.json', import.meta.url);
const { files: runtime } = JSON.parse(await readFile(manifest, 'utf8'));

const [destination, ...extra] = process.argv.slice(2);
if (!destination || extra.length) {
  console.error('Usage: node bin/stage-guardian-package.mjs NEW_DIRECTORY');
  process.exitCode = 1;
} else {
  const root = path.resolve(destination);
  try {
    await mkdir(root);
    for (const name of runtime) {
      const target = path.join(root, name);
      await mkdir(path.dirname(target), { recursive: true });
      await copyFile(new URL(`../${name}`, import.meta.url), target);
    }
    await copyFile(new URL('./guardian-package.json', import.meta.url), path.join(root, 'package.json'));
    await copyFile(new URL('./guardian-npm-README.md', import.meta.url), path.join(root, 'README.md'));
    await copyFile(new URL('../../LICENSE', import.meta.url), path.join(root, 'LICENSE'));
    await chmod(path.join(root, 'bin', 'guardian.mjs'), 0o755);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

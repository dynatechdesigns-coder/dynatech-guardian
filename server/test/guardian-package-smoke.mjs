import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const windows = process.platform === 'win32';
const stagingScript = fileURLToPath(new URL('../bin/stage-guardian-package.mjs', import.meta.url));
const manifest = JSON.parse(readFileSync(new URL('../bin/guardian-package.json', import.meta.url)));
// Windows runners may expose TEMP through an alias rejected by the scanner.
const root = realpathSync.native(mkdtempSync(path.join(tmpdir(), 'guardian-npm-')));
const app = path.join(root, 'consumer');
const offline = ['--offline', '--ignore-scripts'];
const env = { ...process.env, npm_config_cache: path.join(root, 'cache') };

function run(executable, args, cwd = root, status = 0) {
  const result = spawnSync(executable, args, { cwd, env, encoding: 'utf8' });
  if (result.error) throw result.error;
  assert.equal(result.status, status, result.stdout + result.stderr);
  return result.stdout;
}

// Windows npm and the installed Windows bin are cmd scripts. All arguments
// passed through cmd below are fixed relative names or manifest-checked input.
function shell(executable, args, cwd, status) {
  return windows
    ? run('cmd.exe', ['/d', '/c', executable, ...args], cwd, status)
    : run(executable, args, cwd, status);
}

try {
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  const tarball = 'dynatech-guardian-cli-' + manifest.version + '.tgz';
  const expected = [...manifest.files, 'LICENSE', 'README.md', 'package.json'].sort();
  run(process.execPath, [stagingScript, path.join(root, 'stage')]);
  const pack = (extra) => JSON.parse(shell('npm', ['pack', './stage', ...offline, '--json', ...extra], root))[0];
  const dryRun = pack(['--dry-run']);
  assert.deepEqual(dryRun.files.map(({ path: file }) => file).sort(), expected);
  const archive = pack([]);
  assert.equal(archive.filename, tarball);
  assert.deepEqual(archive.files.map(({ path: file }) => file).sort(), expected);
  console.log(JSON.stringify(archive, null, 2));

  mkdirSync(app);
  writeFileSync(path.join(app, 'package.json'), '{"name":"guardian-smoke","version":"1.0.0","private":true}');
  shell('npm', ['install', ...offline, '--no-audit', '--no-fund', '../' + tarball], app);
  const entry = windows ? '.\\node_modules\\.bin\\guardian.cmd' : './node_modules/.bin/guardian';
  const guardian = (args, status = 0) => shell(entry, args, app, status);
  assert.equal(guardian(['--version']).trim(), 'guardian ' + manifest.version);
  assert.match(guardian(['help']), /scan/);
  const languages = JSON.parse(guardian(['languages', '--json']));
  assert.ok(languages.languages.some(({ label }) => /JavaScript/i.test(label)));
  if (windows && process.env.GUARDIAN_SMOKE_BASH) {
    assert.equal(run(process.env.GUARDIAN_SMOKE_BASH, ['./node_modules/.bin/guardian', '--version'], app).trim(), 'guardian ' + manifest.version);
    console.log('Unix npm shim launched via Git Bash on Windows.');
  }

  const target = path.join(app, 'example.js');
  writeFileSync(target, 'export const sample = true;\n');
  assert.deepEqual(JSON.parse(guardian(['scan', 'example.js', '--json'])).findings, []);
  writeFileSync(target, 'const id = createHash("md5").update("synthetic").digest("hex");\n');
  const scan = JSON.parse(guardian(['scan', 'example.js', '--json', '--save-baseline', 'baseline.json'], 2));
  assert.ok(scan.findings.length > 0);
  assert.ok(JSON.parse(guardian(['verify', 'example.js', '--baseline', 'baseline.json', '--json'], 2)).remaining > 0);
  writeFileSync(target, 'export const sample = true;\n');
  assert.ok(JSON.parse(guardian(['verify', 'example.js', '--baseline', 'baseline.json', '--json'])).fixed > 0);
  guardian(['scan', 'missing.js'], 1);

  const qnx = new URL('../../action/qnx-correlation/', import.meta.url);
  cpSync(new URL('before/', qnx), path.join(app, 'before'), { recursive: true });
  cpSync(new URL('after/', qnx), path.join(app, 'after'), { recursive: true });
  guardian(['scan', 'before', '--save-baseline', 'qnx-baseline.json'], 2);
  const qnxVerification = JSON.parse(guardian(['verify', 'after', '--baseline', 'qnx-baseline.json', '--json'], 2));
  assert.deepEqual([qnxVerification.fixed, qnxVerification.remaining, qnxVerification.notVerifiable], [1, 1, 0]);
  if (process.argv[2]) copyFileSync(path.join(root, tarball), path.resolve(process.argv[2]), 1);
  console.log('Installed package smoke test passed on ' + process.platform + '.');
} finally {
  rmSync(root, { recursive: true, force: true });
}

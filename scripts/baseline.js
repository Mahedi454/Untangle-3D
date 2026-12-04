/**
 * Records the project baseline so refactor steps can be compared with it.
 *   node scripts/baseline.js           type-check, lint, architecture check (fast)
 *   node scripts/baseline.js --full    also the full Jest suite and the Android export (slow)
 * Writes docs/baseline.json. Numbers come from running the tools, nothing is estimated.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const full = process.argv.includes('--full');
const root = path.join(__dirname, '..');
const run = (cmd, args) => {
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', shell: true });
  return {
    ok: r.status === 0,
    seconds: Math.round((Date.now() - t0) / 1000),
    out: `${r.stdout}${r.stderr}`,
  };
};

const result = { recordedAt: new Date().toISOString() };
result.branch = run('git', ['branch', '--show-current']).out.trim();
result.commit = run('git', ['rev-parse', '--short', 'HEAD']).out.trim();

const tsc = run('npx', ['tsc', '--noEmit']);
result.typecheck = { ok: tsc.ok, seconds: tsc.seconds };

const lint = run('npx', ['eslint', '.', '--format', 'json']);
let errors = 0;
let warnings = 0;
try {
  for (const f of JSON.parse(lint.out.slice(lint.out.indexOf('[')))) {
    errors += f.errorCount;
    warnings += f.warningCount;
  }
} catch {
  errors = -1;
}
result.lint = { errors, warnings, seconds: lint.seconds };

const arch = run('node', ['scripts/archCheck.js', '--json']);
try {
  const m = JSON.parse(arch.out);
  result.architecture = {
    files: m.files,
    cycles: m.cycles.length,
    layerViolations: m.layerViolations.length,
    largestFiles: m.largestFiles.slice(0, 5),
  };
} catch {
  result.architecture = { error: 'archCheck failed' };
}

if (full) {
  const jest = run('npx', ['jest', '--silent']);
  const tests = /Tests:\s+(?:(\d+) skipped, )?(\d+) passed, (\d+) total/.exec(jest.out);
  result.jest = {
    ok: jest.ok,
    skipped: tests ? Number(tests[1] ?? 0) : null,
    passed: tests ? Number(tests[2]) : null,
    total: tests ? Number(tests[3]) : null,
    seconds: jest.seconds,
  };
  const exp = run('npx', ['expo', 'export', '--platform', 'android']);
  const dir = path.join(root, 'dist', '_expo', 'static', 'js', 'android');
  const bundle = fs.existsSync(dir) ? fs.readdirSync(dir).find((f) => f.endsWith('.hbc')) : null;
  result.androidExport = {
    ok: exp.ok,
    bundleBytes: bundle ? fs.statSync(path.join(dir, bundle)).size : null,
    seconds: exp.seconds,
  };
}

if (!full) {
  // keep the slow measurements from the last --full run, they are marked with the commit they came from
  try {
    const old = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'baseline.json'), 'utf8'));
    for (const k of ['jest', 'androidExport'])
      if (old[k]) result[k] = { ...old[k], measuredAt: old.recordedAt };
  } catch {
    // no earlier baseline
  }
}

fs.writeFileSync(path.join(root, 'docs', 'baseline.json'), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result, null, 2));
process.exit(result.typecheck.ok && result.lint.errors === 0 ? 0 : 1);

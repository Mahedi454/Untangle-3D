/**
 * Architecture check: import cycles and layer violations in src/ and app/.
 *   node scripts/archCheck.js          prints a report, exits 1 on a cycle or violation
 *   node scripts/archCheck.js --json   prints the metrics as JSON
 * Type-only imports are ignored by the layer rule (they are erased at build time). services and store
 * share a layer for now: they import each other's modules and Step 4 of the refactor separates them.
 * Layers (a file may import its own layer or a lower one): types/utils < constants < engine <
 * api/services/store < hooks < components < screens < app. Keep in step with eslint.boundaries.js.
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const RANK = {
  types: 0,
  utils: 0,
  constants: 1,
  engine: 2,
  api: 3,
  services: 3,
  store: 3,
  hooks: 5,
  components: 6,
  screens: 7,
};
const layerOf = (f) => (f.startsWith('app/') ? 8 : (RANK[f.split('/')[1]] ?? 0));

const files = execSync('git ls-files src app', { encoding: 'utf8' })
  .split('\n')
  .filter((f) => /\.(ts|tsx)$/.test(f));
const known = new Set(files);

function resolve(from, spec) {
  if (!spec.startsWith('.')) return null;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
  for (const c of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
    if (known.has(c)) return c;
  }
  return null;
}

const graph = {};
const typeOnly = {};
for (const f of files) {
  graph[f] = [];
  typeOnly[f] = new Set();
  const text = fs.readFileSync(f, 'utf8');
  for (const m of text.matchAll(
    /(import\s+type[^;]*?|(?:import|export)[^;]*?)from\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]/g,
  )) {
    const r = resolve(f, m[2] || m[3]);
    if (!r) continue;
    graph[f].push(r);
    if (m[1] && /^import\s+type/.test(m[1].trim())) typeOnly[f].add(r);
  }
}

const violations = [];
for (const f of files) {
  for (const t of graph[f])
    if (!typeOnly[f].has(t) && layerOf(t) > layerOf(f)) violations.push(`${f} -> ${t}`);
}

const state = {};
const stack = [];
const cycles = new Set();
function visit(n) {
  state[n] = 1;
  stack.push(n);
  for (const m of graph[n]) {
    if (state[m] === 1) cycles.add([...stack.slice(stack.indexOf(m)), m].join(' -> '));
    else if (!state[m]) visit(m);
  }
  stack.pop();
  state[n] = 2;
}
for (const f of files) if (!state[f]) visit(f);

const lines = files.map((f) => [f, fs.readFileSync(f, 'utf8').split('\n').length]);
const largest = lines.sort((a, b) => b[1] - a[1]).slice(0, 10);
const metrics = {
  files: files.length,
  cycles: [...cycles],
  layerViolations: violations,
  largestFiles: largest.map(([f, n]) => ({ file: f, lines: n })),
};

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(metrics, null, 2));
} else {
  console.log(`files: ${metrics.files}`);
  console.log(`import cycles: ${metrics.cycles.length}`);
  metrics.cycles.forEach((c) => console.log(`  ${c}`));
  console.log(`layer violations: ${violations.length}`);
  violations.forEach((v) => console.log(`  ${v}`));
  console.log('largest files:');
  largest.forEach(([f, n]) => console.log(`  ${String(n).padStart(5)}  ${f}`));
}
process.exit(metrics.cycles.length || violations.length ? 1 : 0);

/**
 * Import-boundary rules: a layer may import its own layer or a lower one (type-only imports are
 * allowed everywhere). Keep in step with RANK in scripts/archCheck.js.
 *   types/utils < constants < engine < api/services/store < hooks < components < screens < app
 */
const LAYERS = {
  utils: ['constants', 'engine', 'api', 'services', 'store', 'hooks', 'components', 'screens'],
  types: ['constants', 'engine', 'api', 'services', 'store', 'hooks', 'components', 'screens'],
  constants: ['engine', 'api', 'services', 'store', 'hooks', 'components', 'screens'],
  engine: ['api', 'services', 'store', 'hooks', 'components', 'screens'],
  api: ['hooks', 'components', 'screens'],
  services: ['hooks', 'components', 'screens'],
  store: ['hooks', 'components', 'screens'],
  hooks: ['components', 'screens'],
  components: ['screens'],
};

module.exports = Object.entries(LAYERS).map(([layer, forbidden]) => ({
  files: [`src/${layer}/**/*.{ts,tsx}`],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      {
        patterns: forbidden.map((name) => ({
          regex: `^[.]{1,2}/(.*/)?${name}(/|$)`,
          allowTypeImports: true,
          message: `src/${layer} must not import from ${name}: see eslint.boundaries.js`,
        })),
      },
    ],
  },
}));

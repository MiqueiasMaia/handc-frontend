/**
 * Enforces docs/console/design.md's rule: no component hardcodes a colour, a
 * radius, a shadow, or a spacing value — every one of those must come from a
 * custom property defined in src/styles/tokens.css. Deliberately minimal: no
 * base config (e.g. stylelint-config-standard) is included, since this exists
 * to check token discipline specifically, not general style conventions.
 */
module.exports = {
  plugins: ['stylelint-declaration-strict-value'],
  rules: {
    'scale-unlimited/declaration-strict-value': [
      [
        '/color$/',
        'background',
        'border-color',
        'box-shadow',
        'border-radius',
        'padding',
        'padding-top',
        'padding-right',
        'padding-bottom',
        'padding-left',
        'margin',
        'margin-top',
        'margin-right',
        'margin-bottom',
        'margin-left',
        'gap',
      ],
      {
        ignoreValues: ['transparent', 'currentColor', 'inherit', 'unset', 'initial', '0', 'auto'],
        expandShorthand: true,
      },
    ],
  },
};

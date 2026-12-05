const mfeImportRule = {
  'no-restricted-imports': [
    'error',
    {
      patterns: [
        {
          group: [
            '@funglr/mfe-*',
            '@funglr/mfe-*/**',
            '**/mfes/**',
            '../../*/src/**',
            '../../../*/src/**',
          ],
          message:
            'An MFE imports only @funglr/shared, its own files, third-party packages and other MFEs exposed modules through the federation remote names (MF-4).',
        },
      ],
    },
  ],
};

module.exports = {
  root: true,
  extends: ['@modern-js'],
  overrides: [
    {
      files: ['mfes/*/src/**/*.{ts,tsx}', 'apps/host/src/**/*.{ts,tsx}'],
      rules: mfeImportRule,
    },
  ],
};

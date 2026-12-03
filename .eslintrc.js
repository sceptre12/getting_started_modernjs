module.exports = {
  root: true,
  extends: ['@modern-js'],
  rules: {
    // Added (not relaxed): no package may import another MFE's or the shell's files.
    // Cross-MFE use goes through funglr_<mfe>/<Exposed> remotes or @funglr/contract.
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['@funglr/mfe-*', '**/mfe-*/**', '**/shell/**'],
            message:
              'Import another MFE only through its exposed module (funglr_<mfe>/<Exposed>) or @funglr/contract.',
          },
        ],
      },
    ],
  },
};

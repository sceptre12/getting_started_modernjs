import { createModuleFederationConfig } from '@module-federation/modern-js';

export default createModuleFederationConfig({
  dts: false,
  name: 'funglr_welcome',
  filename: 'remoteEntry.js',
  exposes: {
    './HomePage': './src/exposed/HomePage.tsx',
    './AboutPage': './src/exposed/AboutPage.tsx',
    './ContactPage': './src/exposed/ContactPage.tsx',
    './SignupPage': './src/exposed/SignupPage.tsx',
    './LoginPage': './src/exposed/LoginPage.tsx',
    './LogOutButton': './src/exposed/LogOutButton.tsx',
  },
  // Must equal packages/contract/federation-shared.ts: the contract's unit
  // tests read all 7 federation configs and check it (architecture R2).
  shared: {
    react: { singleton: true },
    'react-dom': { singleton: true },
    '@modern-js/runtime/router': { singleton: true },
  },
});

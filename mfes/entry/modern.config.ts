import { modernConfig, sharedLibraries } from '../../scripts/federation';

// This package consumes no foreign remote module: nothing to register or stub.
export default modernConfig({
  name: 'mfe_entry',
  entries: { main: { entry: './standalone/index.tsx', disableMount: true } },
  federation: {
    exposes: {
      './Home': './src/exposed/Home.tsx',
      './About': './src/exposed/About.tsx',
      './Contact': './src/exposed/Contact.tsx',
      './Signup': './src/exposed/Signup.tsx',
      './Login': './src/exposed/Login.tsx',
    },
    remotes: {},
    shared: sharedLibraries({ singleton: true, requiredVersion: false }),
  },
  alias: {},
});

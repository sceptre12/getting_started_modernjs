// Prints `MFES: <n>`: the number of MFEs with a built remote entry (MF-1).
// The host is not counted.
import { countMfes } from './lib/build-facts.mjs';

process.stdout.write(`MFES: ${countMfes()}\n`);

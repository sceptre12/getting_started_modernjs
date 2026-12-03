// modern.config.ts sets `disableMount: true` on this entry, so Modern.js adds no
// async wrapper around it. A static import of the app would read `react` from the
// Module Federation share scope synchronously, before the share scope exists:
// the runtime throws RUNTIME-006 and #root stays empty. Loading the app through a
// dynamic import defers that read until the federation runtime has initialised
// the share scope, so react resolves and the page renders.
import('./bootstrap');

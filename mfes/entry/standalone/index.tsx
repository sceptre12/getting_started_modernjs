import('./bootstrap').catch((error: unknown) => {
  console.error('mfe_entry bootstrap failed', error);
});

export {};

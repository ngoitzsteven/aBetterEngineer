import { Config } from '@stencil/core';

export const config: Config = {
  namespace: 'abe-task-board',
  outputTargets: [
    {
      type: 'www',
      serviceWorker: null,
      copy: [{ src: 'assets' }, { src: 'examples.html' }],
    },
  ],
};

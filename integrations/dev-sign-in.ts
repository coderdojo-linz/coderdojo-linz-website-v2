import type { AstroIntegration } from 'astro';

/**
 * Adds the page "sign in as" while developing. It exists only in `astro dev`: the build never sees the route or its
 * file, and scripts/check-build.ts fails if it does.
 */
export default function devSignIn(): AstroIntegration {
  return {
    name: 'dev-sign-in',
    hooks: {
      'astro:config:setup': ({ command, injectRoute }) => {
        if (command !== 'dev') return;
        injectRoute({ pattern: '/dev/anmelden-als', entrypoint: './dev/anmelden-als.ts', prerender: false });
      },
    },
  };
}

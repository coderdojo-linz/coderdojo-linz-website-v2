import './lib/auth'; // loads Better Auth when the Worker starts, not during the first sign-in
import astro from '@astrojs/cloudflare/entrypoints/server';
import { cleanUp } from './lib/clean-up';

export default { fetch: astro.fetch, scheduled: () => cleanUp() } satisfies ExportedHandler<Env>;

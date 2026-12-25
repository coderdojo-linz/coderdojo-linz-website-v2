import { STATE } from '../playwright.config.ts';
import { openLocalDb } from '../scripts/lib/local-db.ts';

export default () => openLocalDb(STATE).close();

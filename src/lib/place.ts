import type { EventRow, LocationRow } from './schema';

/**
 * Where an event takes place, in one line. Nothing when that is still open.
 * Its own file without imports, because the home page is rendered in Node, where the database does not exist.
 */
export const placeName = (event: Pick<EventRow, 'isOnline' | 'otherLocation'> & { location: Pick<LocationRow, 'name'> | null }) =>
  event.isOnline ? 'Online' : (event.location?.name ?? event.otherLocation ?? undefined);

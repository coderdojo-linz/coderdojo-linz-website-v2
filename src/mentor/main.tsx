import '@vitejs/plugin-react/preamble'; // needed by the development server only, empty in the build
import { createRoot } from 'react-dom/client';
import { type AnyIsland, islands } from './islands';

for (const element of document.querySelectorAll<HTMLElement>('[data-insel]')) {
  const load = islands[element.dataset['insel'] as keyof typeof islands] as AnyIsland;
  const data = JSON.parse(element.dataset['daten'] ?? '{}') as object;
  load().then(({ default: Component }) => createRoot(element).render(<Component {...data} />));
}

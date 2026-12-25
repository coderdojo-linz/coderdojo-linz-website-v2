// Everything on the public pages also works without this file; it only adds comfort.

/** "Kopieren" on every code block, because selecting code by touch is tedious. */
for (const pre of document.querySelectorAll<HTMLElement>('.text pre')) {
  const box = document.createElement('div');
  box.className = 'code-box';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'kopieren';
  button.textContent = 'Kopieren';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.innerText.replace(/\n$/, ''));
      button.textContent = 'Kopiert';
    } catch {
      button.textContent = 'Kopieren nicht möglich';
    }
    setTimeout(() => {
      button.textContent = 'Kopieren';
    }, 2000);
  });
  pre.replaceWith(box);
  box.replaceChildren(button, pre);
}

/** Demos and videos of other websites load only after a click. */
for (const box of document.querySelectorAll<HTMLElement>('.einbettung')) {
  const button = box.querySelector('button');
  if (!button) continue;
  button.hidden = false;
  button.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = box.dataset['src'] ?? '';
    frame.title = box.dataset['titel'] ?? '';
    frame.allow = 'fullscreen; autoplay; gamepad';
    box.replaceChildren(frame);
    frame.focus();
  });
}

/** Category filter on tutorial lists. The choice is kept in the address. */
const filter = document.querySelector<HTMLElement>('[data-filter]');
if (filter) {
  filter.hidden = false;
  const buttons = [...filter.querySelectorAll('button')];
  const cards = [...document.querySelectorAll<HTMLElement>('[data-kategorien]')];
  const status = filter.querySelector('[role=status]');
  const show = (category: string) => {
    let visible = 0;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.value === category));
    for (const card of cards) {
      card.hidden = category !== '' && !card.dataset['kategorien']?.split('|').includes(category);
      if (!card.hidden) visible++;
    }
    if (status) status.textContent = `${visible} Übungen`;
  };
  const wanted = new URLSearchParams(location.search).get('thema') ?? '';
  if (wanted && buttons.some((b) => b.value === wanted)) show(wanted);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      show(button.value);
      const url = new URL(location.href);
      if (button.value) url.searchParams.set('thema', button.value);
      else url.searchParams.delete('thema');
      history.replaceState(null, '', url);
    });
  }
}

/** Buttons of the picture strip on the home page. Without them it can still be swiped. */
const strip = document.querySelector<HTMLElement>('[data-bilder]');
if (strip) {
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-bilder-schritt]')) {
    button.hidden = false;
    button.addEventListener('click', () => {
      // Photos have different widths, and several can be visible. After the last one it starts again.
      const now = strip.scrollLeft;
      const end = strip.scrollWidth - strip.clientWidth;
      const starts = [...strip.children].map((photo) => Math.min((photo as HTMLElement).offsetLeft, end));
      const left =
        button.dataset['bilderSchritt'] === '1' ? (starts.find((x) => x > now + 2) ?? 0) : (starts.findLast((x) => x < now - 2) ?? end);
      strip.scrollTo({
        left,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    });
  }
}

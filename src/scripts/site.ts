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
      const count = strip.children.length;
      const next = (Math.round(strip.scrollLeft / strip.clientWidth) + Number(button.dataset['bilderSchritt']) + count) % count;
      strip.scrollTo({
        left: next * strip.clientWidth,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    });
  }
}

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-kontakt]')) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const result = form.querySelector('[data-ergebnis]');
    const button = form.querySelector('button');
    if (!result || !button) return;
    button.disabled = true;
    result.textContent = 'Wird gesendet …';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new URLSearchParams(new FormData(form) as unknown as Record<string, string>),
        headers: { accept: 'application/json' },
      });
      const body = (await response.json()) as { message?: string; error?: { message: string } };
      result.textContent = body.message ?? body.error?.message ?? '';
      if (response.ok) form.reset();
    } catch {
      result.textContent =
        'Die Nachricht konnte gerade nicht gesendet werden. Bitte versuche es später noch einmal oder schreib uns eine E-Mail.';
    } finally {
      button.disabled = false;
    }
  });
}

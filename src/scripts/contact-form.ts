// The contact form. Cloudflare Turnstile keeps robots out. It is loaded when somebody starts to use the form and not with
// the page, so that reading our pages involves no other host (docs/design.md).

interface Turnstile {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  getResponse(widget: string): string | undefined;
  reset(widget: string): void;
}

export {};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** Long enough to solve a task by hand, if Cloudflare asks for it. */
const PATIENCE = 60_000;
const CHECKING = 'Der Spamschutz prüft noch. Wenn oben ein Kästchen erscheint, klicke es bitte an.';
const NO_CHECK =
  'Der Spamschutz hat nicht funktioniert. Vielleicht blockiert ihn eine Erweiterung in deinem Browser. Schreib uns bitte eine E-Mail.';
const NOT_SENT = 'Die Nachricht konnte gerade nicht gesendet werden. Bitte versuche es später noch einmal oder schreib uns eine E-Mail.';

class Problem extends Error {}

function loadScript(): Promise<Turnstile> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Problem(NO_CHECK)));
    script.onerror = () => {
      script.remove();
      reject(new Problem(NO_CHECK));
    };
    document.head.appendChild(script);
  });
}

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-kontakt]')) {
  const box = form.querySelector<HTMLElement>('[data-spamschutz]');
  const result = form.querySelector<HTMLElement>('[data-ergebnis]');
  const button = form.querySelector('button');
  if (!box || !result || !button) continue;
  form.hidden = false;

  let check: Promise<{ turnstile: Turnstile; widget: string }> | undefined;
  let tokenArrived: (() => void) | undefined;
  /** Every token works only once. A new one is requested when it is needed, not right after sending. */
  let used = false;

  const prepare = () => {
    check ??= (async () => {
      const [turnstile, settings] = await Promise.all([loadScript(), fetch(form.action)]);
      if (!settings.ok) throw new Problem(NO_CHECK);
      const { siteKey } = (await settings.json()) as { siteKey: string };
      const widget = turnstile.render(box, {
        sitekey: siteKey,
        language: 'de',
        theme: 'light',
        // The flexible box needs 300 px. Very narrow phones get the small one.
        size: form.clientWidth < 300 ? 'compact' : 'flexible',
        appearance: 'interaction-only',
        callback: () => tokenArrived?.(),
        // Turnstile tries again by itself. "true" means that we have dealt with the error.
        'error-callback': () => true,
      });
      return { turnstile, widget };
    })();
    // The next attempt starts from the beginning, for example after a break in the connection.
    check.catch(() => {
      check = undefined;
    });
    return check;
  };

  const waitForToken = async () => {
    const { turnstile, widget } = await prepare();
    if (used) turnstile.reset(widget);
    used = false;
    if (turnstile.getResponse(widget)) return;
    result.textContent = CHECKING;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Problem(NO_CHECK)), PATIENCE);
      tokenArrived = () => {
        clearTimeout(timer);
        resolve();
      };
    });
  };

  form.addEventListener('focusin', () => void prepare().catch(() => undefined), { once: true });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    result.textContent = 'Wird gesendet …';
    try {
      await waitForToken();
      result.textContent = 'Wird gesendet …';
      used = true;
      const response = await fetch(form.action, {
        method: 'POST',
        body: new URLSearchParams(new FormData(form) as unknown as Record<string, string>),
      });
      const body = (await response.json()) as { message?: string; error?: { message: string } };
      result.textContent = body.message ?? body.error?.message ?? '';
      if (response.ok) form.reset();
    } catch (error) {
      result.textContent = error instanceof Problem ? error.message : NOT_SENT;
    } finally {
      button.disabled = false;
    }
  });
}

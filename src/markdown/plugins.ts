import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineHastPlugin, defineMdastPlugin } from 'satteri';

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function fileSize(page: URL | undefined, src: string): string {
  if (!page || /^(https?:|\/)/.test(src)) return '';
  try {
    const bytes = statSync(fileURLToPath(new URL(src, page))).size;
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
  } catch {
    return '';
  }
}

const html = (value: string) => ({ type: 'html' as const, value });

/** Foreign players and demos start only after a click. src/scripts/site.ts turns the box into an iframe. */
function embedding(attributes: Record<string, string | null | undefined>): string {
  const src = attributes.src ?? '';
  const title = attributes.titel ?? 'Demo';
  const host = URL.canParse(src) ? new URL(src).hostname.replace(/^www\./, '') : undefined;
  const size = `--breite:${Number(attributes.breite) || 800};--hoehe:${Number(attributes.hoehe) || 450}`;
  return `<div class="einbettung" data-src="${escapeHtml(src)}" data-titel="${escapeHtml(title)}" style="${size}">
<p class="einbettung-titel">${escapeHtml(title)}</p>
${attributes.tastatur ? '<p>Dieses Spiel braucht eine Tastatur.</p>' : ''}
<button type="button" class="knopf" hidden>Starten</button>
<p class="einbettung-info">Beim Starten werden Inhalte von ${host ? escapeHtml(host) : 'anderen Websites'} geladen. <a href="${escapeHtml(src)}" target="_blank" rel="noopener">In neuem Tab öffnen</a></p>
</div>`;
}

const BANK_DETAILS = `<div class="bankverbindung">
<div><h4>Bankverbindung</h4><p>Raiffeisen Landesbank Oberösterreich<br>IBAN: AT81 3400 0000 0508 7333<br>BIC: RZOOAT2L</p></div>
<div><h4>PayPal</h4><form action="https://www.paypal.com/cgi-bin/webscr" method="post" target="_blank"><input type="hidden" name="cmd" value="_s-xclick"><input type="hidden" name="hosted_button_id" value="FZS4TBU73STVA"><button class="knopf">Mit PayPal spenden</button></form></div>
</div>`;

/** The blocks authors can use in Markdown. docs/inhalte-schreiben.md explains them. */
export const blockPlugin = defineMdastPlugin({
  name: 'coderdojo-bloecke',
  before(root, ctx) {
    // The template prints the title. A leading "# Heading" of the text replaces it, further ones move down a level.
    const headings = root.children.filter((n) => n.type === 'heading');
    const first = root.children[0];
    const title = first?.type === 'heading' && first.depth === 1 ? first : undefined;
    if (title) {
      const astro = ctx.data.astro as { frontmatter?: Record<string, unknown> } | undefined;
      if (astro?.frontmatter) astro.frontmatter.ueberschrift = ctx.textContent(title);
      ctx.removeNode(title);
    }
    // Few extra "# Headings" between many "## Headings" join them. Otherwise the whole outline moves down one level.
    const others = headings.filter((h) => h !== title);
    const count = (depth: number) => others.filter((h) => h.depth === depth).length;
    const joins = count(1) < count(2);
    if (count(1) > 0) {
      for (const h of others) if (!joins || h.depth === 1) ctx.setField(h, 'depth', Math.min(h.depth + 1, 6) as 2);
    }
  },
  containerDirective(node) {
    if (node.name === 'hinweis') return { ...node, data: { hName: 'aside', hProperties: { class: 'hinweis' } } };
    if (node.name !== 'bild') return;
    const [picture, ...text] = node.children;
    if (!picture) return;
    return {
      type: 'containerDirective',
      name: 'bild',
      attributes: {},
      data: { hName: 'div', hProperties: { class: 'bild', style: `--breite:${Number(node.attributes?.breite) || 6}` } },
      children: [
        {
          type: 'containerDirective',
          name: 'bild-text',
          attributes: {},
          data: { hName: 'div', hProperties: { class: 'bild-text' } },
          children: text,
        },
        {
          type: 'containerDirective',
          name: 'bild-bild',
          attributes: {},
          data: { hName: 'div', hProperties: { class: 'bild-bild' } },
          children: [picture],
        },
      ],
    };
  },
  leafDirective(node, ctx) {
    const attributes = node.attributes ?? {};
    if (node.name === 'einbettung') return html(embedding(attributes));
    if (node.name === 'bankverbindung') return html(BANK_DETAILS);
    if (node.name === 'pdf') {
      const src = attributes.src ?? '';
      const size = fileSize(ctx.fileURL, src);
      return html(
        `<p><a class="datei" href="${escapeHtml(encodeURI(src))}" target="_blank" rel="noopener"><span class="datei-art">PDF</span> ${escapeHtml(decodeURI(src).split('/').at(-1) ?? src)}${size ? ` <span class="datei-groesse">(${size})</span>` : ''}</a></p>`,
      );
    }
    if (node.name === 'knopf') {
      const href = attributes.href ?? '';
      const target = /^https?:|\.(pdf|zip)$/.test(href) ? ' target="_blank" rel="noopener"' : '';
      return html(
        `<p class="knopf-zeile"><a class="knopf" href="${escapeHtml(encodeURI(decodeURI(href)))}"${target}>${escapeHtml(ctx.textContent(node))}</a></p>`,
      );
    }
    return undefined;
  },
});

/** Changes that authors do not have to think about. */
export const htmlPlugin = defineHastPlugin({
  name: 'coderdojo-html',
  element: [
    {
      filter: ['a'],
      visit(node, ctx) {
        if (!/^https?:/.test(String(node.properties?.href ?? ''))) return;
        ctx.setProperty(node, 'target', '_blank');
        ctx.setProperty(node, 'rel', 'noopener');
      },
    },
    {
      filter: ['table'],
      visit(node, ctx) {
        ctx.wrapNode(node, {
          type: 'element',
          tagName: 'div',
          properties: { className: ['tabelle'], tabIndex: 0, role: 'region', ariaLabel: 'Tabelle' },
          children: [],
        });
      },
    },
    {
      // A tap opens the original, because Scratch blocks are hard to read on a phone.
      filter: ['img'],
      visit(node, ctx) {
        const src = String(node.properties?.src ?? '');
        const parent = ctx.parent(node);
        if (!src || /^https?:/.test(src) || (parent && 'tagName' in parent && parent.tagName === 'a')) return;
        const alt = String(node.properties?.alt ?? '');
        ctx.wrapNode(node, {
          type: 'element',
          tagName: 'a',
          properties: {
            href: src,
            target: '_blank',
            rel: ['noopener'],
            className: ['bild-link'],
            ariaLabel: alt ? `Bild vergrößern: ${alt}` : 'Bild vergrößern',
          },
          children: [],
        });
      },
    },
  ],
});

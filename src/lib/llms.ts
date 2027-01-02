// The llms.txt files (https://llmstxt.org) show AI agents what there is. Everything comes from the titles and descriptions
// of the texts. Links have no host, because the website has another address before the launch than afterwards.
import type { CollectionEntry } from 'astro:content';
import { SITE_DESCRIPTION, SITE_NAME } from './site';
import { address, badge, cardTarget, children, isList, type Uebung } from './uebungen';

const HELP = `Die Seiten mit Übungen und Infotexten gibt es auch als Markdown: einfach \`.md\` an die Adresse der Seite anhängen. Das ist der Originaltext, deshalb enthält er auch unsere eigenen Bausteine: \`:::bild\` (Bild neben Text), \`:::hinweis\` (Hinweis), \`::einbettung\` (Video, Spiel oder Demo), \`::pdf\` und \`::knopf\` (Link). Bei Übungen reicht der Level von 0 (ganz leicht) bis 3 (schwer).`;

/** Lists of topics lead to their own file, see `topics`. */
const file = (topic: Uebung) => `${address(topic.id)}llms.txt`;
const item = (title: string, href: string, note?: string) => `- [${title}](${href})${note ? `: ${note.replace(/\s+/g, ' ').trim()}` : ''}`;

function tutorial(entry: Uebung): string {
  const note = [badge(entry, false)?.text, entry.data.description].filter(Boolean).join('. ');
  return item(entry.data.title, entry.data.file ? cardTarget(entry).href : `${address(entry.id)}index.md`, note);
}

/** A list of tutorials, followed by the lists below it. */
function sections(list: Uebung, title: string): string[] {
  const entries = children(list);
  const own = entries.filter((entry) => !isList(entry)).map(tutorial);
  return [
    ...(own.length > 0 ? [`## ${title}`, own.join('\n')] : []),
    ...entries.filter(isList).flatMap((entry) => sections(entry, entry.data.title)),
  ];
}

const join = (blocks: (string | undefined)[]) => `${blocks.filter(Boolean).join('\n\n')}\n`;

export const areaFile = (topic: Uebung) =>
  join([
    `# ${SITE_NAME}: ${topic.data.title}`,
    topic.data.description && `> ${topic.data.description}`,
    HELP,
    'Alle Themen und die Termine stehen in [llms.txt](/llms.txt).',
    ...sections(topic, 'Übungen'),
  ]);

export const siteFile = (root: Uebung, pages: CollectionEntry<'seiten'>[]) =>
  join([
    `# ${SITE_NAME}`,
    `> ${SITE_DESCRIPTION}`,
    HELP,
    '## Termine',
    [
      item('Kalender', '/termine.ics', 'alle kommenden Termine im Format iCalendar, auch abgesagte. Kalender-Apps können ihn abonnieren'),
      item('Webseite', '/termine/', 'dieselben Termine mit allen Einzelheiten zu den Workshops'),
    ].join('\n'),
    '## Infos',
    [
      ...pages
        .toSorted((a, b) => a.data.weight - b.data.weight || a.data.title.localeCompare(b.data.title, 'de'))
        .map(({ id, data }) => item(data.title, `/${id}/index.md`, data.description)),
      item('Mentoren', '/mentoren/'),
    ].join('\n'),
    ...children(root).flatMap((area) => [
      `## ${root.data.title}: ${area.data.title}`,
      children(area)
        .map((topic) => (isList(topic) ? item(topic.data.title, file(topic), topic.data.description) : tutorial(topic)))
        .join('\n'),
    ]),
  ]);

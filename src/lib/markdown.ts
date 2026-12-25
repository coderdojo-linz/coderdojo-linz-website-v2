import MarkdownIt from 'markdown-it';

// Texts of events and workshops. No raw HTML and no images, because an image would load a foreign host for every visitor.
const markdown = new MarkdownIt({ html: false, linkify: false, breaks: true }).disable([
  'image',
  'heading',
  'lheading',
  'html_block',
  'html_inline',
  'fence',
  'code',
  'table',
]);
markdown.validateLink = (url) => /^(https:\/\/|mailto:)/i.test(url.trim());
markdown.renderer.rules['link_open'] = (tokens, i, options, _env, self) => {
  tokens[i]?.attrSet('target', '_blank');
  tokens[i]?.attrSet('rel', 'noopener');
  return self.renderToken(tokens, i, options);
};

export const renderMarkdown = (text: string | null | undefined) => (text?.trim() ? markdown.render(text) : '');

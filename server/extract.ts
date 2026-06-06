import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom';

export interface ExtractedContent {
  title: string;
  paragraphs: string[];
  textContent: string;
  excerpt: string;
  fetchedAt: string;
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n+/)
    .map(normalizeWhitespace)
    .filter((p) => p.length > 0);
}

function stripArchiveChrome(document: Document): void {
  const selectors = [
    '#HEADER',
    '#HONOR',
    '#FOOTER',
    '#FORM',
    '.TEXT#MENU',
    'form[action*="submit"]',
    'script',
    'style',
    'noscript',
    'iframe',
  ];

  for (const selector of selectors) {
    document.querySelectorAll(selector).forEach((el: Element) => el.remove());
  }
}

function paragraphsFromHtml(document: Document): string[] {
  const paragraphs: string[] = [];
  document.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, blockquote').forEach((el: Element) => {
    const text = normalizeWhitespace(el.textContent ?? '');
    if (text.length > 0) paragraphs.push(text);
  });
  return paragraphs;
}

function extractOriginalFromPage(document: Document, pageUrl: string): string | null {
  const mementoMatch = pageUrl.match(
    /archive\.(?:is|today|ph|li|vn|md|fo)\/\d{14}\/(https?:\/\/.+)$/,
  );
  if (mementoMatch) return mementoMatch[1];

  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
  if (canonical?.startsWith('http')) return canonical;

  return null;
}

export function extractContent(html: string, pageUrl: string): ExtractedContent {
  if (/one more step|checking your browser|captcha/i.test(html)) {
    throw new Error('CAPTCHA_PAGE');
  }

  const { document } = parseHTML(html);
  stripArchiveChrome(document);

  const reader = new Readability(document, { charThreshold: 80 });
  const article = reader.parse();

  let paragraphs: string[] = [];
  let title = '';
  let textContent = '';
  let excerpt = '';

  if (article) {
    title = article.title ?? '';
    textContent = normalizeWhitespace(article.textContent ?? '');
    excerpt = article.excerpt ?? '';

    const articleDoc = parseHTML(article.content ?? '').document;
    paragraphs = paragraphsFromHtml(articleDoc);
    if (paragraphs.length === 0) {
      paragraphs = splitParagraphs(article.textContent ?? '');
    }
  }

  if (paragraphs.length === 0) {
    const bodyText = normalizeWhitespace(document.body?.textContent ?? '');
    if (/one more step|checking your browser|captcha/i.test(bodyText)) {
      throw new Error('CAPTCHA_PAGE');
    }
    textContent = bodyText;
    paragraphs = splitParagraphs(textContent);
    title = document.title ?? '';
  }

  void extractOriginalFromPage(document, pageUrl);

  return {
    title,
    paragraphs,
    textContent: paragraphs.join('\n\n'),
    excerpt,
    fetchedAt: new Date().toISOString(),
  };
}

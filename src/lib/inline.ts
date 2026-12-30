/**
 * Quiz text is plain text with optional `inline code` marked by backticks.
 * This splits it into segments so the page can render code segments in a
 * <code> element, without ever treating the text as HTML.
 */
export interface InlineSegment {
  code: boolean;
  text: string;
}

export function splitInline(text: string): InlineSegment[] {
  const parts = text.split('`');
  // An odd number of backticks leaves an unmatched one: show the text as written.
  if (parts.length % 2 === 0) {
    return [{ code: false, text }];
  }
  const segments: InlineSegment[] = [];
  parts.forEach((part, index) => {
    if (part !== '') {
      segments.push({ code: index % 2 === 1, text: part });
    }
  });
  return segments;
}

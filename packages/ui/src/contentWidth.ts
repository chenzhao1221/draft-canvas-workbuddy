/**
 * How wide the document column is.
 *
 * The panel draws one centred column (editor, storyboard, compare, banners). In a sidebar 720px reads
 * well; in a card that fills a wide reply, 720px strands the text in the middle, while the full width
 * runs a CJK line to sixty characters. So the width is a choice, stored with the other preferences.
 */
export type ContentWidth = 'narrow' | 'standard' | 'wide';

/** The three steps, as a CSS length. `wide` follows whatever the card is. */
export const CONTENT_WIDTHS: Record<ContentWidth, string> = {
  narrow: '640px',
  standard: '800px',
  wide: '100%',
};

/** `null` when the value was never stored (or is not one of the three). */
export function parseContentWidth(raw: string | null | undefined): ContentWidth | null {
  return raw === 'narrow' || raw === 'standard' || raw === 'wide' ? raw : null;
}

export function contentWidthVariable(width: ContentWidth): Record<string, string> {
  return { '--dc-content-width': CONTENT_WIDTHS[width] };
}

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DraftCanvasPanel } from '../src/index';
import { PANEL_STYLESHEET } from '../src/stylesheet';
import { UiFakeHost } from './support/fake-host';

afterEach(cleanup);

/**
 * The card layout (a panel embedded in a conversation reply). It is the same panel: nothing may
 * disappear, because a reader moving between the sidebar and the reply should keep every control.
 * Only the attribute and the spacing differ, so the tests check the attribute and that the controls
 * are still there.
 */
describe('card layout', () => {
  function host(): UiFakeHost {
    return new UiFakeHost({
      messages: [
        {
          id: 'u1',
          sessionId: 'session-1',
          role: 'user',
          text: '写一份稿子',
          createdAt: '2026-01-01T00:00:00.000Z',
          complete: true,
        },
      ],
    });
  }

  it('marks the root as a card and still shows the header controls', async () => {
    render(<DraftCanvasPanel adapter={host()} layout="card" />);
    await waitFor(() => expect(screen.getByTestId('empty-state')).toBeDefined());

    const root = screen.getByTestId('draft-canvas-panel');
    expect(root.getAttribute('data-dc-layout')).toBe('card');
    // The controls the sidebar has are all still here: theme, sound, preferences.
    expect(screen.getByTestId('theme-toggle')).toBeDefined();
    expect(screen.getByTestId('sound-toggle')).toBeDefined();
    expect(screen.getByTestId('prefs-toggle')).toBeDefined();
  });

  it('defaults to the sidebar layout', async () => {
    render(<DraftCanvasPanel adapter={host()} />);
    await waitFor(() => expect(screen.getByTestId('empty-state')).toBeDefined());
    expect(screen.getByTestId('draft-canvas-panel').getAttribute('data-dc-layout')).toBe('panel');
  });

  it('scopes the tighter spacing to the card layout only', () => {
    // The rules must key on the attribute; an unscoped override would shrink the sidebar too.
    const cardRules = PANEL_STYLESHEET.split('[data-dc-layout="card"]').length - 1;
    expect(cardRules).toBeGreaterThanOrEqual(5);
    expect(PANEL_STYLESHEET).toContain('[data-dc-layout="card"] .dc-scroll');
    expect(PANEL_STYLESHEET).toContain('[data-dc-layout="card"] .dc-header');
  });

  it('routes the document column through one variable', () => {
    // Every centred column (editor, storyboard, meta strip, banners, review) must read the same
    // variable, otherwise picking a width moves the text but not the frame around it.
    const uses = PANEL_STYLESHEET.split('max-width: var(--dc-content-width, 720px)').length - 1;
    expect(uses).toBeGreaterThanOrEqual(5);
    expect(PANEL_STYLESHEET).toContain('--dc-content-width: 720px');
    expect(PANEL_STYLESHEET).toContain('--dc-content-width: 800px');
  });
});

describe('content width preference', () => {
  function host(): UiFakeHost {
    return new UiFakeHost({ messages: [] });
  }

  it('offers the three steps in a card and writes the choice onto the root', async () => {
    const choices: string[] = [];
    render(<DraftCanvasPanel adapter={host()} layout="card" onContentWidthChange={(width) => choices.push(width)} />);
    await waitFor(() => expect(screen.getByTestId('empty-state')).toBeDefined());

    fireEvent.click(screen.getByTestId('prefs-toggle'));
    fireEvent.click(screen.getByTestId('content-width-narrow'));
    expect(choices).toEqual(['narrow']);
    expect(screen.getByTestId('draft-canvas-panel').style.getPropertyValue('--dc-content-width')).toBe('640px');

    fireEvent.click(screen.getByTestId('content-width-wide'));
    expect(choices).toEqual(['narrow', 'wide']);
    expect(screen.getByTestId('draft-canvas-panel').style.getPropertyValue('--dc-content-width')).toBe('100%');
  });

  it('uses a stored choice, and ignores a value it does not know', async () => {
    render(<DraftCanvasPanel adapter={host()} layout="card" storedContentWidth="narrow" />);
    await waitFor(() => expect(screen.getByTestId('empty-state')).toBeDefined());
    expect(screen.getByTestId('draft-canvas-panel').style.getPropertyValue('--dc-content-width')).toBe('640px');

    cleanup();
    render(<DraftCanvasPanel adapter={host()} layout="card" storedContentWidth="banana" />);
    await waitFor(() => expect(screen.getByTestId('empty-state')).toBeDefined());
    // Nothing inline, so the stylesheet decides: 800px in a card, 720px in the sidebar.
    expect(screen.getByTestId('draft-canvas-panel').style.getPropertyValue('--dc-content-width')).toBe('');
  });

  it('hides the picker in the sidebar layout', async () => {
    render(<DraftCanvasPanel adapter={host()} />);
    await waitFor(() => expect(screen.getByTestId('empty-state')).toBeDefined());
    fireEvent.click(screen.getByTestId('prefs-toggle'));
    expect(screen.queryByTestId('content-width')).toBeNull();
  });
});

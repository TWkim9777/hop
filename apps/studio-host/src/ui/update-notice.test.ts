import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpdateNotice } from './update-notice';

class FakeElement {
  className = '';
  textContent = '';
  hidden = false;
  disabled = false;
  type = '';
  dataset: Record<string, string> = {};
  children: FakeElement[] = [];
  private listeners = new Map<string, Array<() => void>>();

  append(...children: FakeElement[]): void {
    this.children.push(...children);
  }

  appendChild(child: FakeElement): FakeElement {
    this.children.push(child);
    return child;
  }

  replaceChildren(...children: FakeElement[]): void {
    this.children = [...children];
  }

  addEventListener(type: string, listener: () => void): void {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  click(): void {
    this.listeners.get('click')?.forEach((listener) => {
      listener();
    });
  }
}

class FakeDocument {
  body = new FakeElement();

  createElement(): FakeElement {
    return new FakeElement();
  }
}

function getNoticeRoot(document: FakeDocument): FakeElement {
  const root = document.body.children[0];
  if (!root) throw new Error('missing notice root');
  return root;
}

describe('UpdateNotice', () => {
  let fakeDocument: FakeDocument;
  const fetchMock = vi.fn();
  const openMock = vi.fn();

  beforeEach(() => {
    fakeDocument = new FakeDocument();
    (globalThis as { document?: Document }).document = fakeDocument as unknown as Document;
    (globalThis as { fetch?: typeof fetch }).fetch = fetchMock as unknown as typeof fetch;
    (globalThis as unknown as { window?: { open: typeof openMock } }).window = { open: openMock };
    fetchMock.mockReset();
    openMock.mockReset();
  });

  afterEach(() => {
    delete (globalThis as { document?: Document }).document;
    delete (globalThis as { fetch?: typeof fetch }).fetch;
    delete (globalThis as { window?: unknown }).window;
  });

  it('shows a release notice when twkim9777/hop has a newer tag and opens the release page', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        tag_name: 'v0.5.7',
        html_url: 'https://github.com/twkim9777/hop/releases/tag/v0.5.7',
      }),
    });

    new UpdateNotice();
    await vi.waitFor(() => expect(getNoticeRoot(fakeDocument).hidden).toBe(false));

    const root = getNoticeRoot(fakeDocument);
    const [title, body, actions] = root.children;
    const [openButton, closeButton] = actions.children;

    expect(root.dataset.state).toBe('available');
    expect(title.textContent).toBe('새 버전이 있어요');
    expect(body.textContent).toContain('v0.5.7');
    expect(openButton.textContent).toBe('릴리스 보기');
    expect(closeButton.textContent).toBe('닫기');

    openButton.click();
    expect(openMock).toHaveBeenCalledWith(
      'https://github.com/twkim9777/hop/releases/tag/v0.5.7',
      '_blank',
      'noopener,noreferrer',
    );

    closeButton.click();
    expect(root.hidden).toBe(true);
  });

  it('stays hidden when the latest release matches the current version', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ tag_name: 'v0.5.6' }),
    });

    new UpdateNotice();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    expect(getNoticeRoot(fakeDocument).hidden).toBe(true);
  });

  it('ignores upstream auto-updater state events', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    const notice = new UpdateNotice();
    notice.setState({ status: 'available', version: '9.9.9' });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    expect(getNoticeRoot(fakeDocument).hidden).toBe(true);
  });
});
import type { DesktopBridgeApi, DesktopUpdateState } from '@/core/tauri-bridge';

const CURRENT_VERSION = '0.5.6';
const LATEST_RELEASE_API = 'https://api.github.com/repos/twkim9777/hop/releases/latest';
const RELEASES_PAGE_URL = 'https://github.com/twkim9777/hop/releases/latest';

export type UpdateNoticeActions = Partial<
  Pick<DesktopBridgeApi, 'startUpdateInstall' | 'restartToApplyUpdate'>
>;

export class UpdateNotice {
  private readonly root: HTMLDivElement;
  private readonly titleEl: HTMLHeadingElement;
  private readonly bodyEl: HTMLParagraphElement;
  private readonly actionsEl: HTMLDivElement;
  private dismissedVersion: string | null = null;

  constructor(_actions: UpdateNoticeActions = {}) {
    this.root = document.createElement('div');
    this.root.className = 'update-notice';
    this.root.hidden = true;

    this.titleEl = document.createElement('h2');
    this.titleEl.className = 'update-notice__title';

    this.bodyEl = document.createElement('p');
    this.bodyEl.className = 'update-notice__body';

    this.actionsEl = document.createElement('div');
    this.actionsEl.className = 'update-notice__actions';

    this.root.append(this.titleEl, this.bodyEl, this.actionsEl);
    document.body.appendChild(this.root);

    void this.checkForkRelease();
  }

  setState(_state: DesktopUpdateState): void {
    // 원본 업데이터 이벤트 무시
  }

  private async checkForkRelease(): Promise<void> {
    try {
      const response = await fetch(LATEST_RELEASE_API, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!response.ok) return;

      const data = (await response.json()) as { tag_name?: string; html_url?: string };
      const tag = (data.tag_name ?? '').trim();
      if (!tag) return;

      const normalizedTag = tag.replace(/^v/i, '');
      if (normalizedTag === CURRENT_VERSION || normalizedTag === this.dismissedVersion) {
        return;
      }

      this.showNotice(tag, data.html_url || RELEASES_PAGE_URL);
    } catch {
      // 오프라인이거나 API 제한일 때는 조용히 무시
    }
  }

  private showNotice(versionTag: string, releaseUrl: string): void {
    this.root.hidden = false;
    this.root.dataset.state = 'available';
    this.titleEl.textContent = '새 버전이 있어요';
    this.bodyEl.textContent = `HOP-K ${versionTag} 버전이 공개되었습니다.`;
    this.actionsEl.replaceChildren(
      this.createButton('릴리스 보기', true, () => {
        window.open(releaseUrl, '_blank', 'noopener,noreferrer');
      }),
      this.createButton('닫기', false, () => {
        this.dismissedVersion = versionTag.replace(/^v/i, '');
        this.root.hidden = true;
      }),
    );
  }

  private createButton(
    label: string,
    primary: boolean,
    onClick: () => void,
  ): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `update-notice__button${primary ? ' update-notice__button--primary' : ''}`;
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
  }
}
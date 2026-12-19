interface HopkDispatcher {
  dispatch(commandId: string, options?: { anchorEl?: HTMLElement }): unknown;
}

interface HopkEventBus {
  on(event: string, listener: (...args: unknown[]) => void): unknown;
}

export interface HopkUiOptions {
  dispatcher: HopkDispatcher;
  eventBus: HopkEventBus;
  setZoom: (zoom: number) => void;
}

type UiScale = 1.0 | 1.15 | 1.25 | 1.5;
type RibbonTab = 'edit' | 'view' | 'insert' | 'format' | 'page' | 'table' | 'tool';

const UI_SCALE_STORAGE_KEY = 'hopk.ui-scale';
const DEFAULT_UI_SCALE: UiScale = 1.25;

const HIDDEN_COMMANDS = new Set([
  'format:level-increase',
  'format:level-decrease',
  'format:object-properties',
]);

// 자체 제작 하늘색·파란색 듀오톤 SVG 아이콘 (MIT, 한컴 원본 도안 미사용)
const DUOTONE_ICONS: Record<string, string> = {
  'icon-new-doc': '<svg viewBox="0 0 24 24" fill="none"><path d="M6 3h8l4 4v14H6V3z" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.6"/><path d="M14 3v4h4" fill="#7DD3FC" stroke="#0284C7" stroke-width="1.6"/></svg>',
  'icon-open': '<svg viewBox="0 0 24 24" fill="none"><path d="M3 7h6l2 2h10v10H3V7z" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.6"/></svg>',
  'icon-save': '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="16" rx="2" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.6"/><rect x="7" y="4" width="10" height="6" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.4"/><rect x="8" y="13" width="8" height="7" fill="#E0F2FE" stroke="#0369A1" stroke-width="1.4"/></svg>',
  'icon-print': '<svg viewBox="0 0 24 24" fill="none"><rect x="6" y="4" width="12" height="5" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.5"/><rect x="3" y="9" width="18" height="8" rx="1.5" fill="#7DD3FC" stroke="#0284C7" stroke-width="1.5"/><rect x="6" y="14" width="12" height="6" fill="#FFFFFF" stroke="#0369A1" stroke-width="1.5"/></svg>',
  'icon-undo': '<svg viewBox="0 0 24 24" fill="none"><path d="M9 7L4 12l5 5" stroke="#0284C7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 12h9a5 5 0 0 1 0 10h-2" stroke="#0369A1" stroke-width="2" stroke-linecap="round"/></svg>',
  'icon-redo': '<svg viewBox="0 0 24 24" fill="none"><path d="M15 7l5 5-5 5" stroke="#0284C7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 12h-9a5 5 0 0 0 0 10h2" stroke="#0369A1" stroke-width="2" stroke-linecap="round"/></svg>',
  'icon-cut': '<svg viewBox="0 0 24 24" fill="none"><circle cx="7" cy="17" r="3" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.6"/><circle cx="17" cy="17" r="3" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.6"/><path d="M9 15L18 5M15 15L6 5" stroke="#0369A1" stroke-width="1.8" stroke-linecap="round"/></svg>',
  'icon-copy': '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="11" height="14" rx="1.5" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.5"/><rect x="9" y="7" width="11" height="14" rx="1.5" fill="#BAE6FD" stroke="#0369A1" stroke-width="1.5"/></svg>',
  'icon-paste': '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="4" width="12" height="16" rx="1.5" fill="#FDE68A" stroke="#D97706" stroke-width="1.4"/><rect x="9" y="8" width="11" height="13" rx="1.5" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.5"/></svg>',
  'icon-format-copy': '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="4" width="14" height="6" rx="1.5" fill="#7DD3FC" stroke="#0284C7" stroke-width="1.5"/><path d="M12 10v4h-1v6h2v-6" stroke="#0369A1" stroke-width="1.8" stroke-linecap="round"/></svg>',
  'icon-delete': '<svg viewBox="0 0 24 24" fill="none"><rect x="6" y="7" width="12" height="13" rx="1.5" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.6"/><path d="M4 7h16M9 4h6" stroke="#0369A1" stroke-width="1.6" stroke-linecap="round"/><path d="M10 11v6M14 11v6" stroke="#0284C7" stroke-width="1.5" stroke-linecap="round"/></svg>',
  'icon-select-all': '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="16" rx="2" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.5" stroke-dasharray="3 2"/><rect x="8" y="8" width="8" height="8" rx="1" fill="#7DD3FC" stroke="#0369A1" stroke-width="1.4"/></svg>',
  'icon-char-shape': '<svg viewBox="0 0 24 24" fill="none"><text x="2" y="13" fill="#1F2937" font-size="11" font-weight="700">가</text><text x="10" y="21" fill="#0284C7" font-size="12" font-weight="700">가</text></svg>',
  'icon-para-shape': '<svg viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 11h12M4 16h16M4 20h10" stroke="#0284C7" stroke-width="1.8" stroke-linecap="round"/><rect x="15" y="9" width="5" height="5" rx="1" fill="#7DD3FC"/></svg>',
  'icon-table': '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="1.5" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.6"/><rect x="3" y="4" width="18" height="5" fill="#38BDF8"/><path d="M3 9h18M3 15h18M9 9v11M15 9v11" stroke="#0284C7" stroke-width="1.3"/></svg>',
  'icon-shape': '<svg viewBox="0 0 24 24" fill="none"><circle cx="9" cy="10" r="5" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.5"/><rect x="11" y="11" width="9" height="9" rx="1" fill="#7DD3FC" stroke="#0369A1" stroke-width="1.5"/></svg>',
  'icon-textbox': '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.6"/><text x="7" y="16" fill="#0369A1" font-size="11" font-weight="700">가</text></svg>',
  'icon-image': '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="1.5" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.6"/><circle cx="8.5" cy="9.5" r="2" fill="#38BDF8"/><path d="M4 17l5-5 4 4 3-3 4 4" fill="#7DD3FC" stroke="#0369A1" stroke-width="1.4"/></svg>',
  'icon-find': '<svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="6" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.8"/><path d="M16 16l4.5 4.5" stroke="#0369A1" stroke-width="2" stroke-linecap="round"/></svg>',
  'icon-find-replace': '<svg viewBox="0 0 24 24" fill="none"><path d="M4 8h11l-3-3M20 16H9l3 3" stroke="#0284C7" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="17" cy="8" r="3" fill="#BAE6FD" stroke="#0369A1" stroke-width="1.4"/></svg>',
  'icon-zoom-menu-in': '<svg viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="6" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.7"/><path d="M10.5 8v5M8 10.5h5M15.5 15.5L20 20" stroke="#0369A1" stroke-width="1.8" stroke-linecap="round"/></svg>',
  'icon-zoom-menu-out': '<svg viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="6" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.7"/><path d="M8 10.5h5M15.5 15.5L20 20" stroke="#0369A1" stroke-width="1.8" stroke-linecap="round"/></svg>',
  'icon-page-setup': '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="3" width="14" height="18" rx="1.5" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.6"/><path d="M8 7h8M8 17h8M8 7v10M16 7v10" stroke="#38BDF8" stroke-width="1.2" stroke-dasharray="2 2"/></svg>',
  'icon-header': '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="3" width="14" height="18" rx="1.5" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.5"/><rect x="7" y="5" width="10" height="4" fill="#38BDF8"/></svg>',
  'icon-footer': '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="3" width="14" height="18" rx="1.5" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.5"/><rect x="7" y="15" width="10" height="4" fill="#38BDF8"/></svg>',
  'icon-footnote': '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="3" width="14" height="18" rx="1.5" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.5"/><path d="M8 16h8" stroke="#0369A1" stroke-width="1.8"/><text x="9" y="13" fill="#0284C7" font-size="9" font-weight="700">1)</text></svg>',
  'icon-endnote': '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="3" width="14" height="18" rx="1.5" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.5"/><text x="8" y="15" fill="#0369A1" font-size="9" font-weight="700">i)</text></svg>',
  'icon-symbols': '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="16" rx="2" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.5"/><text x="7.5" y="16" fill="#0369A1" font-size="11" font-weight="700">Ω</text></svg>',
  'icon-hyperlink': '<svg viewBox="0 0 24 24" fill="none"><path d="M9 15l6-6" stroke="#0369A1" stroke-width="1.8" stroke-linecap="round"/><rect x="4" y="11" width="8" height="8" rx="4" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.5"/><rect x="12" y="5" width="8" height="8" rx="4" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.5"/></svg>',
  'icon-obj-props': '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="5" width="16" height="14" rx="2" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="#FFFFFF" stroke="#0369A1" stroke-width="1.5"/></svg>',
  'icon-ctrl-mark': '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="16" rx="2" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.4"/><text x="7" y="16" fill="#0369A1" font-size="11" font-weight="700">¶</text></svg>',
  'icon-para-mark': '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="16" rx="2" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.4"/><text x="7" y="16" fill="#0369A1" font-size="11" font-weight="700">↵</text></svg>',
  'icon-grid': '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="16" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.5"/><path d="M9 4v16M15 4v16M4 9h16M4 15h16" stroke="#38BDF8" stroke-width="1.3"/></svg>',
  'icon-options': '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="#FFFFFF" stroke="#0369A1" stroke-width="1.6"/></svg>',
  'icon-help': '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.6"/><path d="M12 11v5" stroke="#0369A1" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="8" r="1.2" fill="#0369A1"/></svg>',
};

function loadUiScale(): UiScale {
  try {
    const saved = Number(localStorage.getItem(UI_SCALE_STORAGE_KEY));
    if (saved === 1 || saved === 1.15 || saved === 1.25 || saved === 1.5) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_UI_SCALE;
}

function applyUiScale(scale: UiScale): void {
  document.documentElement.style.setProperty('--hopk-ui-scale', String(scale));
  try {
    localStorage.setItem(UI_SCALE_STORAGE_KEY, String(scale));
  } catch {
    // ignore storage errors
  }
}

function applyDuotoneIcons(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('.tb-sprite, .md-icon').forEach((el) => {
    for (const key of Object.keys(DUOTONE_ICONS)) {
      if (el.classList.contains(key)) {
        el.classList.add('hopk-duotone');
        if (!el.querySelector('svg')) {
          el.innerHTML = DUOTONE_ICONS[key];
        }
        break;
      }
    }
  });
}

function ensureMenuCarets(menuBar: HTMLElement | null): void {
  menuBar?.querySelectorAll<HTMLElement>('.menu-item[data-menu] > .menu-title').forEach((titleEl) => {
    const text = (titleEl.textContent || '').trim();
    if (text && !text.includes('▾')) {
      titleEl.textContent = `${text} ▾`;
    }
  });
}

export function initHopkUi(options: HopkUiOptions): void {
  if (typeof document === 'undefined') return;
  const { dispatcher, eventBus, setZoom } = options;

  const initialScale = loadUiScale();
  applyUiScale(initialScale);

  const menuBar = document.getElementById('menu-bar');
  ensureMenuCarets(menuBar);
  applyDuotoneIcons(document);

  if (menuBar && !menuBar.querySelector('.hopk-menubar-right')) {
    const rightWrap = document.createElement('div');
    rightWrap.className = 'hopk-menubar-right';

    const quickFind = document.createElement('input');
    quickFind.type = 'text';
    quickFind.className = 'hopk-quick-find';
    quickFind.placeholder = '찾을 내용';
    quickFind.title = '찾기 열기 (Enter)';
    quickFind.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        dispatcher.dispatch('edit:find');
      }
    });

    const scaleWrap = document.createElement('label');
    scaleWrap.className = 'hopk-scale-wrap';
    scaleWrap.textContent = '화면 글씨';

    const scaleSelect = document.createElement('select');
    scaleSelect.className = 'hopk-scale-select';
    scaleSelect.title = '화면 글씨 크기';
    const scaleChoices: Array<{ value: UiScale; label: string }> = [
      { value: 1.0, label: '작게 (100%)' },
      { value: 1.15, label: '보통 (115%)' },
      { value: 1.25, label: '크게 (125%)' },
      { value: 1.5, label: '아주 크게 (150%)' },
    ];
    for (const choice of scaleChoices) {
      const opt = document.createElement('option');
      opt.value = String(choice.value);
      opt.textContent = choice.label;
      if (choice.value === initialScale) opt.selected = true;
      scaleSelect.appendChild(opt);
    }
    scaleSelect.addEventListener('change', () => {
      const next = Number(scaleSelect.value) as UiScale;
      applyUiScale(next);
    });

    scaleWrap.appendChild(scaleSelect);
    rightWrap.append(quickFind, scaleWrap);
    menuBar.appendChild(rightWrap);
  }

  const toolbar = document.getElementById('icon-toolbar');
  if (toolbar && toolbar.dataset.hopkInit !== '1') {
    toolbar.dataset.hopkInit = '1';

    const extraGroup = document.createElement('div');
    extraGroup.className = 'tb-group hopk-extra-group';
    const extras: Array<{ cmd: string; icon: string; label: string; tabs: string }> = [
      { cmd: 'edit:find-replace', icon: 'icon-find-replace', label: '글자\n바꾸기', tabs: 'edit' },
      { cmd: 'page:setup', icon: 'icon-page-setup', label: '편집\n용지', tabs: 'page' },
      { cmd: 'page:break', icon: 'icon-new-doc', label: '쪽\n나누기', tabs: 'page' },
      { cmd: 'tool:options', icon: 'icon-options', label: '환경\n설정', tabs: 'tool' },
    ];
    for (const item of extras) {
      const btn = document.createElement('button');
      btn.className = 'tb-btn';
      btn.dataset.cmd = item.cmd;
      btn.dataset.hopkTabs = item.tabs;
      btn.title = item.label.replace('\n', ' ');
      const iconSpan = document.createElement('span');
      iconSpan.className = `tb-sprite ${item.icon}`;
      const labelSpan = document.createElement('span');
      labelSpan.className = 'tb-label';
      labelSpan.innerHTML = item.label.replace('\n', '<br/>');
      btn.append(iconSpan, labelSpan);
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        dispatcher.dispatch(item.cmd, { anchorEl: btn });
      });
      extraGroup.appendChild(btn);
    }
    toolbar.appendChild(extraGroup);

    const cmdToTabs: Record<string, string> = {
      'edit:cut': 'edit',
      'edit:copy': 'edit',
      'edit:paste': 'edit',
      'view:ctrl-mark': 'view',
      'view:para-mark': 'view',
      'format:char-shape': 'edit format',
      'format:para-shape': 'edit format',
      'format:toggle-numbering': 'format',
      'table:create': 'edit insert table',
      'insert:shape': 'edit insert',
      'insert:image': 'edit insert',
      'insert:symbols': 'insert',
      'insert:hyperlink': 'insert',
      'page:header-create': 'page',
      'page:footer-create': 'page',
      'insert:footnote': 'insert',
      'insert:endnote': 'insert',
      'edit:find': 'edit',
    };

    toolbar.querySelectorAll<HTMLElement>('.tb-group:not(.tb-headerfooter-group):not(.tb-rotate-group) > .tb-btn, .tb-group:not(.tb-headerfooter-group):not(.tb-rotate-group) > .tb-split').forEach((el) => {
      if (el.dataset.hopkTabs) return;
      const cmd = el.dataset.cmd || el.querySelector<HTMLElement>('[data-cmd]')?.dataset.cmd || '';
      const labelText = (el.textContent || '').replace(/\s+/g, '');
      if (HIDDEN_COMMANDS.has(cmd) || el.querySelector('.icon-obj-props') || /^수준|^개체속성/.test(labelText)) {
        el.dataset.hopkTabs = 'never';
        el.hidden = true;
        el.classList.add('hopk-tab-hidden');
        return;
      }
      if (cmd && cmdToTabs[cmd]) {
        el.dataset.hopkTabs = cmdToTabs[cmd];
      } else if (el.id === 'tb-bullet') {
        el.dataset.hopkTabs = 'format';
      } else if (el.querySelector('.icon-format-copy')) {
        el.dataset.hopkTabs = 'edit';
      } else if (el.querySelector('.icon-ctrl-mark, .icon-para-mark, .icon-grid')) {
        el.dataset.hopkTabs = 'view';
      } else if (el.querySelector('.icon-header, .icon-footer, .icon-page-setup')) {
        el.dataset.hopkTabs = 'page';
      } else if (el.querySelector('.icon-footnote, .icon-endnote, .icon-symbols, .icon-hyperlink')) {
        el.dataset.hopkTabs = 'insert';
      } else {
        el.dataset.hopkTabs = 'edit';
      }
    });

    applyDuotoneIcons(document);
    eventBus.on('command-state-changed', () => {
      applyDuotoneIcons(document);
      ensureMenuCarets(menuBar);
    });

    const moreWrap = document.createElement('div');
    moreWrap.className = 'hopk-ribbon-more-wrap hopk-tab-hidden';
    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'tb-btn';
    moreBtn.innerHTML = '<span class="tb-icon-text">⋯</span><span class="tb-label">더 보기</span>';
    const moreMenu = document.createElement('div');
    moreMenu.className = 'hopk-ribbon-more-menu';
    moreMenu.hidden = true;
    moreBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      moreMenu.hidden = !moreMenu.hidden;
    });
    document.addEventListener('mousedown', () => {
      moreMenu.hidden = true;
    });
    moreWrap.append(moreBtn, moreMenu);
    toolbar.appendChild(moreWrap);

    const updateRibbonOverflow = () => {
      const visibleItems: HTMLElement[] = [];
      toolbar.querySelectorAll<HTMLElement>('.tb-group:not(.tb-headerfooter-group):not(.tb-rotate-group) > [data-hopk-tabs]').forEach((el) => {
        if (!el.classList.contains('hopk-tab-hidden')) {
          el.classList.remove('hopk-overflow-hidden');
          visibleItems.push(el);
        }
      });
      moreMenu.replaceChildren();
      moreWrap.classList.add('hopk-tab-hidden');

      const maxRight = toolbar.getBoundingClientRect().right - 72;
      if (maxRight <= 0) return;
      const overflowed: HTMLElement[] = [];
      for (const item of visibleItems) {
        if (item.getBoundingClientRect().right > maxRight) {
          overflowed.push(item);
        }
      }
      if (overflowed.length === 0) return;

      moreWrap.classList.remove('hopk-tab-hidden');
      for (const item of overflowed) {
        item.classList.add('hopk-overflow-hidden');
        const label = (item.querySelector('.tb-label')?.textContent || item.title || '기능').trim();
        const cmd = item.dataset.cmd || item.querySelector<HTMLElement>('[data-cmd]')?.dataset.cmd;
        const menuItem = document.createElement('button');
        menuItem.type = 'button';
        menuItem.className = 'hopk-ribbon-more-item';
        menuItem.textContent = label;
        menuItem.addEventListener('mousedown', (e) => {
          e.preventDefault();
          moreMenu.hidden = true;
          if (cmd) dispatcher.dispatch(cmd, { anchorEl: moreBtn });
          else item.click();
        });
        moreMenu.appendChild(menuItem);
      }
    };

    const setActiveTab = (tab: RibbonTab) => {
      menuBar?.querySelectorAll<HTMLElement>('.menu-item[data-menu]').forEach((item) => {
        item.classList.toggle('hopk-tab-active', item.dataset.menu === tab);
      });
      let visibleGroupCount = 0;
      toolbar.querySelectorAll<HTMLElement>('.tb-group:not(.tb-headerfooter-group):not(.tb-rotate-group)').forEach((group) => {
        let hasVisible = false;
        group.querySelectorAll<HTMLElement>(':scope > [data-hopk-tabs]').forEach((btn) => {
          const tabs = (btn.dataset.hopkTabs || '').split(/\s+/);
          const show = tabs.includes(tab);
          btn.hidden = !show;
          btn.classList.toggle('hopk-tab-hidden', !show);
          btn.classList.remove('hopk-overflow-hidden');
          if (show) hasVisible = true;
        });
        group.classList.toggle('hopk-group-hidden', !hasVisible);
        group.classList.toggle('hopk-group-sep', hasVisible && visibleGroupCount > 0);
        if (hasVisible) visibleGroupCount += 1;
      });
      toolbar.querySelectorAll<HTMLElement>('.tb-sep').forEach((sep) => {
        sep.classList.add('hopk-group-hidden');
      });
      requestAnimationFrame(updateRibbonOverflow);
    };

    const validTabs: Set<string> = new Set(['edit', 'view', 'insert', 'format', 'page', 'table', 'tool']);
    menuBar?.querySelectorAll<HTMLElement>('.menu-item[data-menu]').forEach((item) => {
      const tab = item.dataset.menu || '';
      if (!validTabs.has(tab)) return;
      const titleEl = item.querySelector<HTMLElement>('.menu-title');
      titleEl?.addEventListener('mousedown', () => {
        setActiveTab(tab as RibbonTab);
      });
    });

    setActiveTab('edit');
    new ResizeObserver(() => updateRibbonOverflow()).observe(toolbar);
  }

  const styleBar = document.getElementById('style-bar');
  if (styleBar && !styleBar.querySelector('.hopk-quick-actions')) {
    const quickBar = document.createElement('div');
    quickBar.className = 'hopk-quick-actions';
    const quickItems: Array<{ cmd: string; icon: string; title: string }> = [
      { cmd: 'file:new-doc', icon: 'icon-new-doc', title: '새 문서' },
      { cmd: 'file:open', icon: 'icon-open', title: '열기 (Ctrl+O)' },
      { cmd: 'file:save', icon: 'icon-save', title: '저장 (Ctrl+S)' },
      { cmd: 'file:print', icon: 'icon-print', title: '인쇄 (Ctrl+P)' },
      { cmd: 'edit:undo', icon: 'icon-undo', title: '되돌리기 (Ctrl+Z)' },
      { cmd: 'edit:redo', icon: 'icon-redo', title: '다시 하기 (Ctrl+Shift+Z)' },
    ];
    for (const q of quickItems) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hopk-quick-btn';
      btn.title = q.title;
      btn.innerHTML = DUOTONE_ICONS[q.icon] || '';
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        dispatcher.dispatch(q.cmd, { anchorEl: btn });
      });
      quickBar.appendChild(btn);
    }
    styleBar.prepend(quickBar);
  }

  const editorArea = document.getElementById('editor-area');
  const statusBar = document.getElementById('status-bar');
  if (editorArea && statusBar && !document.getElementById('hopk-doc-tabs')) {
    const tabBar = document.createElement('div');
    tabBar.id = 'hopk-doc-tabs';

    const activeTabEl = document.createElement('span');
    activeTabEl.className = 'hopk-doc-tab';

    const syncDocTabTitle = () => {
      const cleaned = (document.title || '빈 문서 1').replace(/\s*-\s*HOP(-K)?$/i, '').trim();
      activeTabEl.textContent = cleaned || '빈 문서 1';
    };
    syncDocTabTitle();
    const titleEl = document.querySelector('title');
    if (titleEl) {
      new MutationObserver(syncDocTabTitle).observe(titleEl, { childList: true, characterData: true, subtree: true });
    }

    const addTabBtn = document.createElement('button');
    addTabBtn.type = 'button';
    addTabBtn.className = 'hopk-doc-tab-add';
    addTabBtn.textContent = '+';
    addTabBtn.title = '새 문서 창 열기 (Ctrl+Shift+N)';
    addTabBtn.addEventListener('click', () => {
      dispatcher.dispatch('file:new-window');
    });

    tabBar.append(activeTabEl, addTabBtn);
    editorArea.insertAdjacentElement('afterend', tabBar);
  }

  const zoomOutBtn = document.getElementById('sb-zoom-out');
  if (zoomOutBtn && !document.getElementById('hopk-zoom-slider')) {
    const slider = document.createElement('input');
    slider.id = 'hopk-zoom-slider';
    slider.type = 'range';
    slider.min = '50';
    slider.max = '200';
    slider.step = '5';
    slider.value = '100';
    slider.title = '문서 확대 비율';
    slider.addEventListener('input', () => {
      setZoom(Number(slider.value) / 100);
    });
    zoomOutBtn.insertAdjacentElement('afterend', slider);

    eventBus.on('zoom-level-display', (zoom) => {
      const pct = Math.round(Number(zoom) * 100);
      if (Number.isFinite(pct)) {
        slider.value = String(Math.max(50, Math.min(200, pct)));
      }
    });
  }
}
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
const DEFAULT_UI_SCALE: UiScale = 1.15;

const HIDDEN_COMMANDS = new Set([
  'format:level-increase',
  'format:level-decrease',
  'format:object-properties',
]);

// 한글 2024 톤 정밀 리디자인 벡터 아이콘 (24x24 균일 그리드, 1.45px 슬레이트 라인 + 절제된 포인트)
const DUOTONE_ICONS: Record<string, string> = {
  'icon-new-doc': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h7.5L18 8v12.5H6V3.5z" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><path d="M13.5 3.5V8H18" stroke="#3F4652" stroke-width="1.45"/></svg>',
  'icon-open': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 6.5h5.2l1.8 2h10v10H3.5v-12z" fill="#FEF3C7" stroke="#D97706" stroke-width="1.45"/><path d="M3.5 10.5h17" stroke="#F59E0B" stroke-width="1.2"/></svg>',
  'icon-save': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11l3 3v13H5V4z" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><path d="M8 4v5h7V4" stroke="#3F4652" stroke-width="1.35"/><rect x="8" y="13.5" width="8" height="6.5" rx="0.5" fill="#EFF6FF" stroke="#1D70F5" stroke-width="1.35"/></svg>',
  'icon-print': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8V4h10v4" stroke="#3F4652" stroke-width="1.45"/><rect x="3.5" y="8" width="17" height="8" rx="1.5" fill="#F8FAFC" stroke="#3F4652" stroke-width="1.45"/><rect x="7" y="13.5" width="10" height="6.5" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><circle cx="17" cy="11" r="1" fill="#1D70F5"/></svg>',
  'icon-undo': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7L4.5 11.5 9 16" stroke="#3F4652" stroke-width="1.6"/><path d="M5 11.5h9.5a4.5 4.5 0 0 1 0 9H11" stroke="#3F4652" stroke-width="1.6"/></svg>',
  'icon-redo': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M15 7l4.5 4.5L15 16" stroke="#3F4652" stroke-width="1.6"/><path d="M19 11.5H9.5a4.5 4.5 0 0 0 0 9H13" stroke="#3F4652" stroke-width="1.6"/></svg>',
  'icon-cut': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.2" cy="17.5" r="2.6" stroke="#3F4652" stroke-width="1.45"/><circle cx="16.8" cy="17.5" r="2.6" stroke="#3F4652" stroke-width="1.45"/><path d="M9.1 15.5L17.2 4.8M14.9 15.5L6.8 4.8" stroke="#3F4652" stroke-width="1.5"/></svg>',
  'icon-copy': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="3.5" width="10.5" height="13.5" rx="1.2" fill="#F9FAFB" stroke="#6B7280" stroke-width="1.35"/><rect x="9" y="7" width="10.5" height="13.5" rx="1.2" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><path d="M11.8 11h5M11.8 14h5M11.8 17h3.2" stroke="#9CA3AF" stroke-width="1.3"/></svg>',
  'icon-paste': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="4.5" width="11" height="14.5" rx="1.5" fill="#FDE68A" stroke="#D97706" stroke-width="1.4"/><path d="M8 3.5h4v2.2H8z" fill="#FFFFFF" stroke="#D97706" stroke-width="1.3"/><rect x="10" y="8.5" width="9.5" height="12" rx="1.2" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><path d="M12.5 12h4.5M12.5 15h4.5M12.5 18h2.8" stroke="#9CA3AF" stroke-width="1.25"/></svg>',
  'icon-format-copy': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="3.5" width="11" height="14" rx="1.2" fill="#FFFFFF" stroke="#6B7280" stroke-width="1.35"/><path d="M7.2 7.5h5.6M7.2 10.5h5.6M7.2 13.5h3.5" stroke="#9CA3AF" stroke-width="1.3"/><path d="M17 11l2.5 2.5-5.5 5.5-2.8.4.4-2.8L17 11z" fill="#DBEAFE" stroke="#1D70F5" stroke-width="1.35"/></svg>',
  'icon-delete': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14M9.5 4h5M7 7l.8 12.5h8.4L17 7" stroke="#3F4652" stroke-width="1.45"/><path d="M10.5 11v5M13.5 11v5" stroke="#EF4444" stroke-width="1.4"/></svg>',
  'icon-select-all': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="4.5" width="13" height="13" rx="1" stroke="#1D70F5" stroke-width="1.4" stroke-dasharray="2.5 2"/><path d="M14.5 14.5l5 2-2.2.9-.9 2.2-1.9-5.1z" fill="#3F4652" stroke="#3F4652" stroke-width="1"/></svg>',
  'icon-char-shape': '<svg viewBox="0 0 24 24" fill="none"><text x="2.5" y="13.5" fill="#3F4652" font-size="11.5" font-weight="600" font-family="Malgun Gothic, sans-serif">가</text><text x="10.5" y="20.5" fill="#1D70F5" font-size="12" font-weight="700" font-family="Malgun Gothic, sans-serif">가</text></svg>',
  'icon-para-shape': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h15.5M4 10h15.5M4 14h10M4 18h8.5" stroke="#4B5563" stroke-width="1.45"/><path d="M14.5 16.5l2.2 2.2 4.3-4.5" stroke="#1D70F5" stroke-width="1.75"/></svg>',
  'icon-table': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="1.2" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><path d="M3.5 5.7c0-.7.5-1.2 1.2-1.2h14.6c.7 0 1.2.5 1.2 1.2V9h-17V5.7z" fill="#DBEAFE" stroke="#1D70F5" stroke-width="1.3"/><path d="M3.5 14.2h17M9.2 9v10.5M14.8 9v10.5" stroke="#6B7280" stroke-width="1.25"/></svg>',
  'icon-shape': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4.5" width="9.5" height="9.5" rx="1" fill="#F3F4F6" stroke="#6B7280" stroke-width="1.35"/><circle cx="14.8" cy="14.2" r="4.8" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.4"/><path d="M14.5 10.5l4.2 7.2h-8.4l4.2-7.2z" fill="#DBEAFE" stroke="#1D70F5" stroke-width="1.35"/></svg>',
  'icon-textbox': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="1.2" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><text x="7.5" y="16" fill="#3F4652" font-size="10.5" font-weight="600" font-family="Malgun Gothic, sans-serif">가</text></svg>',
  'icon-image': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="1.5" fill="#EFF6FF" stroke="#3F4652" stroke-width="1.45"/><circle cx="8.5" cy="9.2" r="1.6" fill="#F59E0B"/><path d="M4.2 18.8l5.2-5 3.6 3.4 2.6-2.4 4.2 4H4.2z" fill="#BBF7D0" stroke="#16A34A" stroke-width="1.2"/></svg>',
  'icon-find': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.8" cy="10.8" r="6" fill="#F9FAFB" stroke="#3F4652" stroke-width="1.5"/><path d="M15.4 15.4L20 20" stroke="#1D70F5" stroke-width="1.8"/></svg>',
  'icon-find-replace': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><text x="3.5" y="11" fill="#3F4652" font-size="8.8" font-weight="700" font-family="Malgun Gothic, sans-serif">가</text><text x="13.2" y="19.5" fill="#1D70F5" font-size="8.8" font-weight="700" font-family="Malgun Gothic, sans-serif">나</text><path d="M12.5 6.5h5.5l-2-2M11.5 17.5H6l2 2" stroke="#3F4652" stroke-width="1.45"/></svg>',
  'icon-zoom-menu-in': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="5.8" stroke="#3F4652" stroke-width="1.45"/><path d="M10.5 8v5M8 10.5h5M15 15l4.5 4.5" stroke="#3F4652" stroke-width="1.45"/></svg>',
  'icon-zoom-menu-out': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="5.8" stroke="#3F4652" stroke-width="1.45"/><path d="M8 10.5h5M15 15l4.5 4.5" stroke="#3F4652" stroke-width="1.45"/></svg>',
  'icon-page-setup': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="1.2" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><path d="M8 3.5v17M16 3.5v17M5 7h14M5 17h14" stroke="#EF4444" stroke-width="1.05" stroke-dasharray="1.8 1.5"/></svg>',
  'icon-header': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="1.2" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><rect x="7" y="5.5" width="10" height="3.2" fill="#DBEAFE" stroke="#1D70F5" stroke-width="1.15"/><path d="M7.5 12h9M7.5 15h9" stroke="#9CA3AF" stroke-width="1.25"/></svg>',
  'icon-footer': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="1.2" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><path d="M7.5 8h9M7.5 11h9" stroke="#9CA3AF" stroke-width="1.25"/><rect x="7" y="15.2" width="10" height="3.2" fill="#DBEAFE" stroke="#1D70F5" stroke-width="1.15"/></svg>',
  'icon-footnote': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="1.2" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><path d="M7.5 15.5h9" stroke="#3F4652" stroke-width="1.25"/><text x="8.2" y="13" fill="#1D70F5" font-size="8.5" font-weight="700">1)</text></svg>',
  'icon-endnote': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="1.2" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><text x="8.2" y="14.5" fill="#3F4652" font-size="8.5" font-weight="700">i)</text></svg>',
  'icon-symbols': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="4.5" width="15" height="15" rx="1.5" fill="#FFFFFF" stroke="#3F4652" stroke-width="1.45"/><text x="7.5" y="16" fill="#3F4652" font-size="11" font-weight="600">※</text></svg>',
  'icon-hyperlink': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 14.5l5-5" stroke="#1D70F5" stroke-width="1.6"/><path d="M10.5 16.5l-1.6 1.6a3.5 3.5 0 0 1-5-5l1.6-1.6M13.5 7.5l1.6-1.6a3.5 3.5 0 0 1 5 5l-1.6 1.6" stroke="#3F4652" stroke-width="1.45"/></svg>',
  'icon-obj-props': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="5.5" width="15" height="13" rx="1.5" stroke="#3F4652" stroke-width="1.45"/><circle cx="12" cy="12" r="2.6" stroke="#1D70F5" stroke-width="1.4"/></svg>',
  'icon-ctrl-mark': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="4.5" width="15" height="15" rx="1.5" fill="#FFFFFF" stroke="#6B7280" stroke-width="1.35"/><text x="8" y="16" fill="#1D70F5" font-size="11" font-weight="700">¶</text></svg>',
  'icon-para-mark': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="4.5" width="15" height="15" rx="1.5" fill="#FFFFFF" stroke="#6B7280" stroke-width="1.35"/><text x="7.5" y="16" fill="#3F4652" font-size="11" font-weight="700">↵</text></svg>',
  'icon-grid': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="4.5" width="15" height="15" stroke="#6B7280" stroke-width="1.35"/><path d="M9.5 4.5v15M14.5 4.5v15M4.5 9.5h15M4.5 14.5h15" stroke="#9CA3AF" stroke-width="1.15"/></svg>',
  'icon-options': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="6.5" stroke="#3F4652" stroke-width="1.45"/><circle cx="12" cy="12" r="2.4" stroke="#1D70F5" stroke-width="1.45"/></svg>',
  'icon-help': '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7.5" stroke="#3F4652" stroke-width="1.45"/><path d="M12 11v5" stroke="#3F4652" stroke-width="1.6"/><circle cx="12" cy="8.2" r="1" fill="#1D70F5"/></svg>',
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
        if (el.dataset.hopkIconKey !== key || !el.querySelector('svg')) {
          el.innerHTML = DUOTONE_ICONS[key];
          el.dataset.hopkIconKey = key;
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

function bindClipboardButtons(dispatcher: HopkDispatcher): void {
  const clipCmds = new Set(['edit:cut', 'edit:copy', 'edit:paste']);
  document.querySelectorAll<HTMLElement>('[data-cmd]').forEach((el) => {
    const cmd = el.dataset.cmd || '';
    if (!clipCmds.has(cmd) || el.dataset.hopkClipBound === '1') return;
    el.dataset.hopkClipBound = '1';
    el.addEventListener('mousedown', (e) => {
      e.preventDefault();
    });
    el.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        dispatcher.dispatch(cmd, { anchorEl: el });
      } catch {
        // fallback below
      }
    });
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
  bindClipboardButtons(dispatcher);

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
    bindClipboardButtons(dispatcher);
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
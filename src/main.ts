import './ui/theme.css';
import { saveDraft } from './app/draft';
import { IdbRecentStore } from './app/recentProject';
import { createProjectSwitcher, LEAVE_QUESTION } from './app/projectSwitch';
import { chooseStartup } from './app/startup';
import type { AppStore } from './app/store';
import { isFsAccessSupported } from './app/support';
import { FsAccessStorage } from './storage/fsAccessStorage';
import { mountApp, type AppView } from './ui/app';

const root = document.getElementById('app')!;
const recent = new IdbRecentStore();
const supported = isFsAccessSupported(window);
let view: AppView | null = null;

async function pickDirectory(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const picker = (window as unknown as {
      showDirectoryPicker(o: { mode: 'readwrite' }): Promise<FileSystemDirectoryHandle>;
    }).showDirectoryPicker;
    return await picker.call(window, { mode: 'readwrite' });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return null;
    throw e;
  }
}

const makeStorage = (h: FileSystemDirectoryHandle) => new FsAccessStorage(h);

const switcher = createProjectSwitcher({
  supported,
  getStore: () => view?.store ?? null,
  isDirty: () => view?.isDirty() ?? false,
  confirmLeave: () => window.confirm(LEAVE_QUESTION),
  promptTitle: () => window.prompt('專案標題', '未命名 MV'),
  pickDirectory,
  makeStorage,
  recent,
  enter,
});

async function enter(store: AppStore) {
  view?.destroy();
  const canReopen = supported && (await recent.get()) !== null;
  view = mountApp(root, store, {
    onNewProject: () => void switcher.newProject(),
    onOpenProject: () => void switcher.openFolder(),
    onReopen: canReopen ? () => void switcher.reopen() : undefined,
    saveDraft: () => saveDraft(store, { supported, pickDirectory, makeStorage, remember: (h) => recent.set(h) }),
  });
}

void chooseStartup({ supported, recent }).then(({ store }) => enter(store));

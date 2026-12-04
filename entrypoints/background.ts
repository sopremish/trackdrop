import { extensionStorage } from '../lib/storage/extensionStorage';

export default defineBackground(() => {
  const onTabRemoved = async (tabId: number) => {
    const preferred = await extensionStorage.getPreferredTabId();
    if (preferred === tabId) {
      await extensionStorage.setPreferredTabId(null);
    }
  };

  chrome.tabs.onRemoved.addListener(onTabRemoved);
});

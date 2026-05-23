// storage.ts : 保存アダプタ。拡張では chrome.storage.local。将来のPWAは localStorage 等に差し替えるだけ。
// 画面/ロジックは必ずこの store 経由で保存し、chrome.storage を直接散在させない。
export interface Store {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
}
export const store: Store = {
  get<T>(key: string): Promise<T | null> {
    return new Promise<T | null>((resolve, reject) => {
      chrome.storage.local.get(key, (items: Record<string, unknown>) => {
        const error = chrome.runtime.lastError;
        if (error !== undefined) {
          reject(new Error(error.message));
          return;
        }

        resolve((items[key] as T | undefined) ?? null);
      });
    });
  },
  set<T>(key: string, value: T): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      chrome.storage.local.set({ [key]: value }, () => {
        const error = chrome.runtime.lastError;
        if (error !== undefined) {
          reject(new Error(error.message));
          return;
        }

        resolve();
      });
    });
  },
  remove(key: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      chrome.storage.local.remove(key, () => {
        const error = chrome.runtime.lastError;
        if (error !== undefined) {
          reject(new Error(error.message));
          return;
        }

        resolve();
      });
    });
  },
};

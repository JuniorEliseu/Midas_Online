const storage = new Map();

export function resetBrowserMocks() {
  storage.clear();
  classListSet.clear();
  styleProps.clear();
  scrollCalls.length = 0;
}

export const classListSet = new Set();
export const styleProps = new Map();
export const scrollCalls = [];

if (!globalThis.localStorage) {
  globalThis.localStorage = {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
    clear: () => storage.clear(),
  };
}

if (!globalThis.document) {
  globalThis.document = {
    documentElement: {
      classList: {
        add: (cls) => classListSet.add(cls),
        remove: (cls) => classListSet.delete(cls),
        contains: (cls) => classListSet.has(cls),
      },
      style: {
        setProperty: (k, v) => styleProps.set(k, v),
        getPropertyValue: (k) => styleProps.get(k) || '',
      },
    },
  };
}

if (!globalThis.window) {
  globalThis.window = {
    scrollTo: (opts) => scrollCalls.push(opts),
  };
}

if (typeof globalThis.navigator?.onLine === 'undefined') {
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: true },
    configurable: true,
    writable: true,
  });
}

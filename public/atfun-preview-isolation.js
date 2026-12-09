(() => {
  "use strict";

  const prefix = "atfun-preview-17.60.113.29:";

  function makeStorageView(storage, scope) {
    const scopedKeys = () => {
      const keys = [];
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (key?.startsWith(scope)) keys.push(key.slice(scope.length));
      }
      return keys;
    };

    return new Proxy(Object.create(null), {
      get(_target, property) {
        if (property === "length") return scopedKeys().length;
        if (property === "key") {
          return (index) => {
            const numericIndex = Number(index);
            if (!Number.isInteger(numericIndex) || numericIndex < 0) return null;
            return scopedKeys()[numericIndex] ?? null;
          };
        }
        if (property === "getItem") return (key) => storage.getItem(scope + String(key));
        if (property === "setItem") {
          return (key, value) => storage.setItem(scope + String(key), String(value));
        }
        if (property === "removeItem") return (key) => storage.removeItem(scope + String(key));
        if (property === "clear") {
          return () => scopedKeys().forEach((key) => storage.removeItem(scope + key));
        }
        if (property === Symbol.toStringTag) return "Storage";
        if (typeof property === "string") return storage.getItem(scope + property) ?? undefined;
        return undefined;
      },
      set(_target, property, value) {
        if (typeof property !== "string") return false;
        storage.setItem(scope + property, String(value));
        return true;
      },
      deleteProperty(_target, property) {
        if (typeof property !== "string") return false;
        storage.removeItem(scope + property);
        return true;
      },
      ownKeys() {
        return scopedKeys();
      },
      has(_target, property) {
        return typeof property === "string" && scopedKeys().includes(property);
      },
      getOwnPropertyDescriptor(_target, property) {
        if (typeof property !== "string" || !scopedKeys().includes(property)) return undefined;
        return {
          configurable: true,
          enumerable: true,
          writable: true,
          value: storage.getItem(scope + property),
        };
      },
    });
  }

  function replaceWindowProperty(name, value) {
    Object.defineProperty(window, name, {
      configurable: true,
      value,
    });
  }

  try {
    const nativeLocalStorage = window.localStorage;
    const isolatedLocalStorage = makeStorageView(nativeLocalStorage, `${prefix}local:`);
    replaceWindowProperty("localStorage", isolatedLocalStorage);
    if (window.localStorage !== isolatedLocalStorage)
      throw new Error("localStorage isolation failed");

    const nativeSessionStorage = window.sessionStorage;
    const isolatedSessionStorage = makeStorageView(nativeSessionStorage, `${prefix}session:`);
    replaceWindowProperty("sessionStorage", isolatedSessionStorage);
    if (window.sessionStorage !== isolatedSessionStorage)
      throw new Error("sessionStorage isolation failed");

    const nativeIndexedDB = window.indexedDB;
    if (nativeIndexedDB) {
      const databaseScope = `${prefix}db:`;
      const isolatedIndexedDB = {
        open(name, ...args) {
          return nativeIndexedDB.open(databaseScope + String(name), ...args);
        },
        deleteDatabase(name) {
          return nativeIndexedDB.deleteDatabase(databaseScope + String(name));
        },
        async databases() {
          if (typeof nativeIndexedDB.databases !== "function") return [];
          const databases = await nativeIndexedDB.databases();
          return databases
            .filter((database) => database.name?.startsWith(databaseScope))
            .map((database) => ({ ...database, name: database.name.slice(databaseScope.length) }));
        },
        cmp: nativeIndexedDB.cmp.bind(nativeIndexedDB),
      };
      replaceWindowProperty("indexedDB", isolatedIndexedDB);
    }

    const nativeCaches = window.caches;
    if (nativeCaches) {
      const cacheScope = `${prefix}cache:`;
      const isolatedCaches = {
        open(name) {
          return nativeCaches.open(cacheScope + String(name));
        },
        has(name) {
          return nativeCaches.has(cacheScope + String(name));
        },
        delete(name) {
          return nativeCaches.delete(cacheScope + String(name));
        },
        async keys() {
          const names = await nativeCaches.keys();
          return names
            .filter((name) => name.startsWith(cacheScope))
            .map((name) => name.slice(cacheScope.length));
        },
        async match(request, options) {
          for (const name of await this.keys()) {
            const cache = await this.open(name);
            const response = await cache.match(request, options);
            if (response) return response;
          }
          return undefined;
        },
      };
      replaceWindowProperty("caches", isolatedCaches);
    }

    const serviceWorkerContainer = window.ServiceWorkerContainer;
    if (serviceWorkerContainer?.prototype) {
      Object.defineProperty(serviceWorkerContainer.prototype, "register", {
        configurable: true,
        value() {
          return Promise.reject(
            new DOMException(
              "Service workers are disabled in this standalone preview.",
              "SecurityError",
            ),
          );
        },
      });
    }

    document.documentElement.dataset.atfunPreviewIsolation = "enabled";
  } catch (error) {
    document.documentElement.dataset.atfunPreviewIsolation = "failed";
    console.error("ATFUN preview storage isolation failed.", error);
  }
})();

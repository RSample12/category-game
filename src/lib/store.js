import { useSyncExternalStore } from 'react';

/** A value that lives outside React, for what several screens share. `use()` keeps a component up to date with it. */
export function createStore(value) {
  const listeners = new Set();
  const get = () => value;
  const watch = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return {
    get,
    watch,
    set(next) {
      value = next;
      listeners.forEach((listener) => listener());
    },
    use: () => useSyncExternalStore(watch, get),
  };
}

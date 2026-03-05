/**
 * storage.js — localStorage abstraction layer
 * All persistence goes through this module.
 */

const Storage = (() => {
  const KEY = 'targetboard_v1';

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '{}');
    } catch {
      return {};
    }
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      console.error('TargetBoard: Failed to save state', e);
    }
  }

  function clear() {
    localStorage.removeItem(KEY);
  }

  return { load, save, clear };
})();

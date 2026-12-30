import { normalizeState } from './storage.js';

export function exportStateToJson(state) {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedJson(text) {
  const parsed = JSON.parse(text);
  const candidate = parsed && parsed.data ? parsed.data : parsed;
  if (!candidate || typeof candidate !== 'object' || !('semester' in candidate)) {
    throw new Error('Invalid attendance planner backup file.');
  }
  return normalizeState(candidate);
}

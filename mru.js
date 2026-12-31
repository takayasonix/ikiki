export const LIMIT = 5;

export function remember(history, tabId) {
  return [tabId, ...history.filter(id => id !== tabId)];
}

export function recentTabs(tabs, history) {
  const byId = new Map(tabs.map(tab => [tab.id, tab]));
  const active = tabs.find(tab => tab.active);
  const known = history.filter(id => byId.has(id));
  const remaining = tabs
    .filter(tab => !known.includes(tab.id))
    .sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))
    .map(tab => tab.id);
  const order = [...known, ...remaining];
  return (active ? remember(order, active.id) : order)
    .slice(0, LIMIT)
    .map(id => byId.get(id));
}

export function move(index, delta, length) {
  return length ? ((index + delta) % length + length) % length : 0;
}

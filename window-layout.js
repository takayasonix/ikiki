// Use the page viewport, which already excludes browser toolbars/side panels.
// Centering is handled by CSS inside that viewport; no OS-window coordinates.
export function switcherPanelWidth(viewportWidth, tabCount) {
  const count = Math.max(1, Math.min(5, tabCount));
  const margin = viewportWidth <= 650 ? 24 : 80;
  return Math.max(0, Math.min(1280, viewportWidth - margin, count * 250 + 36));
}

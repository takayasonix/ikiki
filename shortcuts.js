const REQUIRED = 'next-tab';
const OPTIONAL = 'previous-tab';

export function shortcutStatus(commands, os = '') {
  const byName = new Map(commands.map(command => [command.name, command.shortcut || '']));
  const expectedNextShortcut = 'Alt+Q';
  const expectedPreviousShortcut = 'Alt+Shift+Q';
  return {
    missingRequiredShortcut: !byName.get(REQUIRED),
    missingReverseShortcut: !byName.get(OPTIONAL),
    nextShortcut: byName.get(REQUIRED) || '',
    previousShortcut: byName.get(OPTIONAL) || '',
    expectedNextShortcut,
    expectedPreviousShortcut
  };
}

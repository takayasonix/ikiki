// Q shortcuts are handled by Chrome commands. Releasing Alt/Control commits.
export function bindSwitcherInput({ target, step, commit, cancel, isActive = () => true }) {
  function keydown(event) {
    if (!isActive() || event.isComposing || event.metaKey) return;
    if (event.ctrlKey) return;
    let action;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      action = () => step(['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1);
    } else if (event.key === 'Escape') action = cancel;
    else if (event.key === 'Enter' && event.target?.id !== 'shortcuts') action = commit;
    if (!action) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    action();
  }
  function keyup(event) {
    if (!isActive()) return;
    if (['Alt', 'Control'].includes(event.key) ||
        ['AltLeft', 'AltRight', 'ControlLeft', 'ControlRight'].includes(event.code)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      commit();
    }
  }
  target.addEventListener('keydown', keydown, { capture: true });
  target.addEventListener('keyup', keyup, { capture: true });
  return () => {
    target.removeEventListener('keydown', keydown, { capture: true });
    target.removeEventListener('keyup', keyup, { capture: true });
  };
}

// macOS sends Control-click as contextmenu instead of click.
export function bindCardActivation(target, activate) {
  target.addEventListener('click', event => {
    if (event.button === 0) activate();
  });
  target.addEventListener('contextmenu', event => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    event.stopPropagation();
    activate();
  });
}

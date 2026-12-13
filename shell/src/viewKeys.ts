// A web view's key, named the way the shortcut engine names it (KeyboardEvent.code otherwise).
export function viewKeyToken(code: string): string {
  switch (code) {
    case 'MetaLeft':
    case 'MetaRight':
    case 'OSLeft':
    case 'OSRight':
      return 'Super';
    case 'ControlLeft':
    case 'ControlRight':
      return 'Control';
    case 'AltLeft':
    case 'AltRight':
      return 'Alt';
    default:
      return code;
  }
}

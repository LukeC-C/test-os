/** What the mock admin terminal can reach: service sign-ins and the agent list. */
export interface TerminalContext {
  services: string[];
  agents: string[];
  signIn(svc: string): void;
  signOut(svc: string): void;
}

export interface CommandResult {
  output: string[];
  clear?: boolean;
}

/** Runs one line in the Admin terminal (spec §9.7). Only mock commands; nothing touches the real system. */
export function runCommand(input: string, ctx: TerminalContext): CommandResult {
  const [cmd, arg] = input.trim().split(/\s+/);
  switch (cmd) {
    case '':
    case undefined:
      return { output: [] };
    case 'help':
      return {
        output: [
          'help               list commands',
          'clear              clear the screen',
          'agents             list agent ids',
          'signin <service>   mark a service signed in',
          'signout <service>  mark a service signed out',
          `services: ${ctx.services.join(', ')}`,
        ],
      };
    case 'clear':
      return { output: [], clear: true };
    case 'agents':
      return { output: [...ctx.agents] };
    case 'signin':
    case 'signout': {
      if (!arg) return { output: [`usage: ${cmd} <service>`] };
      if (!ctx.services.includes(arg)) return { output: [`unknown service: ${arg}`] };
      if (cmd === 'signin') ctx.signIn(arg);
      else ctx.signOut(arg);
      return { output: [`${cmd === 'signin' ? 'signed in' : 'signed out'}: ${arg}`] };
    }
    default:
      return { output: [`command not found: ${cmd}`] };
  }
}

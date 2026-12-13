import { useEffect, useRef, useState } from 'react';
import { runCommand } from '../admin/terminal';
import { useAgentStore } from '../agents/agentStore';
import { useAuthStore } from '../auth/authStore';
import { useConfig } from '../config/configStore';
import type { TabProps } from '../workspace/registry';
import '../admin/admin.css';
import SampleTag from '../ui/SampleTag';

const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour12: false });

/** Admin ★ tab: every agent's log stream, filterable, plus a mock command line. */
export default function TerminalTab(_: TabProps) {
  const { system, workspaces } = useConfig();
  const logs = useAgentStore((s) => s.logs);
  const agents = Object.values(workspaces).flatMap((w) => w.agents.map((a) => a.id));
  const [filter, setFilter] = useState('all');
  const [lines, setLines] = useState<string[]>([]);
  const [cmd, setCmd] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const shown = filter === 'all' ? logs : logs.filter((l) => l.agentId === filter);

  useEffect(() => {
    logRef.current?.scrollTo?.({ top: logRef.current.scrollHeight });
  }, [shown.length]);

  const run = () => {
    const { signIn, signOut } = useAuthStore.getState();
    const res = runCommand(cmd, { services: Object.keys(system.serviceLabels), agents, signIn, signOut });
    setLines(res.clear ? [] : [...lines, `$ ${cmd}`, ...res.output]);
    setCmd('');
  };

  return (
    <div className="terminal">
      <div className="terminal__head">
        <span className="pane-title">Logs</span>
        <SampleTag />
        <select aria-label="Filter logs" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All agents</option>
          {agents.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>
      <div className="terminal__logs" role="log" aria-label="Agent logs" ref={logRef}>
        {shown.map((l, i) => (
          <div key={i} className="terminal__line">
            <span className="terminal__time">{clock(l.at)}</span> <span className="terminal__agent">[{l.agentId}]</span>{' '}
            <span>{l.text}</span>
          </div>
        ))}
        {shown.length === 0 && <div className="terminal__hint">No log lines yet.</div>}
      </div>
      <div className="terminal__console">
        <div className="terminal__out" role="log" aria-label="Command output">
          {lines.map((l, i) => (
            <div key={i} className="terminal__line">
              {l}
            </div>
          ))}
        </div>
        <form
          className="terminal__prompt"
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          <span aria-hidden="true">$</span>
          <input aria-label="Command" placeholder="help" spellCheck={false} value={cmd} onChange={(e) => setCmd(e.target.value)} />
        </form>
      </div>
    </div>
  );
}

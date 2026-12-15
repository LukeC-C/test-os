import { z } from 'zod';
import { workspaceIds, type WorkspaceId } from './workspaceIds';

export { workspaceIds, type WorkspaceId };

export const paneKinds = [
  'agents', 'chat', 'todo', 'notes', 'browser', 'email', 'workTabs', 'ideas',
  'products', 'wardrobe', 'calendar', 'appField', 'adminConsole',
] as const;
export type PaneKind = (typeof paneKinds)[number];

export type LayoutNode =
  | { type: 'pane'; id: string; pane: PaneKind; label?: string; url?: string; keepAwake?: boolean }
  | { type: 'split'; id: string; dir: 'row' | 'column'; sizes: number[]; children: LayoutNode[] };

const paneNode = z.object({
  type: z.literal('pane'),
  id: z.string().min(1),
  pane: z.enum(paneKinds),
  label: z.string().optional(),
  /** A web pane's page (the shell shows it in a real browser view). */
  url: z.string().optional(),
  /** Never put this pane's page to sleep. */
  keepAwake: z.boolean().optional(),
});

const layoutSchema: z.ZodType<LayoutNode> = z.lazy(() =>
  z.union([
    paneNode,
    z
      .object({
        type: z.literal('split'),
        id: z.string().min(1),
        dir: z.enum(['row', 'column']),
        sizes: z.array(z.number().positive()),
        children: z.array(layoutSchema).min(2),
      })
      .superRefine((s, ctx) => {
        if (s.sizes.length !== s.children.length) {
          ctx.addIssue({ code: 'custom', path: ['sizes'], message: `sizes has ${s.sizes.length} entries for ${s.children.length} children` });
        }
        const sum = s.sizes.reduce((a, b) => a + b, 0);
        if (Math.abs(sum - 100) > 0.5) {
          ctx.addIssue({ code: 'custom', path: ['sizes'], message: `sizes must sum to 100 (got ${sum})` });
        }
      }),
  ]),
);

const effortSchema = z.enum(['low', 'medium', 'high']);
export type Effort = z.infer<typeof effortSchema>;

const bubble = z.string().refine((s) => s.trim().split(/\s+/).length <= 8, { message: 'bubble is over 8 words' });

const agentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  icon: z.string().min(1),
  effort: effortSchema,
  escalateOn: z.string().optional(),
  escalatesTo: effortSchema.optional(),
  memory: z.boolean(),
  mock: z.object({
    /** Notable, non-routine events; shown briefly as a bubble. Agents are otherwise silent. */
    bubbles: z.array(bubble).min(1),
    /** Routine work; goes to the Admin log stream only, never to a bubble. */
    routine: z.array(z.string()).optional(),
    replies: z.array(z.string()).min(1),
    notifications: z.array(z.string()).optional(),
    popups: z.array(z.string()).optional(),
    ideaProposals: z.array(z.string()).optional(),
  }),
});
export type AgentConfig = z.infer<typeof agentSchema>;

function paneIds(node: LayoutNode, out: string[] = []): string[] {
  if (node.type === 'pane') out.push(node.id);
  else node.children.forEach((c) => paneIds(c, out));
  return out;
}

const workspaceSchema = z
  .object({
    id: z.enum(workspaceIds),
    name: z.string().min(1),
    icon: z.string().min(1),
    lockType: z.enum(['in', 'out']).nullable(),
    prereqs: z.array(z.string()),
    allowNewTabs: z.boolean(),
    drawer: z.boolean(),
    layout: layoutSchema,
    agents: z.array(agentSchema),
  })
  .superRefine((w, ctx) => {
    const ids = paneIds(w.layout);
    const dup = ids.find((id, i) => ids.indexOf(id) !== i);
    if (dup) ctx.addIssue({ code: 'custom', path: ['layout'], message: `duplicate pane id "${dup}"` });
    const agentIds = w.agents.map((a) => a.id);
    const dupAgent = agentIds.find((id, i) => agentIds.indexOf(id) !== i);
    if (dupAgent) ctx.addIssue({ code: 'custom', path: ['agents'], message: `duplicate agent id "${dupAgent}"` });
  });
export type WorkspaceConfig = z.infer<typeof workspaceSchema>;

const systemSchema = z.object({
  superKey: z.enum(['Alt', 'Meta']),
  dialHoldMs: z.number().int().positive(),
  tooltipDelayMs: z.number().int().nonnegative(),
  notificationMax: z.number().int().positive(),
  lockPresetsMin: z.array(z.number().int().min(1).max(600)).min(1),
  volumeStep: z.number().positive(),
  workspaceOrder: z.array(z.enum(workspaceIds)).length(workspaceIds.length),
  serviceLabels: z.record(z.string(), z.string()),
  /** true: mock agents, sample data and seeds, as in the browser prototype. The shell defaults it to false. */
  demo: z.boolean(),
  /** Minutes before a hidden web view goes to sleep. */
  sleepAfterMin: z.number().int().min(1),
  /** Display scale for the shell UI. */
  uiScale: z.number().min(0.5).max(3),
  /** Native app id (desktop file name) to the workspace it opens in. */
  defaultAppTags: z.record(z.string(), z.enum(workspaceIds)),
  /** Hosts (and their subdomains) that open in the Workspace's Chrome instead of a pane: services that refuse
   *  sign-in there (design §7.2). Plain host names; a leading "*." or "." is allowed. */
  chromeOnly: z.array(z.string().regex(/^(\*\.|\.)?[a-z0-9-]+(\.[a-z0-9-]+)*$/i, 'a host name, like accounts.google.com')),
  /** Sites that open as apps from the launcher. */
  webApps: z.array(z.object({ id: z.string().min(1), name: z.string().min(1), url: z.string().min(1), workspace: z.enum(workspaceIds) })),
});
export type SystemConfig = z.infer<typeof systemSchema>;
export type WebApp = SystemConfig['webApps'][number];

export interface AppConfig {
  system: SystemConfig;
  workspaces: Record<WorkspaceId, WorkspaceConfig>;
}

export interface RawConfig {
  system: unknown;
  workspaces: unknown[];
}

export type ParseResult = { ok: true; config: AppConfig } | { ok: false; error: string };

/** Renders an issue path using workspace and agent ids instead of array indexes. */
function formatPath(prefix: string, data: unknown, path: PropertyKey[]): string {
  let out = prefix;
  let cur: any = data;
  let parent: PropertyKey | undefined;
  for (const seg of path) {
    const next = cur?.[seg as any];
    if (typeof seg === 'number' && parent === 'agents' && typeof next?.id === 'string') out += `.${next.id}`;
    else if (typeof seg === 'number') out += `[${seg}]`;
    else out += `.${String(seg)}`;
    parent = seg;
    cur = next;
  }
  return out;
}

export function parseConfig(raw: RawConfig): ParseResult {
  const errors: string[] = [];
  const sys = systemSchema.safeParse(raw?.system);
  if (!sys.success) {
    for (const i of sys.error.issues) errors.push(`${formatPath('system', raw?.system, i.path)}: ${i.message}`);
  }
  const workspaces: Partial<Record<WorkspaceId, WorkspaceConfig>> = {};
  (Array.isArray(raw?.workspaces) ? raw.workspaces : []).forEach((w, n) => {
    const label = typeof (w as any)?.id === 'string' ? (w as any).id : `[${n}]`;
    const r = workspaceSchema.safeParse(w);
    if (!r.success) {
      for (const i of r.error.issues) errors.push(`${formatPath(`workspaces.${label}`, w, i.path)}: ${i.message}`);
    } else if (workspaces[r.data.id]) {
      errors.push(`workspaces.${label}: duplicate workspace`);
    } else {
      workspaces[r.data.id] = r.data;
    }
  });
  for (const id of workspaceIds) {
    if (!workspaces[id] && !errors.some((e) => e.startsWith(`workspaces.${id}`))) errors.push(`workspaces.${id}: missing`);
  }
  if (errors.length || !sys.success) return { ok: false, error: errors.slice(0, 3).join('; ') };
  return { ok: true, config: { system: sys.data, workspaces: workspaces as Record<WorkspaceId, WorkspaceConfig> } };
}

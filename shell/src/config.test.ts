import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { configDir, readLocal, watchLocal } from './config';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'wos-config-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('configDir', () => {
  it('uses WOS_CONFIG_DIR when set, else ~/.config/workspace-os', () => {
    const saved = process.env.WOS_CONFIG_DIR;
    process.env.WOS_CONFIG_DIR = '/tmp/x';
    expect(configDir()).toBe('/tmp/x');
    delete process.env.WOS_CONFIG_DIR;
    expect(configDir()).toMatch(/\.config[\\/]workspace-os$/);
    if (saved !== undefined) process.env.WOS_CONFIG_DIR = saved;
  });
});

describe('readLocal', () => {
  it('gives null local and null error for a missing file', () => {
    expect(readLocal(dir)).toEqual({ local: null, error: null });
  });

  it('returns parsed JSON', () => {
    writeFileSync(join(dir, 'local.json'), '{"system":{"demo":false}}');
    expect(readLocal(dir)).toEqual({ local: { system: { demo: false } }, error: null });
  });

  it('reports invalid JSON with the file name', () => {
    writeFileSync(join(dir, 'local.json'), '{"system":');
    const r = readLocal(dir);
    expect(r.local).toBeNull();
    expect(r.error).toMatch(/local.json/);
  });
});

describe('watchLocal', () => {
  it('fires once for two writes within 100 ms', async () => {
    let calls = 0;
    const stop = watchLocal(dir, () => calls++);
    writeFileSync(join(dir, 'local.json'), '{"a":1}');
    await new Promise((r) => setTimeout(r, 50));
    writeFileSync(join(dir, 'local.json'), '{"a":2}');
    await new Promise((r) => setTimeout(r, 400));
    stop();
    expect(calls).toBe(1);
  });
});

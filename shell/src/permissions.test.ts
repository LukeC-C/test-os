import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PermissionStore, isCapturing, setCapturing } from './permissions';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'wos-perm-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('PermissionStore', () => {
  it('asks about anything it has no answer for', () => {
    expect(new PermissionStore(join(dir, 'permissions.json')).decide('school', 'https://a.test', 'media')).toBe('ask');
  });

  it('forgets an answer, so the site is asked again, across restarts', () => {
    const file = join(dir, 'permissions.json');
    const a = new PermissionStore(file);
    a.remember('school', 'https://a.test', 'media', false);
    a.remember('school', 'https://a.test', 'notifications', false);
    a.forget('school', 'https://a.test', 'media');
    expect(a.decide('school', 'https://a.test', 'media')).toBe('ask');
    const b = new PermissionStore(file);
    expect(b.decide('school', 'https://a.test', 'media')).toBe('ask');
    expect(b.decide('school', 'https://a.test', 'notifications')).toBe('deny');
  });

  it('remembers an answer per site per Workspace, across restarts', () => {
    const file = join(dir, 'permissions.json');
    const a = new PermissionStore(file);
    a.remember('school', 'https://a.test', 'media', true);
    a.remember('school', 'https://a.test', 'notifications', false);
    expect(a.decide('school', 'https://a.test', 'media')).toBe('allow');
    const b = new PermissionStore(file);
    expect(b.decide('school', 'https://a.test', 'media')).toBe('allow');
    expect(b.decide('school', 'https://a.test', 'notifications')).toBe('deny');
    expect(b.decide('work', 'https://a.test', 'media')).toBe('ask');
    expect(b.decide('school', 'https://b.test', 'media')).toBe('ask');
  });

  it('starts empty when the file is unreadable', () => {
    const file = join(dir, 'permissions.json');
    writeFileSync(file, '{not json');
    expect(new PermissionStore(file).decide('school', 'https://a.test', 'media')).toBe('ask');
  });
});

describe('isCapturing', () => {
  it('is true only while a view holds camera, mic or screen', () => {
    expect(isCapturing('school:browser:t1')).toBe(false);
    setCapturing('school:browser:t1', true);
    expect(isCapturing('school:browser:t1')).toBe(true);
    setCapturing('school:browser:t1', false);
    expect(isCapturing('school:browser:t1')).toBe(false);
  });
});

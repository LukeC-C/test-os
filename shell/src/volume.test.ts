import { parseVolume, startVolume } from './volume';

it('reads wpctl get-volume output as a percentage', () => {
  expect(parseVolume('Volume: 0.45\n')).toBe(45);
  expect(parseVolume('Volume: 0.45 [MUTED]\n')).toBe(45);
  expect(parseVolume('Volume: 1.00')).toBe(100);
  expect(parseVolume('nonsense')).toBeNull();
});

it('sets the default sink through wpctl, and the poll reports only changes made elsewhere', async () => {
  const calls: string[][] = [];
  let level = '0.50';
  const run = async (args: string[]): Promise<string> => {
    calls.push(args);
    if (args[0] === 'set-volume') level = args[2];
    return `Volume: ${level}\n`;
  };
  const seen: number[] = [];
  let poll: () => Promise<void> = async () => {};
  const vol = startVolume((v: number) => seen.push(v), { run, every: (fn: () => Promise<void>) => void (poll = fn) });
  await poll();
  await poll(); // unchanged: no second report
  expect(vol.current()).toBe(50);
  await vol.set(55);
  await poll(); // our own change isn't echoed back
  level = '0.70'; // another app changed it
  await poll();
  expect(seen).toEqual([50, 70]);
  expect(calls).toContainEqual(['set-volume', '@DEFAULT_AUDIO_SINK@', '0.55']);
  vol.stop();
});

import { parseEvents } from './evdev';

/** One x86-64 input_event: 16 bytes of timeval, then type, code (u16) and value (s32), little-endian. */
function record(type: number, code: number, value: number): Buffer {
  const b = Buffer.alloc(24);
  b.writeBigInt64LE(1n, 0);
  b.writeBigInt64LE(2n, 8);
  b.writeUInt16LE(type, 16);
  b.writeUInt16LE(code, 18);
  b.writeInt32LE(value, 20);
  return b;
}

it('parses whole records', () => {
  expect(parseEvents(Buffer.concat([record(1, 125, 1), record(2, 8, -1)]), { rest: Buffer.alloc(0) })).toEqual([
    { type: 1, code: 125, value: 1 },
    { type: 2, code: 8, value: -1 },
  ]);
});

it('keeps a trailing partial record for the next read', () => {
  const carry = { rest: Buffer.alloc(0) };
  const two = Buffer.concat([record(1, 31, 1), record(1, 31, 0)]);
  expect(parseEvents(two.subarray(0, 30), carry)).toEqual([{ type: 1, code: 31, value: 1 }]);
  expect(carry.rest.length).toBe(6);
  expect(parseEvents(two.subarray(30), carry)).toEqual([{ type: 1, code: 31, value: 0 }]);
  expect(carry.rest.length).toBe(0);
});

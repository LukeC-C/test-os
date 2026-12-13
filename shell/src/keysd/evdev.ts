// Linux input events as the kernel writes them to /dev/input/event*: on x86-64 each is a 24-byte
// struct input_event (16 bytes of timeval, then u16 type, u16 code, s32 value), little-endian.
export const EVENT_SIZE = 24;

export interface InputEvent { type: number; code: number; value: number }

/**
 * The whole events in `buf`, after whatever `carry.rest` held from the last read. A trailing partial
 * record goes back into `carry.rest` (one carry per device).
 */
export function parseEvents(buf: Buffer, carry: { rest: Buffer }): InputEvent[] {
  const data = carry.rest.length ? Buffer.concat([carry.rest, buf]) : buf;
  const out: InputEvent[] = [];
  let at = 0;
  for (; at + EVENT_SIZE <= data.length; at += EVENT_SIZE) {
    out.push({ type: data.readUInt16LE(at + 16), code: data.readUInt16LE(at + 18), value: data.readInt32LE(at + 20) });
  }
  carry.rest = Buffer.from(data.subarray(at));
  return out;
}

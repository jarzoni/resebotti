import assert from 'node:assert/strict';
import test from 'node:test';
import { RespektiService } from '../src/respekti-service.js';

class MemoryStore {
  constructor() {
    this.data = { version: 1, guilds: {} };
  }

  async update(callback) {
    return callback(this.data);
  }

  async read(callback) {
    return callback(this.data);
  }
}

test('a user can give three respektiä per Helsinki day', async () => {
  const service = new RespektiService(new MemoryStore(), {
    clock: () => new Date('2026-08-07T12:00:00.000Z'),
  });

  for (let expected of [2, 1, 0]) {
    const result = await service.give({ guildId: 'guild', senderId: 'sender', recipientId: `recipient-${expected}` });
    assert.deepEqual(result, { ok: true, remaining: expected });
  }
  assert.deepEqual(
    await service.give({ guildId: 'guild', senderId: 'sender', recipientId: 'fourth' }),
    { ok: false, reason: 'quota', remaining: 0 },
  );
});

test('the quota resets after Helsinki midnight and totals continue accumulating', async () => {
  let now = new Date('2026-08-07T20:59:00.000Z'); // 23:59 in Helsinki (UTC+3)
  const service = new RespektiService(new MemoryStore(), { clock: () => now });
  await service.give({ guildId: 'guild', senderId: 'sender', recipientId: 'recipient' });
  now = new Date('2026-08-07T21:01:00.000Z'); // 00:01 the following day in Helsinki

  const result = await service.give({ guildId: 'guild', senderId: 'sender', recipientId: 'recipient' });
  assert.deepEqual(result, { ok: true, remaining: 2 });
  assert.deepEqual(await service.summary({ guildId: 'guild', userId: 'sender' }), {
    sent: 2,
    received: 0,
    remainingToday: 2,
  });
});

test('a user cannot give respektiä to themselves', async () => {
  const service = new RespektiService(new MemoryStore());
  assert.deepEqual(
    await service.give({ guildId: 'guild', senderId: 'same', recipientId: 'same' }),
    { ok: false, reason: 'self' },
  );
});

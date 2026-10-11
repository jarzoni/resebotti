const DEFAULT_USER = () => ({
  sent: 0,
  received: 0,
  daily: { date: null, used: 0 },
});

export function dateInTimeZone(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

export class RespektiService {
  constructor(store, { timeZone = 'Europe/Helsinki', clock = () => new Date() } = {}) {
    this.store = store;
    this.timeZone = timeZone;
    this.clock = clock;
  }

  async give({ guildId, senderId, recipientId }) {
    if (senderId === recipientId) {
      return { ok: false, reason: 'self' };
    }

    const today = dateInTimeZone(this.clock(), this.timeZone);
    return this.store.update((data) => {
      const guild = (data.guilds[guildId] ??= { users: {} });
      const sender = (guild.users[senderId] ??= DEFAULT_USER());
      const recipient = (guild.users[recipientId] ??= DEFAULT_USER());

      if (sender.daily.date !== today) {
        sender.daily = { date: today, used: 0 };
      }

      if (sender.daily.used >= 3) {
        return { ok: false, reason: 'quota', remaining: 0 };
      }

      sender.daily.used += 1;
      sender.sent += 1;
      recipient.received += 1;
      return { ok: true, remaining: 3 - sender.daily.used };
    });
  }

  async summary({ guildId, userId }) {
    const today = dateInTimeZone(this.clock(), this.timeZone);
    return this.store.read((data) => {
      const user = data.guilds[guildId]?.users[userId] ?? DEFAULT_USER();
      const usedToday = user.daily.date === today ? user.daily.used : 0;
      return {
        sent: user.sent,
        received: user.received,
        remainingToday: 3 - usedToday,
      };
    });
  }
}

/** Stable, locally generated identifiers — no network or crypto dependency. */

let counter = 0;

export function createId(prefix = 'id'): string {
  counter = (counter + 1) % 100000;
  const time = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 10);
  const seq = counter.toString(36).padStart(3, '0');
  return `${prefix}_${time}${seq}${random}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}

// Compile-time tests for matframe.d.ts: `npm run test:types`. Lines marked @ts-expect-error must fail.
import type { MatFrameElement, MatFrameChild } from '../../matframe';

interface ChildAPI {
  getInfo(id: string): Promise<{ users: number }>;
  ping(n: number): string;
}
interface ParentAPI {
  save(data: { name: string }): void;
}

declare const frame: MatFrameElement<ChildAPI, ParentAPI>;
declare const child: MatFrameChild<ParentAPI, ChildAPI>;
declare const untyped: MatFrameElement;

async function typed() {
  const info = await frame.call('getInfo', 'x');
  const users: number = info.users;
  const pong: string = await frame.call('ping', 1);
  await frame.request('getInfo', ['x'], { timeout: 1000 });

  // @ts-expect-error unknown method
  await frame.call('nope');
  // @ts-expect-error wrong argument type
  await frame.call('getInfo', 42);
  // @ts-expect-error wrong result type
  const bad: string = (await frame.call('getInfo', 'x')).users;

  frame.expose({ save(data) { const n: string = data.name; void n; void this.signal; } });
  // @ts-expect-error handler not in ParentAPI
  frame.expose({ other() {} });

  child.expose({ getInfo: async (id) => ({ users: id.length }), ping: (n) => String(n) });
  await child.call('save', { name: 'Dima' });
  // @ts-expect-error missing field
  await child.call('save', {});
  child.init({ parentOrigins: ['https://a.com'], deferReady: true }).ready();

  return [users, pong, bad];
}

async function legacy() {
  // Untyped usage keeps working exactly as before.
  const r = await untyped.call<{ users: number }>('anything', 1, 2, 3);
  const n: number = r.users;
  untyped.expose({ whatever: () => 1 });
  const el = document.querySelector('mat-frame');
  if (el) await el.call('x');
  return n;
}

export { typed, legacy };

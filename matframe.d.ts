// Type definitions for MatFrame 0.1.7
export type MatFrameState = 'idle' | 'loading' | 'ready' | 'error';
export type MatFrameErrorReason = 'timeout' | 'no-handshake' | 'protocol';

/** Errors from the other side keep their name, message, code and data. */
export interface MatFrameRemoteError extends Error {
  code?: string | number;
  data?: unknown;
  remote: true;
}

/** With the debug attribute: one protocol message (see matframe/devtools). */
export interface MatFrameTrace {
  dir: 'in' | 'out' | 'queue' | 'drop';
  type: string;
  message: unknown;
  origin: string | null;
  reason: string | null;
  time: number;
}

export interface RequestOptions {
  /** Abort the call: the promise rejects with an AbortError and the other side's handler sees this.signal abort. */
  signal?: AbortSignal;
  /** Milliseconds before rejecting. 0 = no timeout. */
  timeout?: number;
}

export interface ExposeOptions {
  /** Only these caller origins may call the exposed functions. */
  origins?: string[] | string;
}

/** `this` inside an exposed handler. */
export interface HandlerContext {
  signal: AbortSignal;
  origin: string;
  /** Parent side only: the <mat-frame> element. */
  frame?: MatFrameElement;
}

export type Handler = (this: HandlerContext, ...args: any[]) => unknown;

/* ---------- Typed RPC (types only, zero runtime cost) ----------
 * Describe each side's API once and share it:
 *   interface ChildAPI  { getInfo(id: string): Promise<{ users: number }> }
 *   interface ParentAPI { save(data: Form): void }
 *   const frame = document.querySelector('mat-frame') as MatFrameElement<ChildAPI, ParentAPI>;
 *   const child = MatFrame.child as MatFrameChild<ParentAPI, ChildAPI>;
 * Without type arguments everything stays untyped, as before.
 */
type Fn = (...args: any[]) => any;
type Methods<R> = { [K in keyof R]: R[K] extends Fn ? K : never }[keyof R] & string;
type ArgsOf<R, K extends keyof R> = R[K] extends Fn ? Parameters<R[K]> : never;
type ResultOf<R, K extends keyof R> = R[K] extends Fn ? Awaited<ReturnType<R[K]>> : never;
type IsUntyped<R> = [R] extends [undefined] ? true : false;

export type CallFn<R> = IsUntyped<R> extends true
  ? <T = unknown>(method: string, ...args: unknown[]) => Promise<T>
  : <K extends Methods<R>>(method: K, ...args: ArgsOf<R, K>) => Promise<ResultOf<R, K>>;

export type RequestFn<R> = IsUntyped<R> extends true
  ? <T = unknown>(method: string, args?: unknown[], opts?: RequestOptions) => Promise<T>
  : <K extends Methods<R>>(method: K, args: ArgsOf<R, K>, opts?: RequestOptions) => Promise<ResultOf<R, K>>;

export type HandlersFor<L> = IsUntyped<L> extends true
  ? Record<string, Handler>
  : { [K in Methods<L>]?: (this: HandlerContext, ...args: ArgsOf<L, K>) => ResultOf<L, K> | Promise<ResultOf<L, K>> };

/**
 * <mat-frame>. Remote = the child's API (what you call), Local = the parent's API (what you expose).
 */
export interface MatFrameElement<Remote = undefined, Local = undefined> extends HTMLElement {
  readonly state: MatFrameState;
  /** Connected and ready (after MatFrame.child.ready() if the child deferred). */
  readonly ready: boolean;
  /** The child said hello: calls work, even if it is still preparing. */
  readonly connected: boolean;
  readonly errorReason: MatFrameErrorReason | null;
  readonly contentWindow: Window | null;
  call: CallFn<Remote>;
  request: RequestFn<Remote>;
  expose(handlers: HandlersFor<Local>, opts?: ExposeOptions): this;
  emit(name: string, data?: unknown): void;
  reload(): void;
}

export interface ChildInitOptions {
  /** Origins allowed to embed this page. Empty = any. */
  parentOrigins?: string[] | string;
  parentOrigin?: string;
  /** Say hello now but stay on the skeleton until MatFrame.child.ready(). */
  deferReady?: boolean;
}

/** MatFrame.child. Remote = the parent's API (what you call), Local = the child's API (what you expose). */
export interface MatFrameChild<Remote = undefined, Local = undefined> {
  init(opts?: ChildInitOptions): this;
  /** With init({ deferReady: true }): the page is ready to be shown. */
  ready(): this;
  expose(handlers: HandlersFor<Local>, opts?: ExposeOptions): this;
  call: CallFn<Remote>;
  request: RequestFn<Remote>;
  emit(name: string, data?: unknown): void;
  on(name: string, fn: (data: unknown) => void): this;
  onTheme(fn: (theme: string | null) => void): this;
}

export interface MatFrameGlobal {
  version: string;
  protocol: number;
  /** Shadow root markup, used for server rendering. */
  shadowHTML(): string;
  Element: { new (): MatFrameElement };
  child: MatFrameChild;
  sandbox: Record<'strict' | 'standard' | 'trusted', string>;
  strings: Record<string, string>;
}

declare global {
  interface Window { MatFrame: MatFrameGlobal; }
  const MatFrame: MatFrameGlobal;
  interface HTMLElementTagNameMap { 'mat-frame': MatFrameElement; }
  interface HTMLElementEventMap {
    'mf-state': CustomEvent<{ state: MatFrameState }>;
    'mf-load': CustomEvent<{}>;
    'mf-ready': CustomEvent<{}>;
    'mf-resize': CustomEvent<{ height: number }>;
    'mf-message': CustomEvent<{ name: string; data: unknown }>;
    'mf-error': CustomEvent<{ message: string; reason: MatFrameErrorReason }>;
    'mf-resize-loop': CustomEvent<{ height: number }>;
    'mf-connect': CustomEvent<{}>;
    'mf-trace': CustomEvent<MatFrameTrace>;
  }
}

declare const _default: MatFrameGlobal;
export default _default;

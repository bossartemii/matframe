// Type definitions for MatFrame 0.1.4
export type MatFrameState = 'idle' | 'loading' | 'ready' | 'error';
export type MatFrameErrorReason = 'timeout' | 'no-handshake' | 'protocol';

/** Errors from the other side keep their name, message, code and data. */
export interface MatFrameRemoteError extends Error {
  code?: string | number;
  data?: unknown;
  remote: true;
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

export interface MatFrameElement extends HTMLElement {
  readonly state: MatFrameState;
  readonly ready: boolean;
  readonly errorReason: MatFrameErrorReason | null;
  readonly contentWindow: Window | null;
  call<T = unknown>(method: string, ...args: unknown[]): Promise<T>;
  request<T = unknown>(method: string, args?: unknown[], opts?: RequestOptions): Promise<T>;
  expose(handlers: Record<string, Handler>, opts?: ExposeOptions): this;
  emit(name: string, data?: unknown): void;
  reload(): void;
}

export interface MatFrameChild {
  init(opts?: { parentOrigins?: string[] | string; parentOrigin?: string }): MatFrameChild;
  expose(handlers: Record<string, Handler>, opts?: ExposeOptions): MatFrameChild;
  call<T = unknown>(method: string, ...args: unknown[]): Promise<T>;
  request<T = unknown>(method: string, args?: unknown[], opts?: RequestOptions): Promise<T>;
  emit(name: string, data?: unknown): void;
  on(name: string, fn: (data: unknown) => void): MatFrameChild;
  onTheme(fn: (theme: string | null) => void): MatFrameChild;
}

export interface MatFrameGlobal {
  version: string;
  protocol: number;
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
  }
}

declare const _default: MatFrameGlobal;
export default _default;

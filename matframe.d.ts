// Type definitions for MatFrame 0.1
export type MatFrameState = 'idle' | 'loading' | 'ready' | 'error';

export interface MatFrameElement extends HTMLElement {
  readonly state: MatFrameState;
  readonly ready: boolean;
  readonly contentWindow: Window | null;
  call<T = unknown>(method: string, ...args: unknown[]): Promise<T>;
  expose(handlers: Record<string, (...args: any[]) => unknown>): this;
  emit(name: string, data?: unknown): void;
  reload(): void;
}

export interface MatFrameChild {
  init(opts?: { parentOrigin?: string }): MatFrameChild;
  expose(handlers: Record<string, (...args: any[]) => unknown>): MatFrameChild;
  call<T = unknown>(method: string, ...args: unknown[]): Promise<T>;
  emit(name: string, data?: unknown): void;
  on(name: string, fn: (data: unknown) => void): MatFrameChild;
  onTheme(fn: (theme: string | null) => void): MatFrameChild;
}

export interface MatFrameGlobal {
  version: string;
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
    'mf-error': CustomEvent<{ message: string }>;
  }
}

declare const _default: MatFrameGlobal;
export default _default;

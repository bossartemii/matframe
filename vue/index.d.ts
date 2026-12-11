import type { DefineComponent, Plugin } from 'vue';
import type { MatFrameElement, Handler, RequestOptions } from '../matframe';

export interface MatFrameVueProps {
  src?: string; srcdoc?: string;
  autoHeight?: boolean; lazy?: boolean; handshake?: boolean;
  minHeight?: number | string; maxHeight?: number | string; lazyMargin?: string;
  timeout?: number; handshakeGrace?: number; readyTimeout?: number; debug?: boolean;
  sandbox?: 'strict' | 'standard' | 'trusted' | 'none' | (string & {});
  origin?: string; theme?: string; callTimeout?: number;
  title?: string; allow?: string; referrerpolicy?: string;
  handlers?: Record<string, Handler>;
  handlerOrigins?: string[];
}

export interface MatFrameVueExposed {
  call<T = unknown>(method: string, ...args: unknown[]): Promise<T>;
  request<T = unknown>(method: string, args?: unknown[], opts?: RequestOptions): Promise<T>;
  emit(name: string, data?: unknown): void;
  reload(): void;
  readonly element: MatFrameElement | null;
}

export declare const MatFrame: DefineComponent<MatFrameVueProps>;
export declare const MatFramePlugin: Plugin;
export default MatFrame;

import type * as React from 'react';
import type { MatFrameElement, MatFrameState, MatFrameErrorReason, Handler } from '../matframe';

export interface MatFrameProps {
  src?: string;
  srcDoc?: string;
  autoHeight?: boolean;
  lazy?: boolean;
  handshake?: boolean;
  minHeight?: number | string;
  maxHeight?: number | string;
  lazyMargin?: string;
  timeout?: number;
  handshakeGrace?: number;
  readyTimeout?: number;
  /** Report every protocol message as mf-trace (see matframe/devtools). */
  debug?: boolean;
  sandbox?: 'strict' | 'standard' | 'trusted' | 'none' | (string & {});
  origin?: string;
  theme?: string;
  callTimeout?: number;
  title?: string;
  allow?: string;
  referrerPolicy?: string;
  id?: string;
  className?: string;
  style?: React.CSSProperties;
  /** Functions the child can call with MatFrame.child.call(). Memoize them (useMemo) to avoid re-registering. */
  handlers?: Record<string, Handler>;
  /** Only these child origins may call `handlers`. */
  handlerOrigins?: string[];
  onStateChange?: (detail: { state: MatFrameState }, event: CustomEvent) => void;
  onLoad?: (detail: {}, event: CustomEvent) => void;
  onReady?: (detail: {}, event: CustomEvent) => void;
  onResize?: (detail: { height: number }, event: CustomEvent) => void;
  onMessage?: (detail: { name: string; data: unknown }, event: CustomEvent) => void;
  onError?: (detail: { message: string; reason: MatFrameErrorReason }, event: CustomEvent) => void;
  onConnect?: (detail: {}, event: CustomEvent) => void;
  onResizeLoop?: (detail: { height: number }, event: CustomEvent) => void;
  onTrace?: (detail: { dir: 'in' | 'out' | 'queue' | 'drop'; type: string; message: unknown; origin: string | null; reason: string | null; time: number }, event: CustomEvent) => void;
}

export declare const MatFrame: React.ForwardRefExoticComponent<MatFrameProps & React.RefAttributes<MatFrameElement>>;
export declare function useMatFrame(): React.MutableRefObject<MatFrameElement | null>;
export default MatFrame;

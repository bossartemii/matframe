export type MatFrameServerAttrs = Record<string, string | number | boolean | string[] | null | undefined> & {
  /** Initial height in px, reserved before JavaScript runs. */
  height?: number;
};
/** Static <mat-frame> HTML with a declarative shadow root (skeleton visible before JS). */
export declare function renderMatFrame(attrs?: MatFrameServerAttrs): string;
/** The shadow root markup (styles, skeleton, fallback). */
export declare function shadowHTML(): string;
export default renderMatFrame;

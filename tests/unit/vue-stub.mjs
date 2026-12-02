// Minimal stand-in for the parts of Vue the wrapper uses, so its logic runs under node:test.
export const hooks = { mounted: [], unmount: [], watch: [] };
export const defineComponent = (o) => o;
export const h = (tag, attrs) => ({ tag, attrs });
export const ref = (v) => ({ value: v });
export const watch = (src, fn) => hooks.watch.push([src, fn]);
export const onMounted = (f) => hooks.mounted.push(f);
export const onBeforeUnmount = (f) => hooks.unmount.push(f);

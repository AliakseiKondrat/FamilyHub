// Node's own (empty) localStorage hides the one jsdom provides.
const dom = (globalThis as unknown as { jsdom: { window: Window } }).jsdom
Object.defineProperty(globalThis, 'localStorage', { value: dom.window.localStorage, configurable: true })

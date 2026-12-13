// a pretend browser page for node, loaded before each demo with: node --import ./dom.mjs out/demo.js
import { JSDOM } from "jsdom";

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: "http://localhost:5173/" });
for (const key of ["window", "document", "history", "location", "HTMLElement", "Node", "Event", "MouseEvent", "localStorage"]) {
  Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true, writable: true });
}
// tells react that act() is being used, so updates finish before act() returns
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

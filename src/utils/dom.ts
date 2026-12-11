// Pure DOM utilities (no app state, no business logic).

/** Get an element by id, or null. */
export function byId<T extends HTMLElement = HTMLElement>(
  id: string,
): T | null {
  return document.getElementById(id) as T | null;
}

/** Get an <input> element by id, or null. */
export function inputById(id: string): HTMLInputElement | null {
  return document.getElementById(id) as HTMLInputElement | null;
}

/** Get a <button> element by id, or null. */
export function buttonById(id: string): HTMLButtonElement | null {
  return document.getElementById(id) as HTMLButtonElement | null;
}

/** Toggle a CSS class on an element if it exists. */
export function toggleClass(
  el: Element | null,
  cls: string,
  on: boolean,
): void {
  el?.classList.toggle(cls, on);
}

/** Create a plain HTML button with type, class, text and click handler. */
export function makeButton(
  cls: string,
  text: string,
  onclick?: () => void,
): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = text;
  if (onclick) b.onclick = onclick;
  return b;
}

/** Create an SVG element with attributes and optional text content. */
export function svgEl(
  tag: string,
  attrs?: Record<string, string | number>,
  text?: string,
): SVGElement {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs || {}))
    el.setAttribute(k, String(v));
  if (text !== undefined) el.textContent = text;
  return el;
}

/** Clamp a number between min and max. */
export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

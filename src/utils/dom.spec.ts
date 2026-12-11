import { describe, it, expect, beforeEach } from "vitest";
import {
  byId,
  inputById,
  buttonById,
  toggleClass,
  makeButton,
  svgEl,
  clamp,
} from "./dom.js";

describe("byId", () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="box">hello</div>`;
  });

  it("returns the element with the given id", () => {
    const el = byId("box");
    expect(el).not.toBeNull();
    expect(el!.textContent).toBe("hello");
  });

  it("returns null for a missing id", () => {
    expect(byId("missing")).toBeNull();
  });

  it("returns the correctly typed element when a type parameter is given", () => {
    document.body.innerHTML = `<input id="field" type="text" />`;
    const el = byId<HTMLInputElement>("field");
    expect(el).toBeInstanceOf(HTMLInputElement);
  });
});

describe("inputById", () => {
  beforeEach(() => {
    document.body.innerHTML = `<input id="name" type="text" />`;
  });

  it("returns the input element", () => {
    const el = inputById("name");
    expect(el).toBeInstanceOf(HTMLInputElement);
  });

  it("returns null for a missing id", () => {
    expect(inputById("missing")).toBeNull();
  });

  it("returns the element even when the id belongs to a non-input element", () => {
    document.body.innerHTML = `<div id="name">not an input</div>`;
    // Documents the current (untyped) behavior: the cast is unchecked,
    // so callers must be careful with ids that may point to other elements.
    expect(inputById("name")).not.toBeNull();
  });
});

describe("buttonById", () => {
  beforeEach(() => {
    document.body.innerHTML = `<button id="btn">Go</button>`;
  });

  it("returns the button element", () => {
    const el = buttonById("btn");
    expect(el).toBeInstanceOf(HTMLButtonElement);
    expect(el!.textContent).toBe("Go");
  });

  it("returns null for a missing id", () => {
    expect(buttonById("missing")).toBeNull();
  });
});

describe("toggleClass", () => {
  it("adds and removes a class", () => {
    const el = document.createElement("div");
    toggleClass(el, "active", true);
    expect(el.classList.contains("active")).toBe(true);
    toggleClass(el, "active", false);
    expect(el.classList.contains("active")).toBe(false);
  });

  it("does nothing when the element is null", () => {
    expect(() => toggleClass(null, "active", true)).not.toThrow();
  });

  it("is idempotent when adding an already-present class", () => {
    const el = document.createElement("div");
    el.classList.add("active");
    toggleClass(el, "active", true);
    expect(el.classList.contains("active")).toBe(true);
  });

  it("is idempotent when removing an absent class", () => {
    const el = document.createElement("div");
    toggleClass(el, "active", false);
    expect(el.classList.contains("active")).toBe(false);
  });

  it("supports multiple classes on the same element", () => {
    const el = document.createElement("div");
    toggleClass(el, "a", true);
    toggleClass(el, "b", true);
    expect(el.classList.contains("a")).toBe(true);
    expect(el.classList.contains("b")).toBe(true);
    toggleClass(el, "a", false);
    expect(el.classList.contains("a")).toBe(false);
    expect(el.classList.contains("b")).toBe(true);
  });
});

describe("makeButton", () => {
  it("creates a button with type, class, text and handler", () => {
    let clicked = false;
    const btn = makeButton("btn-primary", "Click me", () => {
      clicked = true;
    });

    expect(btn).toBeInstanceOf(HTMLButtonElement);
    expect(btn.type).toBe("button");
    expect(btn.className).toBe("btn-primary");
    expect(btn.textContent).toBe("Click me");

    btn.click();
    expect(clicked).toBe(true);
  });

  it("creates a button without a handler", () => {
    const btn = makeButton("btn", "No handler");
    expect(btn.onclick).toBeNull();
    expect(() => btn.click()).not.toThrow();
  });

  it("invokes the handler on every click", () => {
    let count = 0;
    const btn = makeButton("btn", "Count", () => {
      count++;
    });
    btn.click();
    btn.click();
    expect(count).toBe(2);
  });

  it("renders text safely as text content, not HTML", () => {
    const btn = makeButton("btn", "<b>bold</b>");
    expect(btn.textContent).toBe("<b>bold</b>");
    expect(btn.querySelector("b")).toBeNull();
  });
});

describe("svgEl", () => {
  it("creates an SVG element with attributes and text", () => {
    const el = svgEl("circle", { cx: 50, cy: 50, r: 10 });
    expect(el.tagName).toBe("circle");
    expect(el.getAttribute("cx")).toBe("50");
    expect(el.getAttribute("r")).toBe("10");
  });

  it("sets text content when provided", () => {
    const el = svgEl("text", { x: 10, y: 20 }, "Hello");
    expect(el.textContent).toBe("Hello");
  });

  it("works without attributes or text", () => {
    const el = svgEl("rect");
    expect(el.tagName).toBe("rect");
    expect(el.textContent).toBe("");
  });

  it("creates an element in the SVG namespace", () => {
    const el = svgEl("circle");
    expect(el.namespaceURI).toBe("http://www.w3.org/2000/svg");
  });

  it("stringifies numeric attribute values", () => {
    const el = svgEl("line", { x1: 1, x2: 2.5 });
    expect(el.getAttribute("x1")).toBe("1");
    expect(el.getAttribute("x2")).toBe("2.5");
  });

  it("does not set text content when text is an empty string", () => {
    const el = svgEl("text", { x: 0, y: 0 }, "");
    expect(el.textContent).toBe("");
  });
});

describe("clamp", () => {
  it("returns the value when within range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it("clamps to the minimum", () => {
    expect(clamp(-5, 0, 10)).toBe(0);
  });

  it("clamps to the maximum", () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it("handles equal min and max", () => {
    expect(clamp(5, 3, 3)).toBe(3);
  });

  it("returns the boundary values themselves", () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });

  it("handles negative ranges", () => {
    expect(clamp(-15, -10, -5)).toBe(-10);
    expect(clamp(0, -10, -5)).toBe(-5);
  });

  it("handles floating point values", () => {
    expect(clamp(3.7, 0, 10)).toBe(3.7);
    expect(clamp(10.1, 0, 10)).toBe(10);
  });

  it("returns NaN when the value is NaN", () => {
    expect(clamp(NaN, 0, 10)).toBeNaN();
  });
});

// small helpers so demos can act like a person in the pretend page
import { act } from "react";

export const $ = (selector: string) => document.querySelector(selector) as HTMLElement;
export const html = () => document.getElementById("root")!.innerHTML;

// a click, the way a mouse makes one
export async function click(selector: string) {
  await act(async () => {
    $(selector).dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

// typing: set the box's value the way the browser does, then fire the input event react listens to
export async function type(selector: string, text: string) {
  const input = $(selector) as HTMLInputElement;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setter.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

// pressing enter / a submit button: fires the form's submit event
export async function submit(selector: string) {
  await act(async () => {
    $(selector).dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

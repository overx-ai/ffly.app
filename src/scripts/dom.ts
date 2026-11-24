export const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const part = <T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string) => root.querySelector(selector) as T;
export const clone = (id: string) => byId<HTMLTemplateElement>(id).content.firstElementChild!.cloneNode(true) as HTMLElement;

export function showText(node: HTMLElement, text: string) {
  node.textContent = text;
  node.hidden = !text;
}

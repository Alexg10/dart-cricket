let el: HTMLElement;
let timer: number | undefined;

export const initToast = (node: HTMLElement) => {
  el = node;
};

export function toast(msg: string, ok = false) {
  el.textContent = msg;
  el.classList.toggle('ok', ok);
  el.classList.add('show');
  clearTimeout(timer);
  timer = window.setTimeout(() => el.classList.remove('show'), 1600);
}

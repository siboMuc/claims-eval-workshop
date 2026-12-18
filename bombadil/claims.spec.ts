import { always, extract } from "@antithesishq/bombadil";
export { clicks, reload } from "@antithesishq/bombadil/browser/defaults/actions";

const detail = extract(({ document }) => {
  const text = document.querySelector("main")?.innerText ?? "";
  return {
    received: text.includes("Receipt received"),
    request: Array.from(document.querySelectorAll("main button")).some(button =>
      button.textContent?.trim() === "Request receipt" && button.getClientRects().length > 0)
  };
});

export const neverAskTwice = always(() => !detail.current.received || !detail.current.request);

export function printSlip(id: "bill-print-slip" | "kot-print-slip") {
  const slip = document.getElementById(id);
  if (!slip) return;

  document.getElementById("receipt-print-frame")?.remove();
  const frame = document.createElement("iframe");
  frame.id = "receipt-print-frame";
  frame.title = "Receipt print preview";
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;bottom:0;left:0";

  const printDocument = document.implementation.createHTMLDocument(document.title);
  printDocument.documentElement.className = document.documentElement.className;
  printDocument.documentElement.lang = document.documentElement.lang;
  const base = printDocument.createElement("base");
  base.href = document.baseURI;
  printDocument.head.append(base);
  for (const style of document.querySelectorAll('style, link[rel="stylesheet"]')) {
    printDocument.head.append(style.cloneNode(true));
  }
  printDocument.body.append(slip.cloneNode(true));

  frame.onload = async () => {
    const printWindow = frame.contentWindow;
    if (!printWindow) return;
    await printWindow.document.fonts.ready;
    printWindow.addEventListener("afterprint", () => frame.remove(), { once: true });
    printWindow.focus();
    printWindow.print();
  };
  frame.srcdoc = `<!doctype html>${printDocument.documentElement.outerHTML}`;
  document.body.append(frame);
}

export function printSlip(id: "bill-print-slip" | "kot-print-slip") {
  const slip = document.getElementById(id);
  if (!slip) return;

  document.getElementById("receipt-print-frame")?.remove();
  const frame = document.createElement("iframe");
  frame.id = "receipt-print-frame";
  frame.title = "Receipt print preview";
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;width:58mm;height:210mm;border:0;top:0;left:-10000px";

  const printDocument = document.implementation.createHTMLDocument(document.title);
  printDocument.documentElement.className = document.documentElement.className;
  printDocument.documentElement.lang = document.documentElement.lang;
  const base = printDocument.createElement("base");
  base.href = document.baseURI;
  printDocument.head.append(base);
  for (const style of document.querySelectorAll('style, link[rel="stylesheet"]')) {
    printDocument.head.append(style.cloneNode(true));
  }
  const printableSlip = slip.cloneNode(true) as HTMLElement;
  // KOT is hidden in the POS. Lay it out before waiting for its fonts.
  printableSlip.classList.remove("hidden");
  printDocument.body.append(printableSlip);

  frame.onload = async () => {
    const printWindow = frame.contentWindow;
    if (!printWindow) return;
    printWindow.document.body.getBoundingClientRect();
    await printWindow.document.fonts.ready;
    if (!frame.isConnected) return;
    printWindow.addEventListener("afterprint", () => frame.remove(), { once: true });
    printWindow.focus();
    printWindow.print();
  };
  frame.srcdoc = `<!doctype html>${printDocument.documentElement.outerHTML}`;
  document.body.append(frame);
}

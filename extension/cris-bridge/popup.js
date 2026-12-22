const copyButton = document.querySelector("#copy-sheet");
const statusMessage = document.querySelector("#status");
const MAX_EXPORT_SIZE = 5 * 1024 * 1024;

function collectVisibleSheet() {
  const sheet = document.querySelector(".character-sheet");
  if (!sheet) {
    return { error: "Abra uma ficha de agente do C.R.I.S. antes de copiar." };
  }

  const isVisible = (element) => {
    const style = window.getComputedStyle(element);
    return (
      element.getClientRects().length > 0 &&
      style.display !== "none" &&
      style.visibility !== "hidden"
    );
  };

  const controls = Array.from(sheet.querySelectorAll("input, textarea, select"))
    .filter((element) => {
      const type = element instanceof HTMLInputElement ? element.type.toLowerCase() : "";
      return isVisible(element) && type !== "password" && type !== "hidden";
    })
    .map((element, index) => {
      const type = element instanceof HTMLInputElement ? element.type.toLowerCase() : element.tagName.toLowerCase();
      const row = element.closest("tr");
      const cell = element.closest("td, th");
      const rowCells = row ? Array.from(row.cells) : [];
      const columnIndex = cell ? rowCells.indexOf(cell) : -1;
      const table = row?.closest("table");
      const headers = table
        ? Array.from(table.querySelectorAll("thead th")).map((header) => header.innerText.trim())
        : [];
      const rowName = rowCells[0]?.innerText.trim() ?? "";
      const labels = element.labels
        ? Array.from(element.labels).map((label) => label.innerText.trim()).filter(Boolean)
        : [];

      let label =
        element.getAttribute("aria-label") ||
        labels.join(" ") ||
        element.getAttribute("name") ||
        element.getAttribute("placeholder") ||
        "";

      if (!label) {
        for (let parent = element.parentElement; parent && parent !== sheet; parent = parent.parentElement) {
          if (parent.querySelectorAll("input, textarea, select").length === 1) {
            const text = parent.innerText.trim();
            if (text) {
              label = text;
              break;
            }
          }
        }
      }

      if (!label && rowName) {
        label = `${rowName}${headers[columnIndex] ? ` — ${headers[columnIndex]}` : ""}`;
      }

      const value =
        element instanceof HTMLInputElement && element.type === "checkbox"
          ? String(element.checked)
          : element instanceof HTMLSelectElement
            ? element.selectedOptions[0]?.textContent?.trim() ?? element.value
            : element.value;

      return {
        label: label || `Campo sem rótulo ${index + 1}`,
        value: String(value),
        type,
        context: rowName,
      };
    });

  const tables = Array.from(sheet.querySelectorAll("table"))
    .filter(isVisible)
    .map((table) => {
      const headers = Array.from(table.querySelectorAll("thead th")).map((header) =>
        header.innerText.trim(),
      );
      const rows = Array.from(table.querySelectorAll("tbody tr"))
        .filter(isVisible)
        .map((row) => ({
          cells: Array.from(row.cells).map((cell) => ({
            text: cell.innerText.trim(),
            controls: Array.from(cell.querySelectorAll("input, textarea, select, button"))
              .filter(isVisible)
              .map((control) => ({
                type: control.tagName.toLowerCase(),
                text: control.innerText?.trim() ?? "",
                value:
                  control instanceof HTMLInputElement ||
                  control instanceof HTMLTextAreaElement ||
                  control instanceof HTMLSelectElement
                    ? control.value
                    : "",
                selected:
                  control.getAttribute("aria-pressed") === "true" ||
                  control.getAttribute("aria-selected") === "true" ||
                  control.getAttribute("aria-checked") === "true",
              })),
          })),
        }));
      return { headers, rows };
    });

  const sourceUrl = new URL(window.location.href);
  sourceUrl.search = "";
  sourceUrl.hash = "";

  return {
    sourceUrl: sourceUrl.toString(),
    visibleText: sheet.innerText,
    fields: controls,
    tables,
  };
}

copyButton.addEventListener("click", async () => {
  copyButton.disabled = true;
  statusMessage.textContent = "Lendo apenas o conteúdo visível da ficha...";

  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab?.id || !tab.url) {
      throw new Error("Não foi possível identificar a aba ativa.");
    }

    const url = new URL(tab.url);
    if (
      url.protocol !== "https:" ||
      url.hostname !== "crisordemparanormal.com" ||
      url.username ||
      url.password ||
      !/^\/agente\/[^/]+\/?$/.test(url.pathname)
    ) {
      throw new Error("A aba ativa precisa exibir uma ficha /agente/{id} do C.R.I.S.");
    }

    const [execution] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: collectVisibleSheet,
    });
    const sheet = execution?.result;
    if (!sheet || "error" in sheet) {
      throw new Error(sheet?.error ?? "A ficha não pôde ser lida.");
    }

    const payload = JSON.stringify({
      format: "rpg-atlas-cris-visible",
      version: 1,
      exportedAt: new Date().toISOString(),
      ...sheet,
    });
    if (payload.length > MAX_EXPORT_SIZE) {
      throw new Error("A ficha visível excede o limite seguro de 5 MB.");
    }

    await navigator.clipboard.writeText(payload);
    statusMessage.textContent =
      `${sheet.fields.length} campo(s) visível(is) copiado(s). Cole o conteúdo no RPG Atlas.`;
  } catch (error) {
    statusMessage.textContent =
      error instanceof Error ? error.message : "Não foi possível copiar esta ficha.";
  } finally {
    copyButton.disabled = false;
  }
});

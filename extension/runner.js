(() => {
  if (window.__cloverGovernmentServicesRunner) return;
  window.__cloverGovernmentServicesRunner = true;

  const clean = (value, limit = 1000) => String(value || "").replace(/\s+/g, " ").trim().slice(0, limit);
  const protectedAction = /\b(wyślij|wyslij|podpisz|podpisanie|zatwierdź|potwierdź|usuń|zapłać|send|sign|submit|delete|pay)\b/i;

  function visible(element) {
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
  }

  function isSecret(element) {
    const text = `${element.type || ""} ${element.name || ""} ${element.id || ""} ${element.autocomplete || ""}`;
    return /password|token|secret|otp|one-time|current-password|new-password|passcode|kod.?jednoraz/i.test(text);
  }

  function descriptor(element, index) {
    return {
      index,
      tag: element.tagName.toLowerCase(),
      role: clean(element.getAttribute("role")),
      type: clean(element.getAttribute("type")),
      id: clean(element.id),
      name: clean(element.getAttribute("name")),
      text: clean(element.innerText || element.textContent),
      ariaLabel: clean(element.getAttribute("aria-label")),
      placeholder: clean(element.getAttribute("placeholder")),
      href: element.tagName === "A" ? clean(element.href) : "",
      value: isSecret(element) ? "[REDACTED]" : clean(element.value),
      checked: typeof element.checked === "boolean" ? element.checked : undefined,
      disabled: Boolean(element.disabled)
    };
  }

  function snapshot() {
    const selector = "button, a, input, select, textarea, [role='button'], [role='link'], [role='radio'], [role='checkbox'], [role='menuitem'], [role='option'], [tabindex='0']";
    return {
      capturedAt: new Date().toISOString(),
      title: document.title,
      url: location.href,
      visibleText: clean(document.body.innerText, 30000),
      headingsAndLabels: [...document.querySelectorAll("h1, h2, h3, h4, label, legend, [role='heading']")]
        .filter(visible)
        .map((element) => ({
          tag: element.tagName.toLowerCase(),
          id: clean(element.id),
          for: clean(element.getAttribute("for")),
          text: clean(element.innerText || element.textContent)
        })),
      controls: [...document.querySelectorAll(selector)].filter(visible).map(descriptor)
    };
  }

  function candidates(command) {
    if (command.selector) {
      const selected = [...document.querySelectorAll(command.selector)];
      return command.allowHidden ? selected : selected.filter(visible);
    }
    const pool = [...document.querySelectorAll("button, a, input, select, textarea, label, [role='button'], [role='link'], [role='radio'], [role='checkbox'], [role='menuitem'], [role='option'], [tabindex='0']")].filter(visible);
    const wanted = clean(command.text).toLocaleLowerCase("pl");
    return pool.filter((element) => {
      const actual = clean(element.innerText || element.textContent || element.getAttribute("aria-label") || element.getAttribute("placeholder")).toLocaleLowerCase("pl");
      return command.exact ? actual === wanted : actual.includes(wanted);
    });
  }

  async function handle(command) {
    if (command.action === "snapshot") return snapshot();
    if (command.action === "wait") {
      const milliseconds = Math.max(0, Math.min(Number(command.ms || 1000), 30000));
      await new Promise((resolve) => setTimeout(resolve, milliseconds));
      return snapshot();
    }
    if (command.action === "uploadBase64") {
      const inputs = [...document.querySelectorAll("input[type='file']")].filter(visible);
      if (inputs.length !== 1) throw new Error(`Oczekiwano jednego pola pliku, znaleziono ${inputs.length}.`);
      const filename = clean(command.filename, 180);
      if (!filename.toLowerCase().endsWith(".pdf")) throw new Error("Dozwolony jest wyłącznie plik PDF.");
      const binary = atob(String(command.base64 || ""));
      if (binary.length > 716800) throw new Error("Plik przekracza limit 700 KiB.");
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
      const transfer = new DataTransfer();
      transfer.items.add(new File([bytes], filename, { type: "application/pdf" }));
      inputs[0].files = transfer.files;
      inputs[0].dispatchEvent(new Event("input", { bubbles: true }));
      inputs[0].dispatchEvent(new Event("change", { bubbles: true }));
      return { uploaded: filename, size: bytes.length };
    }

    const matches = candidates(command);
    if (matches.length !== 1) throw new Error(`Oczekiwano jednego elementu, znaleziono ${matches.length}.`);
    const element = matches[0];
    const label = clean(element.innerText || element.textContent || element.getAttribute("aria-label"));

    if (command.action === "inspect") {
      return {
        label,
        tag: element.tagName.toLowerCase(),
        id: clean(element.id),
        name: clean(element.getAttribute("name")),
        type: clean(element.getAttribute("type")),
        value: isSecret(element) ? "[REDACTED]" : clean(element.value)
      };
    }
    if (command.action === "click") {
      if (protectedAction.test(label) && command.confirmed !== true) throw new Error(`Zablokowano chronioną akcję: ${label}`);
      element.click();
      return { clicked: label, url: location.href };
    }
    if (command.action === "fill") {
      if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) throw new Error("Element nie jest polem tekstowym.");
      if (isSecret(element)) throw new Error("Odmowa wpisania danych uwierzytelniających.");
      const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, "value").set.call(element, String(command.value ?? ""));
      element.dispatchEvent(new Event("input", { bubbles: true }));
      element.dispatchEvent(new Event("change", { bubbles: true }));
      return { filled: element.id || element.name || label, value: clean(element.value) };
    }
    if (command.action === "select") {
      if (!(element instanceof HTMLSelectElement)) throw new Error("Element nie jest listą wyboru.");
      const option = [...element.options].find((item) => item.value === String(command.value) || clean(item.text) === clean(command.value));
      if (!option) throw new Error("Nie znaleziono opcji.");
      element.value = option.value;
      element.dispatchEvent(new Event("input", { bubbles: true }));
      element.dispatchEvent(new Event("change", { bubbles: true }));
      return { selected: clean(option.text), value: option.value };
    }
    if (command.action === "check") {
      if (!(element instanceof HTMLInputElement)) throw new Error("Element nie jest polem wyboru.");
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "checked").set.call(element, Boolean(command.value));
      element.dispatchEvent(new Event("input", { bubbles: true }));
      element.dispatchEvent(new Event("change", { bubbles: true }));
      return { checked: element.checked, id: element.id, name: element.name };
    }
    throw new Error(`Nieobsługiwana akcja: ${command.action}`);
  }

  browser.runtime.onMessage.addListener((command) => handle(command));
})();

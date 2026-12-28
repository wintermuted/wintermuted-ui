(function () {
  const script = document.currentScript;
  const key = script.dataset.paletteKey;
  const ids = JSON.parse(script.dataset.paletteIds);
  const root = document.documentElement;
  let appearance = "system";
  try {
    const saved = localStorage.getItem(script.dataset.themeKey);
    if (saved === "light" || saved === "dark") appearance = saved;
  } catch (error) {
    console.warn("Showcase appearance preference could not be read.", error);
  }
  const resolved =
    appearance === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : appearance;
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  const fontConfig = JSON.parse(script.dataset.fontConfig);
  const fontPattern = new RegExp(fontConfig.pattern, fontConfig.flags);
  const fontKey = `${key}:fonts`;
  const densityKey = `${key}:density`;
  let density = "comfortable";
  let densityError = "";
  function readDensity(value) {
    if (value === null) return "comfortable";
    if (value !== "comfortable" && value !== "compact")
      throw new Error("Unknown density preference.");
    return value;
  }
  try {
    density = readDensity(localStorage.getItem(densityKey));
  } catch (error) {
    densityError = "Density preferences could not be restored. Using Comfortable.";
    console.warn("Showcase density preference could not be read.", error);
  }
  root.dataset.density = density;
  let fonts = {};
  let fontError = "";
  function fontValue(value) {
    if (typeof value !== "string") throw new Error("Enter a font-family stack.");
    value = value.trim().replace(/\s+/g, " ");
    if (!value || value.length > fontConfig.limit || !fontPattern.test(value)) {
      throw new Error(
        "Use comma-separated font names, up to 512 characters. CSS functions, escapes and declarations are not allowed.",
      );
    }
    return value;
  }
  function readFonts(text) {
    if (text === null) return {};
    if (text.length > fontConfig.limit * fontConfig.roles.length * 2 + 200)
      throw new Error("Stored font settings are too long.");
    const saved = JSON.parse(text);
    if (
      !saved ||
      typeof saved !== "object" ||
      Array.isArray(saved) ||
      Object.keys(saved).some((name) => !fontConfig.roles.some((role) => role.name === name))
    ) {
      throw new Error("Stored font settings contain unknown font roles.");
    }
    return Object.fromEntries(
      Object.entries(saved).map(([name, value]) => [name, fontValue(value)]),
    );
  }
  function applyFonts() {
    for (const { name } of fontConfig.roles) {
      if (fonts[name]) root.style.setProperty(name, fonts[name]);
      else root.style.removeProperty(name);
    }
  }
  try {
    fonts = readFonts(localStorage.getItem(fontKey));
  } catch (error) {
    fontError = "Font preferences could not be restored. Using the palette's fonts.";
    console.warn("Showcase font preferences could not be read.", error);
  }
  applyFonts();
  const normalize = (value) => (ids.includes(value) ? value : "original");
  let palette = "original";
  let storageError = "";
  try {
    palette = normalize(localStorage.getItem(key));
  } catch (error) {
    storageError = "Browser storage is unavailable; palette changes last only on this page.";
    console.warn("Showcase palette preference could not be read.", error);
  }
  root.dataset.sitePalette = palette;

  document.addEventListener(
    "DOMContentLoaded",
    () => {
      const footer = document.querySelector(".docs-site-footer");
      const select = document.getElementById("site-palette");
      const status = document.getElementById("site-palette-status");
      const densitySelect = document.getElementById("site-density");
      const densityStatus = document.getElementById("site-density-status");
      function updateDensity() {
        root.dataset.density = density;
        densitySelect.value = density;
        densityStatus.textContent = densityError;
        densityStatus.hidden = !densityError;
      }
      densitySelect.disabled = false;
      densitySelect.addEventListener("change", () => {
        density = densitySelect.value;
        densityError = "";
        try {
          if (density === "comfortable") localStorage.removeItem(densityKey);
          else localStorage.setItem(densityKey, density);
        } catch (error) {
          densityError = "Density changed on this page, but the preference could not be saved.";
          console.warn("Showcase density preference could not be saved.", error);
        }
        updateDensity();
      });
      const fontInputs = [...document.querySelectorAll("[data-site-font]")];
      const fontStatus = document.getElementById("site-font-status");
      const fontReset = document.getElementById("site-font-reset");
      function updateFonts(syncInputs = true) {
        applyFonts();
        if (syncInputs) {
          for (const input of fontInputs) {
            input.value = fonts[input.dataset.siteFont] ?? "";
            input.setAttribute("aria-invalid", "false");
            document.getElementById(`${input.id}-error`).textContent = "";
          }
        }
        const invalid = fontInputs.some((input) => input.getAttribute("aria-invalid") === "true");
        fontStatus.textContent =
          fontError ||
          (invalid
            ? "Invalid font draft; the last valid stack is still applied."
            : Object.keys(fonts).length
              ? "Custom font stacks apply across showcase pages."
              : "Following the selected palette's fonts.");
      }
      function saveFonts(syncInputs = false) {
        fontError = "";
        try {
          if (Object.keys(fonts).length) localStorage.setItem(fontKey, JSON.stringify(fonts));
          else localStorage.removeItem(fontKey);
        } catch (error) {
          fontError = "Fonts changed on this page, but the preference could not be saved.";
          console.warn("Showcase font preferences could not be saved.", error);
        }
        updateFonts(syncInputs);
      }
      for (const input of fontInputs) {
        input.disabled = false;
        input.addEventListener("change", () => {
          try {
            const draft = input.value.trim();
            if (draft) fonts[input.dataset.siteFont] = fontValue(draft);
            else delete fonts[input.dataset.siteFont];
          } catch (error) {
            input.setAttribute("aria-invalid", "true");
            document.getElementById(`${input.id}-error`).textContent = error.message;
            fontStatus.textContent = "Invalid font draft; the last valid stack is still applied.";
            return;
          }
          input.value = fonts[input.dataset.siteFont] ?? "";
          input.setAttribute("aria-invalid", "false");
          document.getElementById(`${input.id}-error`).textContent = "";
          saveFonts();
        });
      }
      fontReset.disabled = false;
      fontReset.addEventListener("click", () => {
        fonts = {};
        saveFonts(true);
      });
      const fontDisclosure = document.querySelector(".docs-footer-fonts");
      fontDisclosure.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !fontDisclosure.open) return;
        event.preventDefault();
        event.stopPropagation();
        fontDisclosure.open = false;
        fontDisclosure.querySelector("summary").focus({ preventScroll: true });
      });
      function update() {
        root.dataset.sitePalette = palette;
        select.value = palette;
        status.textContent = storageError;
        status.hidden = !storageError;
      }
      select.disabled = false;
      select.addEventListener("change", () => {
        palette = normalize(select.value);
        storageError = "";
        try {
          if (palette === "original") localStorage.removeItem(key);
          else localStorage.setItem(key, palette);
        } catch (error) {
          storageError =
            "Could not save the preference; this page changed, but future pages may use the previous palette.";
          console.warn("Showcase palette preference could not be saved.", error);
        }
        update();
      });
      window.addEventListener("storage", (event) => {
        if (event.key === densityKey || event.key === null) {
          try {
            density = readDensity(event.newValue);
            densityError = "";
          } catch (error) {
            densityError =
              "Incoming density preference was rejected; the current density remains applied.";
            console.warn("Showcase density preference could not be synchronized.", error);
          }
          updateDensity();
        }
        if (event.key === fontKey || event.key === null) {
          try {
            fonts = readFonts(event.newValue);
            fontError = "";
          } catch (error) {
            fontError =
              "Incoming font preferences were rejected; the last valid stacks remain applied.";
            console.warn("Showcase font preferences could not be synchronized.", error);
          }
          updateFonts();
        }
        if (event.key !== key && event.key !== null) return;
        palette = normalize(event.newValue);
        update();
      });
      new MutationObserver(update).observe(root, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
      const measureFooter = () =>
        root.style.setProperty(
          "--docs-footer-height",
          `${footer.getBoundingClientRect().height}px`,
        );
      new ResizeObserver(measureFooter).observe(footer);
      measureFooter();
      update();
      updateDensity();
      updateFonts();
    },
    { once: true },
  );
})();

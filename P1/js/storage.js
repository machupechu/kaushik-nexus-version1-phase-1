(function () {
  "use strict";

  const KEY = "northstar.helpdesk.v1";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function load() {
    const saved = localStorage.getItem(KEY);
    if (!saved) {
      const seeded = clone(window.HelpDeskSeed);
      save(seeded);
      return seeded;
    }

    try {
      const parsed = JSON.parse(saved);
      return Object.assign(clone(window.HelpDeskSeed), parsed);
    } catch (error) {
      console.error("Unable to parse saved help desk data.", error);
      const seeded = clone(window.HelpDeskSeed);
      save(seeded);
      return seeded;
    }
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function reset() {
    const seeded = clone(window.HelpDeskSeed);
    save(seeded);
    return seeded;
  }

  function exportState(state) {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "northstar-helpdesk-export.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function importState(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          validateImport(parsed);
          save(parsed);
          resolve(parsed);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }

  function validateImport(data) {
    const requiredArrays = ["users", "tickets", "assets", "articles", "audit", "categories", "priorities", "statuses"];
    if (!data || typeof data !== "object") {
      throw new Error("Import file is not a help desk data export.");
    }
    requiredArrays.forEach((key) => {
      if (!Array.isArray(data[key])) {
        throw new Error("Import file is missing " + key + ".");
      }
    });
  }

  window.HelpDeskStore = { load, save, reset, exportState, importState };
})();

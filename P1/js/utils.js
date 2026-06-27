(function () {
  "use strict";

  const formatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  });

  function uid(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function formatDate(value) {
    return value ? formatter.format(new Date(value)) : "Unscheduled";
  }

  function toInputDate(value) {
    const date = value ? new Date(value) : new Date(Date.now() + 24 * 60 * 60 * 1000);
    const pad = (number) => String(number).padStart(2, "0");
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + "T" + pad(date.getHours()) + ":" + pad(date.getMinutes());
  }

  function fromInputDate(value) {
    return new Date(value).toISOString();
  }

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function slug(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  }

  function priorityWeight(priority) {
    return { Low: 1, Medium: 2, High: 3, Critical: 4 }[priority] || 0;
  }

  function slaState(ticket) {
    if (["Resolved", "Closed"].includes(ticket.status)) {
      return { label: "Met", className: "sla-ok" };
    }
    const due = new Date(ticket.dueDate).getTime();
    const remaining = due - Date.now();
    if (remaining < 0) {
      return { label: "Breached", className: "sla-breached" };
    }
    if (remaining < 6 * 60 * 60 * 1000) {
      return { label: "At Risk", className: "sla-risk" };
    }
    return { label: "On Track", className: "sla-ok" };
  }

  function groupCount(items, getter) {
    return items.reduce((acc, item) => {
      const key = getter(item) || "Unassigned";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }

  function sortTickets(tickets) {
    return tickets.slice().sort((a, b) => {
      const priorityDelta = priorityWeight(b.priority) - priorityWeight(a.priority);
      if (priorityDelta) return priorityDelta;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  }

  window.HelpDeskUtils = {
    uid,
    formatDate,
    toInputDate,
    fromInputDate,
    escapeHtml,
    slug,
    priorityWeight,
    slaState,
    groupCount,
    sortTickets
  };
})();

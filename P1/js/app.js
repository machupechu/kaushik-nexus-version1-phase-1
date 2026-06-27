(function () {
  "use strict";

  const Store = window.HelpDeskStore;
  const U = window.HelpDeskUtils;
  const SESSION_KEY = "northstar.helpdesk.session";
  let state = Store.load();
  let session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  let activeView = location.hash.replace("#", "") || "dashboard";
  let selectedTicketId = "";
  let filters = {
    status: "All",
    priority: "All",
    assignee: "All",
    category: "All",
    query: ""
  };

  const els = {
    appShell: document.getElementById("appShell"),
    loginScreen: document.getElementById("loginScreen"),
    loginForm: document.getElementById("loginForm"),
    loginEmail: document.getElementById("loginEmail"),
    loginPassword: document.getElementById("loginPassword"),
    loginError: document.getElementById("loginError"),
    app: document.getElementById("app"),
    pageTitle: document.getElementById("pageTitle"),
    pageEyebrow: document.getElementById("pageEyebrow"),
    nav: document.getElementById("primaryNav"),
    globalSearch: document.getElementById("globalSearch"),
    newTicketBtn: document.getElementById("newTicketBtn"),
    exportDataBtn: document.getElementById("exportDataBtn"),
    importDataInput: document.getElementById("importDataInput"),
    logoutBtn: document.getElementById("logoutBtn"),
    toastRegion: document.getElementById("toastRegion"),
    activeAgentName: document.getElementById("activeAgentName"),
    activeAgentRole: document.getElementById("activeAgentRole"),
    ticketDialog: document.getElementById("ticketDialog"),
    ticketForm: document.getElementById("ticketForm"),
    articleDialog: document.getElementById("articleDialog"),
    articleForm: document.getElementById("articleForm")
  };

  function init() {
    ensureAccounts();
    populateStaticSelects();
    bindEvents();
    if (session && accountByUserId(session.userId)) {
      startSession(session.userId, false);
    } else {
      showLogin();
    }
  }

  function bindEvents() {
    els.loginForm.addEventListener("submit", handleLogin);
    els.logoutBtn.addEventListener("click", logout);
    window.addEventListener("hashchange", route);
    els.nav.addEventListener("click", (event) => {
      const link = event.target.closest("a[data-view]");
      if (!link) return;
      activeView = link.dataset.view;
    });
    els.globalSearch.addEventListener("input", () => {
      filters.query = els.globalSearch.value.trim();
      if (activeView !== "tickets") {
        location.hash = "tickets";
      } else {
        render();
      }
    });
    els.newTicketBtn.addEventListener("click", () => openTicketForm());
    els.exportDataBtn.addEventListener("click", () => {
      if (isManager()) Store.exportState(state);
    });
    els.importDataInput.addEventListener("change", handleImport);
    els.ticketForm.addEventListener("submit", saveTicketFromForm);
    els.articleForm.addEventListener("submit", saveArticleFromForm);
    els.app.addEventListener("click", handleAppClick);
    els.app.addEventListener("change", handleAppChange);
    els.app.addEventListener("submit", handleAppSubmit);
  }

  function handleLogin(event) {
    event.preventDefault();
    const email = els.loginEmail.value.trim().toLowerCase();
    const password = els.loginPassword.value;
    const account = state.accounts.find((item) => item.email.toLowerCase() === email && item.password === password);
    if (!account) {
      els.loginError.textContent = "Use a valid Northstar account and password.";
      return;
    }
    startSession(account.userId, true);
  }

  function startSession(userId, announce) {
    session = { userId };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    state.meta.activeAgentId = userId;
    Store.save(state);
    const user = currentUser();
    els.activeAgentName.textContent = user.name;
    els.activeAgentRole.textContent = user.role;
    els.loginScreen.hidden = true;
    els.appShell.hidden = false;
    els.loginForm.reset();
    els.loginError.textContent = "";
    updateRoleChrome();
    if (!allowedView(activeView)) {
      location.hash = defaultView();
      return;
    }
    route();
    if (announce) toast("Signed in as " + user.role + ".");
  }

  function showLogin() {
    session = null;
    localStorage.removeItem(SESSION_KEY);
    els.appShell.hidden = true;
    els.loginScreen.hidden = false;
    els.loginEmail.focus();
  }

  function logout() {
    showLogin();
    toast("Signed out.");
  }

  function updateRoleChrome() {
    const manager = isManager();
    els.exportDataBtn.hidden = !manager;
    els.importDataInput.hidden = !manager;
    document.querySelector("label[for='importDataInput']").hidden = !manager;
    [...els.nav.querySelectorAll("a[data-view]")].forEach((link) => {
      link.hidden = !allowedView(link.dataset.view);
    });
  }

  function route() {
    if (!session) return;
    activeView = location.hash.replace("#", "") || "dashboard";
    selectedTicketId = activeView.startsWith("ticket/") ? activeView.split("/")[1] : "";
    if (selectedTicketId) activeView = "ticket";
    if (!allowedView(activeView)) {
      location.hash = defaultView();
      return;
    }
    render();
  }

  function render() {
    updateRoleChrome();
    updateNav();
    const viewMap = {
      dashboard: renderDashboard,
      tickets: renderTickets,
      ticket: renderTicketDetail,
      knowledge: renderKnowledge,
      assets: renderAssets,
      reports: renderReports,
      admin: renderAdmin
    };
    const renderView = viewMap[activeView] || renderDashboard;
    renderView();
    els.app.focus({ preventScroll: true });
  }

  function updateNav() {
    [...els.nav.querySelectorAll("a")].forEach((link) => {
      link.classList.toggle("active", link.dataset.view === activeView || (activeView === "ticket" && link.dataset.view === "tickets"));
    });
  }

  function setPage(title, eyebrow) {
    els.pageTitle.textContent = title;
    els.pageEyebrow.textContent = eyebrow || "Operations Console";
  }

  function renderDashboard() {
    setPage(isManager() ? "Dashboard" : "My Service Portal", isManager() ? "Operations Console" : "Employee Portal");
    const tickets = visibleTickets();
    const open = tickets.filter((ticket) => !["Resolved", "Closed"].includes(ticket.status));
    const breached = tickets.filter((ticket) => U.slaState(ticket).label === "Breached");
    const critical = open.filter((ticket) => ticket.priority === "Critical");
    const resolved = tickets.filter((ticket) => ticket.status === "Resolved" || ticket.status === "Closed");
    els.app.innerHTML = `
      <div class="stack">
        <section class="grid metrics">
          ${metricCard("Open Tickets", open.length, "+ " + createdToday() + " today")}
          ${metricCard(isManager() ? "Critical" : "High Priority", critical.length, isManager() ? "Immediate review" : "Tracked by IT")}
          ${metricCard("SLA Breached", breached.length, "Needs action")}
          ${metricCard("Resolved", resolved.length, "All time")}
        </section>
        <section class="grid two">
          <div class="panel pad">
            <div class="section-title">
              <div><p class="eyebrow">Queue Health</p><h2>Priority Work</h2></div>
              <a class="button secondary" href="#tickets">View Queue</a>
            </div>
            ${ticketTable(U.sortTickets(open).slice(0, 6), false)}
          </div>
          <div class="panel pad">
            <div class="section-title"><div><p class="eyebrow">SLA</p><h2>Risk Snapshot</h2></div></div>
            ${chartHtml(U.groupCount(open, (ticket) => U.slaState(ticket).label))}
          </div>
        </section>
        <section class="grid two">
          <div class="panel pad">
            <div class="section-title"><div><p class="eyebrow">Categories</p><h2>Demand by Area</h2></div></div>
            ${chartHtml(U.groupCount(tickets, (ticket) => ticket.category))}
          </div>
          <div class="panel pad">
            <div class="section-title"><div><p class="eyebrow">Activity</p><h2>Audit Trail</h2></div></div>
            ${isManager() ? auditList(7) : `<div class="empty">Employee actions are recorded and reviewed by the Service Desk Manager.</div>`}
          </div>
        </section>
      </div>
    `;
  }

  function renderTickets() {
    setPage(isManager() ? "Tickets" : "My Tickets", isManager() ? "Service Queue" : "Employee Requests");
    const tickets = filteredTickets();
    els.app.innerHTML = `
      <section class="panel pad">
        <div class="toolbar">
          <div class="filters">
            ${selectHtml("filterStatus", ["All"].concat(state.statuses), filters.status)}
            ${selectHtml("filterPriority", ["All"].concat(state.priorities), filters.priority)}
            ${selectHtml("filterCategory", ["All"].concat(state.categories), filters.category)}
            ${isManager() ? selectHtml("filterAssignee", ["All"].concat(agentUsers().map((user) => user.id)), filters.assignee, agentLabel) : ""}
          </div>
          <button class="button primary" type="button" data-action="new-ticket">New Ticket</button>
        </div>
        ${ticketTable(tickets, isManager())}
      </section>
    `;
  }

  function renderTicketDetail() {
    const ticket = state.tickets.find((item) => item.id === selectedTicketId);
    if (!ticket || !canSeeTicket(ticket)) {
      location.hash = "tickets";
      return;
    }
    setPage(ticket.id.toUpperCase(), "Ticket Detail");
    const requester = userById(ticket.requesterId);
    const assignee = userById(ticket.assigneeId);
    const asset = state.assets.find((item) => item.id === ticket.assetId);
    const sla = U.slaState(ticket);
    els.app.innerHTML = `
      <div class="detail-layout">
        <section class="panel pad">
          <div class="detail-header">
            <div>
              <p class="eyebrow">${U.escapeHtml(ticket.category)}</p>
              <h2>${U.escapeHtml(ticket.title)}</h2>
              <p class="subtext">Opened by ${U.escapeHtml(requester.name)} on ${U.formatDate(ticket.createdAt)}</p>
            </div>
            <div class="row-actions">
              ${isManager() ? `<button class="button secondary" type="button" data-action="edit-ticket" data-id="${ticket.id}">Edit</button><button class="button danger" type="button" data-action="delete-ticket" data-id="${ticket.id}">Delete</button>` : ""}
            </div>
          </div>
          <div class="metric-row" style="margin:16px 0;">
            ${badge(ticket.status, "status-" + U.slug(ticket.status))}
            ${badge(ticket.priority, "priority-" + U.slug(ticket.priority))}
            ${badge(sla.label, sla.className)}
          </div>
          <div class="description-box">
            <strong>Description</strong>
            <p>${U.escapeHtml(ticket.description)}</p>
            ${ticket.resolution ? `<strong>Resolution</strong><p>${U.escapeHtml(ticket.resolution)}</p>` : ""}
          </div>
          <div class="section-title" style="margin-top:18px;">
            <div><p class="eyebrow">Collaboration</p><h2>Comments</h2></div>
          </div>
          <div class="timeline">
            ${ticket.comments.length ? ticket.comments.map(commentHtml).join("") : `<div class="empty">No comments have been added.</div>`}
          </div>
          <form class="comment-form" data-action="add-comment" style="margin-top:14px;">
            <label>
              Add Comment
              <textarea name="body" rows="3" required></textarea>
            </label>
            <div class="modal-actions">
              <button class="button primary" type="submit">Post Comment</button>
            </div>
          </form>
        </section>
        <aside class="panel pad">
          <div class="section-title"><div><p class="eyebrow">Ownership</p><h2>Ticket Facts</h2></div></div>
          <div class="side-list">
            ${factItem("Requester", requester.name + " | " + requester.department)}
            ${factItem("Assignee", assignee.name + " | " + assignee.role)}
            ${factItem("Impact", ticket.impact)}
            ${factItem("Urgency", ticket.urgency)}
            ${factItem("Due Date", U.formatDate(ticket.dueDate))}
            ${factItem("Asset", asset ? asset.tag + " | " + asset.name : "None linked")}
          </div>
          ${isManager() ? `<div class="section-title" style="margin-top:18px;"><div><p class="eyebrow">Workflow</p><h2>Quick Status</h2></div></div><div class="side-list">${state.statuses.map((status) => `<button class="button secondary" type="button" data-action="set-status" data-status="${status}" data-id="${ticket.id}">${status}</button>`).join("")}</div>` : ""}
        </aside>
      </div>
    `;
  }

  function renderKnowledge() {
    setPage("Knowledge Base", "Resolution Library");
    els.app.innerHTML = `
      <section class="panel pad">
        <div class="section-title">
          <div><p class="eyebrow">Articles</p><h2>Known Fixes</h2></div>
          ${isManager() ? `<button class="button primary" type="button" data-action="new-article">New Article</button>` : ""}
        </div>
        <div class="article-list">
          ${state.articles.map((article) => `
            <article class="article-card">
              <div class="detail-header">
                <div>
                  <h3>${U.escapeHtml(article.title)}</h3>
                  <p class="subtext">${U.escapeHtml(article.category)} | Updated ${U.formatDate(article.updatedAt)} by ${U.escapeHtml(userById(article.authorId).name)}</p>
                </div>
                ${isManager() ? `<div class="row-actions">
                  <button class="button secondary" type="button" data-action="edit-article" data-id="${article.id}">Edit</button>
                  <button class="button danger" type="button" data-action="delete-article" data-id="${article.id}">Delete</button>
                </div>` : ""}
              </div>
              <p>${U.escapeHtml(article.body)}</p>
            </article>
          `).join("")}
        </div>
      </section>
    `;
  }

  function renderAssets() {
    setPage("Assets", "Configuration Items");
    els.app.innerHTML = `
      <section class="panel pad">
        <div class="section-title"><div><p class="eyebrow">Inventory</p><h2>Linked Assets</h2></div></div>
        <div class="asset-list">
          ${state.assets.map((asset) => `
            <article class="asset-card">
              <div class="detail-header">
                <div>
                  <h3>${U.escapeHtml(asset.tag)} | ${U.escapeHtml(asset.name)}</h3>
                  <p class="subtext">${U.escapeHtml(asset.type)} | ${U.escapeHtml(asset.status)} | ${U.escapeHtml(asset.location)}</p>
                </div>
                ${badge(userById(asset.ownerId).name, "sla-ok")}
              </div>
            </article>
          `).join("")}
        </div>
      </section>
    `;
  }

  function renderReports() {
    setPage("Reports", "Operational Analytics");
    const closed = state.tickets.filter((ticket) => ["Resolved", "Closed"].includes(ticket.status)).length;
    const total = state.tickets.length || 1;
    const breach = state.tickets.filter((ticket) => U.slaState(ticket).label === "Breached").length;
    els.app.innerHTML = `
      <div class="stack">
        <section class="grid metrics">
          ${metricCard("Resolution Rate", Math.round((closed / total) * 100) + "%", closed + " of " + total)}
          ${metricCard("Backlog", state.tickets.length - closed, "Open or pending")}
          ${metricCard("SLA Breach Rate", Math.round((breach / total) * 100) + "%", breach + " tickets")}
          ${metricCard("Knowledge Articles", state.articles.length, "Reusable fixes")}
        </section>
        <section class="grid two">
          <div class="panel pad"><div class="section-title"><div><p class="eyebrow">Status</p><h2>Ticket Distribution</h2></div></div>${chartHtml(U.groupCount(state.tickets, (ticket) => ticket.status))}</div>
          <div class="panel pad"><div class="section-title"><div><p class="eyebrow">Assignees</p><h2>Workload</h2></div></div>${chartHtml(U.groupCount(state.tickets, (ticket) => userById(ticket.assigneeId).name))}</div>
        </section>
      </div>
    `;
  }

  function renderAdmin() {
    setPage("Admin", "System Controls");
    els.app.innerHTML = `
      <div class="grid two">
        <section class="panel pad">
          <div class="section-title"><div><p class="eyebrow">People</p><h2>Users and Agents</h2></div></div>
          <div class="settings-list">
            ${state.users.map((user) => `
              <div class="settings-item">
                <strong>${U.escapeHtml(user.name)}</strong>
                <p class="subtext">${U.escapeHtml(user.role)} | ${U.escapeHtml(user.department)} | ${U.escapeHtml(user.email)}</p>
              </div>
            `).join("")}
          </div>
        </section>
        <section class="panel pad">
          <div class="section-title"><div><p class="eyebrow">Data</p><h2>Storage Controls</h2></div></div>
          <div class="settings-list">
            <div class="settings-item">
              <strong>Persistence</strong>
              <p class="subtext">All tickets, comments, articles, and audit events are stored in this browser using Local Storage.</p>
            </div>
            <button class="button secondary" type="button" data-action="export">Export Data</button>
            <button class="button danger" type="button" data-action="reset-data">Reset Demo Data</button>
          </div>
          <div class="section-title" style="margin-top:18px;"><div><p class="eyebrow">Recent Audit</p><h2>System Events</h2></div></div>
          ${auditList(12)}
        </section>
      </div>
    `;
  }

  function ticketTable(tickets, includeActions) {
    if (!tickets.length) return `<div class="empty">No tickets match the current filters.</div>`;
    return `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Ticket</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due</th><th>SLA</th>${includeActions ? "<th>Actions</th>" : ""}</tr></thead>
          <tbody>
            ${tickets.map((ticket) => {
              const sla = U.slaState(ticket);
              return `<tr>
                <td><button class="ticket-link" type="button" data-action="open-ticket" data-id="${ticket.id}">${ticket.id.toUpperCase()} | ${U.escapeHtml(ticket.title)}</button><div class="subtext">${U.escapeHtml(ticket.category)} | ${U.escapeHtml(userById(ticket.requesterId).department)}</div></td>
                <td>${badge(ticket.status, "status-" + U.slug(ticket.status))}</td>
                <td>${badge(ticket.priority, "priority-" + U.slug(ticket.priority))}</td>
                <td>${U.escapeHtml(userById(ticket.assigneeId).name)}</td>
                <td>${U.formatDate(ticket.dueDate)}</td>
                <td>${badge(sla.label, sla.className)}</td>
                ${includeActions && isManager() ? `<td><div class="row-actions"><button class="button secondary" type="button" data-action="edit-ticket" data-id="${ticket.id}">Edit</button><button class="button danger" type="button" data-action="delete-ticket" data-id="${ticket.id}">Delete</button></div></td>` : ""}
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function metricCard(label, value, delta) {
    return `<article class="panel metric"><div class="metric-row"><span>${label}</span><span class="delta">${delta}</span></div><strong>${value}</strong></article>`;
  }

  function chartHtml(counts) {
    const entries = Object.entries(counts);
    if (!entries.length) return `<div class="empty">No data available.</div>`;
    const max = Math.max(...entries.map((entry) => entry[1]), 1);
    return `<div class="chart">${entries.map(([label, count]) => `
      <div class="bar-row">
        <span class="subtext">${U.escapeHtml(label)}</span>
        <span class="bar-track"><span class="bar-fill" style="width:${Math.max(8, (count / max) * 100)}%"></span></span>
        <strong>${count}</strong>
      </div>
    `).join("")}</div>`;
  }

  function badge(label, className) {
    return `<span class="badge ${className}">${U.escapeHtml(label)}</span>`;
  }

  function factItem(label, value) {
    return `<div class="side-item"><span class="subtext">${U.escapeHtml(label)}</span><strong>${U.escapeHtml(value)}</strong></div>`;
  }

  function commentHtml(comment) {
    return `<div class="comment"><strong>${U.escapeHtml(userById(comment.authorId).name)}</strong><span class="subtext">${U.formatDate(comment.createdAt)}</span><p>${U.escapeHtml(comment.body)}</p></div>`;
  }

  function auditList(limit) {
    return `<div class="side-list">${state.audit.slice().reverse().slice(0, limit).map((event) => `<div class="side-item"><strong>${U.escapeHtml(event.action)}</strong><p class="subtext">${U.formatDate(event.at)} | ${U.escapeHtml(userById(event.actorId).name)}</p></div>`).join("")}</div>`;
  }

  function filteredTickets() {
    const query = filters.query.toLowerCase();
    return U.sortTickets(visibleTickets().filter((ticket) => {
      const userText = userById(ticket.requesterId).name + " " + userById(ticket.assigneeId).name;
      const haystack = [ticket.id, ticket.title, ticket.description, ticket.category, userText].join(" ").toLowerCase();
      return (filters.status === "All" || ticket.status === filters.status)
        && (filters.priority === "All" || ticket.priority === filters.priority)
        && (filters.category === "All" || ticket.category === filters.category)
        && (filters.assignee === "All" || ticket.assigneeId === filters.assignee)
        && (!query || haystack.includes(query));
    }));
  }

  function handleAppClick(event) {
    const control = event.target.closest("[data-action]");
    if (!control) return;
    const action = control.dataset.action;
    const id = control.dataset.id;
    if (action === "new-ticket") openTicketForm();
    if (action === "open-ticket") location.hash = "ticket/" + id;
    if (action === "edit-ticket" && isManager()) openTicketForm(id);
    if (action === "delete-ticket" && isManager()) deleteTicket(id);
    if (action === "set-status" && isManager()) setTicketStatus(id, control.dataset.status);
    if (action === "new-article" && isManager()) openArticleForm();
    if (action === "edit-article" && isManager()) openArticleForm(id);
    if (action === "delete-article" && isManager()) deleteArticle(id);
    if (action === "export" && isManager()) Store.exportState(state);
    if (action === "reset-data" && isManager()) resetData();
  }

  function handleAppChange(event) {
    const map = {
      filterStatus: "status",
      filterPriority: "priority",
      filterCategory: "category",
      filterAssignee: "assignee"
    };
    if (map[event.target.id]) {
      filters[map[event.target.id]] = event.target.value;
      render();
    }
  }

  function handleAppSubmit(event) {
    const form = event.target.closest("form[data-action='add-comment']");
    if (!form) return;
    event.preventDefault();
    const ticket = state.tickets.find((item) => item.id === selectedTicketId);
    const body = new FormData(form).get("body").trim();
    if (!ticket || !body || !canSeeTicket(ticket)) return;
    ticket.comments.push({ id: U.uid("c"), authorId: currentUser().id, createdAt: new Date().toISOString(), body });
    touchTicket(ticket, "Comment added to " + ticket.id.toUpperCase() + ".");
    form.reset();
    persist("Comment added.");
  }

  function populateStaticSelects() {
    setOptions("ticketRequester", state.users.map((user) => user.id), "", (id) => userById(id).name + " | " + userById(id).department);
    setOptions("ticketAssignee", agentUsers().map((user) => user.id), "", agentLabel);
    setOptions("ticketCategory", state.categories);
    setOptions("ticketPriority", state.priorities);
    setOptions("ticketImpact", state.impacts);
    setOptions("ticketUrgency", state.urgencies);
    setOptions("ticketStatus", state.statuses);
    setOptions("ticketAsset", [""].concat(state.assets.map((asset) => asset.id)), "", (id) => id ? assetById(id).tag + " | " + assetById(id).name : "None");
    setOptions("articleCategory", state.categories);
  }

  function openTicketForm(id) {
    const ticket = id ? state.tickets.find((item) => item.id === id) : null;
    if (ticket && !isManager()) return;
    const manager = isManager();
    const ownerId = currentUser().id;
    const managerId = managerUser().id;
    document.getElementById("ticketFormMode").textContent = ticket ? "Update" : "Create";
    document.getElementById("ticketDialogTitle").textContent = ticket ? "Edit Ticket" : manager ? "New Ticket" : "New Support Request";
    document.getElementById("ticketId").value = ticket ? ticket.id : "";
    document.getElementById("ticketTitle").value = ticket ? ticket.title : "";
    document.getElementById("ticketRequester").value = ticket ? ticket.requesterId : manager ? state.users[3].id : ownerId;
    document.getElementById("ticketAssignee").value = ticket ? ticket.assigneeId : manager ? currentUser().id : managerId;
    document.getElementById("ticketCategory").value = ticket ? ticket.category : state.categories[0];
    document.getElementById("ticketPriority").value = ticket ? ticket.priority : "Medium";
    document.getElementById("ticketImpact").value = ticket ? ticket.impact : "Single User";
    document.getElementById("ticketUrgency").value = ticket ? ticket.urgency : "Medium";
    document.getElementById("ticketStatus").value = ticket ? ticket.status : "Open";
    document.getElementById("ticketAsset").value = ticket ? ticket.assetId : "";
    document.getElementById("ticketDescription").value = ticket ? ticket.description : "";
    document.getElementById("ticketDueDate").value = U.toInputDate(ticket ? ticket.dueDate : "");
    ["ticketRequester", "ticketAssignee", "ticketPriority", "ticketImpact", "ticketUrgency", "ticketStatus", "ticketAsset", "ticketDueDate"].forEach((fieldId) => {
      document.getElementById(fieldId).disabled = !manager;
    });
    els.ticketDialog.showModal();
  }

  function saveTicketFromForm(event) {
    event.preventDefault();
    if (event.submitter && event.submitter.value === "cancel") {
      els.ticketDialog.close();
      return;
    }
    const id = document.getElementById("ticketId").value;
    const fields = {
      title: document.getElementById("ticketTitle").value.trim(),
      requesterId: document.getElementById("ticketRequester").value,
      assigneeId: document.getElementById("ticketAssignee").value,
      category: document.getElementById("ticketCategory").value,
      priority: document.getElementById("ticketPriority").value,
      impact: document.getElementById("ticketImpact").value,
      urgency: document.getElementById("ticketUrgency").value,
      status: document.getElementById("ticketStatus").value,
      assetId: document.getElementById("ticketAsset").value,
      description: document.getElementById("ticketDescription").value.trim(),
      dueDate: U.fromInputDate(document.getElementById("ticketDueDate").value)
    };
    if (!isManager()) {
      Object.assign(fields, {
        requesterId: currentUser().id,
        assigneeId: managerUser().id,
        priority: "Medium",
        impact: "Single User",
        urgency: "Medium",
        status: "Open",
        assetId: "",
        dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString()
      });
    }
    if (id) {
      if (!isManager()) return;
      const ticket = state.tickets.find((item) => item.id === id);
      Object.assign(ticket, fields, { updatedAt: new Date().toISOString() });
      addAudit("Updated ticket " + id.toUpperCase() + ".");
    } else {
      const ticket = Object.assign({
        id: U.uid("t"),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        resolution: "",
        comments: []
      }, fields);
      state.tickets.unshift(ticket);
      addAudit("Created ticket " + ticket.id.toUpperCase() + ".");
    }
    els.ticketDialog.close();
    persist("Ticket saved.");
  }

  function deleteTicket(id) {
    const ticket = state.tickets.find((item) => item.id === id);
    if (!ticket) return;
    if (!confirm("Delete " + id.toUpperCase() + "? This cannot be undone.")) return;
    state.tickets = state.tickets.filter((item) => item.id !== id);
    addAudit("Deleted ticket " + id.toUpperCase() + ".");
    if (selectedTicketId === id) location.hash = "tickets";
    persist("Ticket deleted.");
  }

  function setTicketStatus(id, status) {
    const ticket = state.tickets.find((item) => item.id === id);
    if (!ticket) return;
    ticket.status = status;
    if (status === "Resolved" && !ticket.resolution) {
      ticket.resolution = "Resolved by service desk workflow update.";
    }
    touchTicket(ticket, "Set " + ticket.id.toUpperCase() + " to " + status + ".");
    persist("Status updated.");
  }

  function openArticleForm(id) {
    const article = id ? state.articles.find((item) => item.id === id) : null;
    document.getElementById("articleFormMode").textContent = article ? "Update" : "Create";
    document.getElementById("articleDialogTitle").textContent = article ? "Edit Article" : "Knowledge Article";
    document.getElementById("articleId").value = article ? article.id : "";
    document.getElementById("articleTitle").value = article ? article.title : "";
    document.getElementById("articleCategory").value = article ? article.category : state.categories[0];
    document.getElementById("articleBody").value = article ? article.body : "";
    els.articleDialog.showModal();
  }

  function saveArticleFromForm(event) {
    event.preventDefault();
    if (event.submitter && event.submitter.value === "cancel") {
      els.articleDialog.close();
      return;
    }
    const id = document.getElementById("articleId").value;
    const fields = {
      title: document.getElementById("articleTitle").value.trim(),
      category: document.getElementById("articleCategory").value,
      body: document.getElementById("articleBody").value.trim(),
      updatedAt: new Date().toISOString(),
      authorId: currentUser().id
    };
    if (id) {
      Object.assign(state.articles.find((item) => item.id === id), fields);
      addAudit("Updated knowledge article " + id.toUpperCase() + ".");
    } else {
      state.articles.unshift(Object.assign({ id: U.uid("k") }, fields));
      addAudit("Created a knowledge article.");
    }
    els.articleDialog.close();
    persist("Article saved.");
  }

  function deleteArticle(id) {
    if (!confirm("Delete this knowledge article?")) return;
    state.articles = state.articles.filter((article) => article.id !== id);
    addAudit("Deleted knowledge article " + id.toUpperCase() + ".");
    persist("Article deleted.");
  }

  function resetData() {
    if (!confirm("Reset all Local Storage data to the original seeded system?")) return;
    state = Store.reset();
    populateStaticSelects();
    render();
    toast("Demo data reset.");
  }

  function handleImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    Store.importState(file)
      .then((imported) => {
        state = imported;
        ensureAccounts();
        if (!accountByUserId(session.userId)) {
          showLogin();
          return;
        }
        populateStaticSelects();
        render();
        toast("Data imported.");
      })
      .catch((error) => toast(error.message || "Import failed."))
      .finally(() => {
        event.target.value = "";
      });
  }

  function persist(message) {
    Store.save(state);
    render();
    toast(message);
  }

  function addAudit(action) {
    state.audit.push({ id: U.uid("e"), at: new Date().toISOString(), actorId: currentUser().id, action });
  }

  function touchTicket(ticket, auditMessage) {
    ticket.updatedAt = new Date().toISOString();
    addAudit(auditMessage);
  }

  function toast(message) {
    const node = document.createElement("div");
    node.className = "toast";
    node.textContent = message;
    els.toastRegion.appendChild(node);
    setTimeout(() => node.remove(), 3200);
  }

  function userById(id) {
    return state.users.find((user) => user.id === id) || state.users[0];
  }

  function currentUser() {
    return userById(session ? session.userId : state.meta.activeAgentId);
  }

  function currentAccount() {
    return session ? accountByUserId(session.userId) : null;
  }

  function accountByUserId(userId) {
    return (state.accounts || []).find((account) => account.userId === userId);
  }

  function isManager() {
    const account = currentAccount();
    return Boolean(account && account.role === "manager");
  }

  function defaultView() {
    return isManager() ? "dashboard" : "tickets";
  }

  function allowedView(view) {
    if (view === "ticket") return true;
    if (isManager()) return ["dashboard", "tickets", "knowledge", "assets", "reports", "admin"].includes(view);
    return ["dashboard", "tickets", "knowledge"].includes(view);
  }

  function canSeeTicket(ticket) {
    return isManager() || ticket.requesterId === currentUser().id;
  }

  function visibleTickets() {
    return isManager() ? state.tickets : state.tickets.filter((ticket) => ticket.requesterId === currentUser().id);
  }

  function managerUser() {
    const managerAccount = state.accounts.find((account) => account.role === "manager");
    return userById(managerAccount.userId);
  }

  function ensureAccounts() {
    if (!Array.isArray(state.accounts) || state.accounts.length === 0) {
      state.accounts = window.HelpDeskSeed.accounts.slice();
    }
    state.users.forEach((user) => {
      const seeded = window.HelpDeskSeed.users.find((item) => item.id === user.id);
      if (seeded && (user.id === "u-100" || user.id === "u-201")) {
        user.email = seeded.email;
        user.role = seeded.role;
      }
    });
    Store.save(state);
  }

  function assetById(id) {
    return state.assets.find((asset) => asset.id === id) || state.assets[0];
  }

  function agentUsers() {
    return state.users.filter((user) => user.department === "IT Operations");
  }

  function agentLabel(id) {
    const user = userById(id);
    return user.name + " | " + user.role;
  }

  function setOptions(id, values, selected, labeler) {
    const select = document.getElementById(id);
    select.innerHTML = values.map((value) => `<option value="${U.escapeHtml(value)}"${value === selected ? " selected" : ""}>${U.escapeHtml(labeler ? labeler(value) : value)}</option>`).join("");
  }

  function selectHtml(id, values, selected, labeler) {
    return `<select id="${id}" aria-label="${id}">${values.map((value) => `<option value="${U.escapeHtml(value)}"${value === selected ? " selected" : ""}>${U.escapeHtml(labeler ? labeler(value) : value)}</option>`).join("")}</select>`;
  }

  function createdToday() {
    const today = new Date().toDateString();
    return visibleTickets().filter((ticket) => new Date(ticket.createdAt).toDateString() === today).length;
  }

  init();
})();

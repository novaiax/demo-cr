"use strict";

(() => {
  const cmsKey = "sillage-cms-v1";
  const paymentsKey = "sillage-payments-v1";
  const siteContent = window.SILLAGE_CONTENT ?? {};
  const $ = (id) => document.getElementById(id);
  const form = $("edit-form");
  const role = $("role");
  const collections = {
    articles: "Actualités",
    companies: "Portefeuille",
    people: "Équipe",
    programs: "Programmes",
    episodes: "Podcast",
    partners: "Partenaires",
    offers: "Offres et tarifs",
    jobs: "Carrières",
    offices: "Bureaux"
  };
  const statusLabels = {
    draft: "Brouillon",
    scheduled: "Programmé",
    published: "Publié",
    approved: "Réussi",
    declined: "Refusé",
    refunded: "Remboursé"
  };
  const roleHelp = {
    administrator: "Ce rôle peut publier et consulter les transactions d’essai.",
    editor: "Ce rôle peut publier et programmer des contenus.",
    writer: "Ce rôle peut modifier les brouillons et les prévisualiser."
  };
  const messages = {
    draft: "Brouillon enregistré.",
    published: "Publication enregistrée. Elle est visible sur la vitrine.",
    scheduled: "Publication programmée."
  };
  const currency = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
  const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });
  const collectionButtons = new Map();
  let changes = readLocal(cmsKey) ?? {};
  let activeCollection = "articles";
  let activeItemId;
  let paymentRows = [];

  function readLocal(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      $("storage-warning").hidden = false;
      return null;
    }
  }

  function saveLocal() {
    try {
      localStorage.setItem(cmsKey, JSON.stringify(changes));
      return true;
    } catch {
      $("storage-warning").hidden = false;
      return false;
    }
  }

  function element(tag, value = "", className = "") {
    const node = document.createElement(tag);
    node.textContent = value;
    node.className = className;
    return node;
  }

  function localize(value, language) {
    return typeof value === "string" ? value : value?.[language] ?? "";
  }

  function effectiveStatus(change) {
    if (change?.status === "scheduled" && Date.parse(change.publishAt) <= Date.now()) {
      return "published";
    }
    return change?.status ?? "published";
  }

  function previousLive(change) {
    if (!change || effectiveStatus(change) !== "published") return change?.live;
    return { fr: change.fr, en: change.en, fields: change.fields };
  }

  function changeFor(id) {
    return changes[activeCollection]?.[id];
  }

  function currentItems() {
    return siteContent[activeCollection] ?? [];
  }

  function currentItem() {
    return currentItems().find((item) => item.id === activeItemId);
  }

  function titleFor(item, change, language) {
    return change?.[language] ?? localize(item.title ?? item.name, language);
  }

  function fieldsFor(item, change) {
    return {
      summary: change?.fields?.summary ?? item.summary,
      body: change?.fields?.body ?? item.body,
      price: change?.fields?.price ?? item.price
    };
  }

  function badge(status) {
    const tag = element("span", statusLabels[status] ?? status, "status-tag");
    tag.dataset.state = status;
    return tag;
  }

  function syncSections() {
    const showPayments = activeCollection === "payments";
    $("items-panel").hidden = showPayments;
    $("editor-panel").hidden = showPayments;
    $("payments-panel").hidden = !showPayments;
    $("payments-button").hidden = role.value !== "administrator";
    $("payments-button").toggleAttribute("aria-current", showPayments);
    if (showPayments) $("payments-button").setAttribute("aria-current", "true");
    for (const [collection, button] of collectionButtons) {
      if (collection === activeCollection) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
  }

  function selectCollection(collection) {
    activeCollection = collection;
    syncSections();
    if (collection === "payments") {
      showPaymentHistory();
      return;
    }
    activeItemId = currentItems()[0]?.id;
    renderRecords();
    renderEditor();
  }

  function renderRecords() {
    const items = currentItems();
    $("items-heading").textContent = collections[activeCollection];
    $("item-count").textContent = items.length > 1 ? `${items.length} éléments` : `${items.length} élément`;
    const nodes = items.map((item) => {
      const change = changeFor(item.id);
      const button = element("button", "", "record-button");
      button.type = "button";
      button.dataset.item = item.id;
      if (item.id === activeItemId) button.setAttribute("aria-current", "true");
      button.append(element("span", titleFor(item, change, "fr")), badge(effectiveStatus(change)));
      return button;
    });
    if (!nodes.length) nodes.push(element("p", "Cette collection ne contient aucun élément.", "empty-note"));
    $("item-list").replaceChildren(...nodes);
  }

  function updateRecordSelection(id) {
    activeItemId = id;
    for (const button of $("item-list").querySelectorAll(".record-button")) {
      if (button.dataset.item === id) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    renderEditor();
    if (window.matchMedia("(max-width: 38rem)").matches) {
      $("title-fr").focus();
    }
  }

  function setFeedback(message = "", isError = false) {
    const feedback = $("editor-feedback");
    feedback.textContent = message;
    feedback.dataset.error = String(isError);
  }

  function localDateTime(iso) {
    const date = new Date(iso);
    if (!Number.isFinite(date.getTime())) return "";
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }

  function renderEditor() {
    const item = currentItem();
    const status = $("editor-status");
    form.hidden = !item;
    status.hidden = !item;
    $("editor-empty").hidden = Boolean(item);
    setFeedback();
    if (!item) return;

    const change = changeFor(item.id);
    const state = effectiveStatus(change);
    status.dataset.state = state;
    status.textContent = statusLabels[state];
    const titleLabel = item.title ? "Titre" : "Nom";
    $("title-fr-label").textContent = `${titleLabel} français`;
    $("title-en-label").textContent = `${titleLabel} anglais`;
    $("title-fr").value = titleFor(item, change, "fr");
    $("title-en").value = titleFor(item, change, "en");
    const fields = fieldsFor(item, change);
    for (const name of ["summary", "body"]) {
      $(`${name}-fields`).hidden = fields[name] == null;
      $(`${name}-fr`).value = localize(fields[name], "fr");
      $(`${name}-en`).value = localize(fields[name], "en");
    }
    $("price-fields").hidden = fields.price == null;
    $("price").value = fields.price ?? "";
    $("schedule").value = state === "scheduled" ? localDateTime(change.publishAt) : "";
    $("schedule").setCustomValidity("");
  }

  function editFields() {
    const fields = {};
    for (const name of ["summary", "body"]) {
      if (!$(`${name}-fields`).hidden) {
        fields[name] = { fr: $(`${name}-fr`).value.trim(), en: $(`${name}-en`).value.trim() };
      }
    }
    if (!$("price-fields").hidden && $("price").value !== "") fields.price = $("price").valueAsNumber;
    return { fr: $("title-fr").value.trim(), en: $("title-en").value.trim(), fields };
  }

  function validEdits() {
    $("schedule").setCustomValidity("");
    for (const title of [$("title-fr"), $("title-en")]) {
      title.setCustomValidity(title.value.trim() ? "" : "Indiquez un titre ou un nom.");
    }
    return form.reportValidity();
  }

  function submitEdit(event) {
    event.preventDefault();
    const action = event.submitter?.value ?? "draft";
    if (role.value === "writer" && action !== "draft") return;
    const item = currentItem();
    if (!item || !validEdits()) return;
    const deadline = $("schedule");
    let publishAt = null;
    if (action === "scheduled") {
      const time = Date.parse(deadline.value);
      if (!Number.isFinite(time) || time <= Date.now()) {
        deadline.setCustomValidity("Choisissez une date et une heure futures.");
        deadline.reportValidity();
        return;
      }
      publishAt = new Date(time).toISOString();
    }
    const change = {
      ...editFields(),
      status: action,
      publishAt,
      live: action === "published" ? undefined : previousLive(changeFor(item.id))
    };
    (changes[activeCollection] ??= {})[item.id] = change;
    const saved = saveLocal();
    renderRecords();
    renderEditor();
    setFeedback(saved ? messages[action] : "Modification visible dans cet onglet. Le stockage local est indisponible.", !saved);
  }

  function showPreview() {
    if (!currentItem() || !validEdits()) return;
    const change = editFields();
    const languages = { fr: "Français", en: "Anglais" };
    const previews = Object.entries(languages).map(([key, label]) => {
      const entry = element("section", "", "preview-entry");
      entry.lang = key;
      entry.append(element("p", label, "preview-label"), element("h3", change[key]));
      for (const name of ["summary", "body"]) {
        if (change.fields[name]?.[key]) entry.append(element("p", change.fields[name][key]));
      }
      if (change.fields.price != null) entry.append(element("p", currency.format(change.fields.price)));
      return entry;
    });
    $("preview-text").replaceChildren(...previews);
    $("preview").showModal();
  }

  function formatDate(value) {
    const time = Date.parse(value);
    return Number.isFinite(time) ? dateFormat.format(time) : "";
  }

  function showPaymentHistory() {
    const stored = readLocal(paymentsKey);
    paymentRows = Array.isArray(stored) ? [...stored].reverse() : [];
    $("payment-empty").hidden = paymentRows.length > 0;
    $("payment-table-wrap").hidden = paymentRows.length === 0;
    $("export-button").disabled = paymentRows.length === 0;
    const rows = paymentRows.map((payment) => {
      const row = element("tr");
      const status = element("td");
      status.append(badge(payment.status));
      row.append(
        element("td", payment.id),
        element("td", payment.offerName),
        element("td", currency.format(payment.amount)),
        status,
        element("td", formatDate(payment.createdAt))
      );
      return row;
    });
    $("payment-list").replaceChildren(...rows);
  }

  function exportPayments() {
    const headers = ["Référence", "Offre", "Moyen", "Montant", "Devise", "Statut", "Date", "Remboursement"];
    const rows = paymentRows.map((payment) => [
      payment.id, payment.offerName, payment.method, payment.amount, payment.currency,
      statusLabels[payment.status], payment.createdAt, payment.refundedAt
    ]);
    function csvCell(value) {
      const text = String(value ?? "");
      const safe = typeof value === "string" && /^[\s]*[=+@-]/.test(text) ? `'${text}` : text;
      return `"${safe.replaceAll('"', '""')}"`;
    }
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "sillage-transactions-essai.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  for (const [collection, label] of Object.entries(collections)) {
    const button = element("button", label, "collection-button");
    button.type = "button";
    button.addEventListener("click", () => selectCollection(collection));
    collectionButtons.set(collection, button);
    $("collection-list").append(button);
  }
  $("item-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-item]");
    if (button) updateRecordSelection(button.dataset.item);
  });
  $("payments-button").addEventListener("click", () => selectCollection("payments"));
  $("export-button").addEventListener("click", exportPayments);
  $("preview-button").addEventListener("click", showPreview);
  form.addEventListener("submit", submitEdit);
  form.addEventListener("input", (event) => event.target.setCustomValidity(""));
  role.addEventListener("change", () => {
    const isWriter = role.value === "writer";
    $("role-help").textContent = roleHelp[role.value];
    $("publish-button").hidden = isWriter;
    $("schedule-button").hidden = isWriter;
    $("schedule-fields").hidden = isWriter;
    $("schedule").setCustomValidity("");
    if (role.value !== "administrator" && activeCollection === "payments") {
      selectCollection("articles");
    } else {
      syncSections();
    }
  });
  window.addEventListener("storage", (event) => {
    if (event.key === cmsKey) changes = readLocal(cmsKey) ?? {};
    if (event.key === paymentsKey && activeCollection === "payments") showPaymentHistory();
  });
  selectCollection(activeCollection);
})();

(function () {
  'use strict';

  const query = new URLSearchParams(location.search);
  const lang = query.get('lang') === 'en' ? 'en' : 'fr';
  const en = lang === 'en';
  const paymentKey = 'sillage-payments-v1';
  const cmsKey = 'sillage-cms-v1';
  const byId = (id) => document.getElementById(id);
  const copy = en ? {
    title: 'Demo checkout | Sillage Capital', skip: 'Skip to content', navigation: 'Navigation', back: 'Back to site',
    mode: 'Demo mode', heading: 'Tickets and registration', intro: 'Choose an offer to try the checkout. You will not be charged.',
    offerLegend: 'Choose an offer', methodLegend: 'Payment method', methodHelp: 'All payment methods on this page are simulated.',
    scenarioLegend: 'Test outcome', successOption: 'Payment approved', declineOption: 'Payment declined', pay: 'Simulate payment',
    summary: 'Your order', offer: 'Offer', method: 'Payment method', total: 'Demo total',
    privacy: 'This demo asks for no payment details. The test history stays in this browser.',
    receipt: 'Download demo receipt', refund: 'Simulate refund', again: 'Start a new test', footer: 'Demo website',
    approved: 'Payment approved', declined: 'Payment declined', refunded: 'Payment refunded',
    approvedDetail: 'Your demo order is confirmed. The receipt is ready to download.',
    declinedDetail: 'This test returned a decline. Start a new test to try another outcome or payment method.',
    refundedDetail: 'The transaction is marked as refunded. The receipt reflects its new status.',
    reference: 'Reference', date: 'Date', receiptTitle: 'Sillage Capital · Demo receipt',
    receiptNote: 'Test transaction. No funds moved and no order was placed.', refundedOn: 'Refunded on',
    storageNote: 'This browser could not save the test history. You can still download the receipt for this test.',
  } : {
    title: 'Paiement de démonstration | Sillage Capital', skip: 'Aller au contenu', navigation: 'Navigation', back: 'Retour au site',
    mode: 'Mode démonstration', heading: 'Billetterie et inscriptions', intro: 'Choisissez une offre et essayez le parcours de paiement. Aucun montant ne sera débité.',
    offerLegend: 'Choisir une offre', methodLegend: 'Mode de paiement', methodHelp: 'Les moyens de paiement présentés ici sont simulés.',
    scenarioLegend: 'Résultat à simuler', successOption: 'Paiement accepté', declineOption: 'Paiement refusé', pay: 'Simuler le paiement',
    summary: 'Votre commande', offer: 'Offre', method: 'Mode de paiement', total: 'Total simulé',
    privacy: 'Cet essai ne demande aucune coordonnée de paiement. L’historique de test reste dans ce navigateur.',
    receipt: 'Télécharger le reçu', refund: 'Simuler le remboursement', again: 'Nouvel essai', footer: 'Site de démonstration',
    approved: 'Paiement accepté', declined: 'Paiement refusé', refunded: 'Paiement remboursé',
    approvedDetail: 'Votre commande fictive est confirmée. Vous pouvez télécharger le reçu.',
    declinedDetail: 'Le paiement de test a été refusé. Lancez un nouvel essai pour changer le résultat ou le moyen de paiement.',
    refundedDetail: 'La transaction est indiquée comme remboursée. Le reçu a été mis à jour.',
    reference: 'Référence', date: 'Date', receiptTitle: 'Sillage Capital · Reçu de démonstration',
    receiptNote: 'Transaction de test. Aucun débit ni commande réelle.', refundedOn: 'Date du remboursement',
    storageNote: 'Ce navigateur n’a pas pu enregistrer l’historique. Le reçu de cet essai reste disponible.',
  };

  const sampleOffers = [
    { id: 'forum-fondateurs', title: { fr: 'Forum des fondateurs', en: 'Founders’ Forum' }, category: { fr: 'Billet d’événement', en: 'Event ticket' }, price: 45, currency: 'EUR' },
    { id: 'atelier-amorcage', title: { fr: 'Atelier amorçage', en: 'Seed workshop' }, category: { fr: 'Inscription à un programme', en: 'Program registration' }, price: 90, currency: 'EUR' },
  ];
  const methods = [
    { id: 'card', title: en ? 'Card' : 'Carte bancaire', detail: 'Visa · Mastercard' },
    { id: 'paypal', title: 'PayPal' },
    { id: 'orange', title: 'Orange Money' },
    { id: 'mtn', title: 'MTN MoMo' },
    { id: 'wave', title: 'Wave' },
  ];
  const aliases = { 'founders-forum': 'forum-fondateurs', 'sillage-lab': 'atelier-amorcage', 'seed-workshop': 'atelier-amorcage' };
  const form = byId('checkout-form');
  const result = byId('result');
  const scenario = byId('scenario');
  const submitButton = byId('submit-payment');
  const refundButton = byId('refund-payment');
  const receiptButton = byId('download-receipt');
  const languageLink = byId('language');
  let transaction = null;

  function localize(value) {
    if (typeof value === 'string') return value;
    return value?.[lang] || value?.fr || value?.en || '';
  }

  function money(amount, currency) {
    return new Intl.NumberFormat(en ? 'en-IE' : 'fr-FR', { style: 'currency', currency }).format(amount);
  }

  function getPrice(value) {
    if (typeof value === 'string' && value.trim()) value = Number(value.replace(',', '.'));
    return Number.isFinite(value) && value >= 0 ? value : null;
  }

  function loadOffers() {
    const records = window.SILLAGE_CONTENT?.offers;
    const base = (Array.isArray(records) ? records : sampleOffers)
      .filter((record) => record?.id && localize(record.title) && getPrice(record.price) !== null);
    const allOffers = base.length ? base : sampleOffers;
    let edits = {};
    try { edits = JSON.parse(localStorage.getItem(cmsKey) || '{}')?.offers || {}; } catch { /* use sample offers */ }
    const byKey = new Map(allOffers.map((item) => [item.id, item]));
    for (const [id, entry] of Object.entries(edits)) {
      if (!entry || typeof entry !== 'object') continue;
      const current = entry.status === 'published' || (entry.status === 'scheduled' && Date.parse(entry.publishAt) <= Date.now());
      const live = current ? entry : entry.live;
      if (!live || typeof live !== 'object') continue;
      const item = byKey.get(id);
      const title = localize(live) || localize(item?.title);
      const price = getPrice(live.fields?.price) ?? getPrice(item?.price);
      if (title && price !== null) byKey.set(id, { ...item, id, title, price });
    }
    return [...byKey.values()].map((item) => ({
      id: item.id,
      title: localize(item.title),
      detail: localize(item.category),
      price: getPrice(item.price),
      currency: typeof item.currency === 'string' && /^[A-Z]{3}$/.test(item.currency) ? item.currency : 'EUR',
    }));
  }

  const offers = loadOffers();
  const requested = query.get('offer');
  const requestedId = Object.hasOwn(aliases, requested) ? aliases[requested] : requested;
  const initialOffer = offers.find((offer) => offer.id === requestedId) || offers[0];

  function makeChoice(name, item, selected, price) {
    const label = document.createElement('label');
    label.className = 'choice';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = name;
    input.value = item.id;
    input.checked = selected;

    const title = document.createElement('span');
    title.className = 'choice-name';
    title.textContent = item.title;
    if (item.detail) {
      const detail = document.createElement('small');
      detail.textContent = item.detail;
      title.append(detail);
    }
    label.append(input, title);
    if (price) {
      const amount = document.createElement('span');
      amount.className = 'choice-price';
      amount.textContent = price;
      label.append(amount);
    }
    return label;
  }

  function selection() {
    return {
      offer: offers.find((offer) => offer.id === form.elements.offer.value),
      method: methods.find((method) => method.id === form.elements.method.value),
    };
  }

  function updateSummary() {
    const { offer, method } = selection();
    byId('summary-offer').textContent = offer.title;
    byId('summary-method').textContent = method.title;
    byId('summary-total').textContent = money(offer.price, offer.currency);
    for (const input of form.querySelectorAll('input[type="radio"]')) {
      input.parentElement.classList.toggle('is-selected', input.checked);
    }
    const translated = new URLSearchParams({ lang: en ? 'fr' : 'en', offer: offer.id });
    languageLink.href = `?${translated}`;
  }

  function setLocked(locked) {
    for (const fieldset of form.querySelectorAll('fieldset')) fieldset.disabled = locked;
    scenario.disabled = locked;
    submitButton.disabled = locked;
  }

  function saveTransaction(entry) {
    try {
      const history = JSON.parse(localStorage.getItem(paymentKey) || '[]');
      if (!Array.isArray(history)) return false;
      const index = history.findIndex((item) => item?.id === entry.id);
      if (index >= 0) history[index] = entry;
      else history.push(entry);
      localStorage.setItem(paymentKey, JSON.stringify(history));
      return true;
    } catch { return false; }
  }

  function showResult(saved) {
    const heading = byId('result-title');
    heading.textContent = copy[transaction.status];
    byId('result-detail').textContent = copy[`${transaction.status}Detail`];
    byId('result-reference').textContent = `${copy.reference} · ${transaction.id}`;
    refundButton.hidden = transaction.status !== 'approved';
    receiptButton.hidden = transaction.status === 'declined';
    byId('storage-note').textContent = copy.storageNote;
    byId('storage-note').hidden = saved;
    result.hidden = false;
    heading.focus();
  }

  function startPayment(event) {
    event.preventDefault();
    if (transaction) return;
    const { offer, method } = selection();
    const id = globalThis.crypto?.randomUUID?.().slice(0, 12) || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    transaction = {
      id: `SC-${id.toUpperCase()}`,
      offerId: offer.id,
      offerName: offer.title,
      method: method.title,
      amount: offer.price,
      currency: offer.currency,
      status: scenario.value === 'declined' ? 'declined' : 'approved',
      createdAt: new Date().toISOString(),
    };
    setLocked(true);
    showResult(saveTransaction(transaction));
  }

  function downloadReceipt() {
    if (!transaction || transaction.status === 'declined') return;
    const dateTime = new Intl.DateTimeFormat(en ? 'en-IE' : 'fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
    const lines = [
      copy.receiptTitle, copy.receiptNote, '',
      `${copy.reference} · ${transaction.id}`,
      `${copy.date} · ${dateTime.format(new Date(transaction.createdAt))}`,
      `${copy.offer} · ${transaction.offerName}`,
      `${copy.method} · ${transaction.method}`,
      `${copy.total} · ${money(transaction.amount, transaction.currency)}`,
      copy[transaction.status],
    ];
    if (transaction.refundedAt) lines.push(`${copy.refundedOn} · ${dateTime.format(new Date(transaction.refundedAt))}`);
    const url = URL.createObjectURL(new Blob(['\uFEFF', lines.join('\r\n'), '\r\n'], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${en ? 'receipt' : 'recu'}-${transaction.id}.txt`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  document.documentElement.lang = lang;
  document.title = copy.title;
  for (const item of document.querySelectorAll('[data-copy]')) item.textContent = copy[item.dataset.copy];
  for (const item of document.querySelectorAll('[data-label]')) item.setAttribute('aria-label', copy[item.dataset.label]);
  for (const item of document.querySelectorAll('[data-home]')) item.href = `index.html?lang=${lang}`;
  languageLink.lang = en ? 'fr' : 'en';
  languageLink.hreflang = languageLink.lang;
  languageLink.textContent = languageLink.lang.toUpperCase();
  languageLink.setAttribute('aria-label', en ? 'Version française' : 'English version');
  byId('offer-list').append(...offers.map((offer) => makeChoice('offer', offer, offer === initialOffer, money(offer.price, offer.currency))));
  byId('method-list').append(...methods.map((method, index) => makeChoice('method', method, index === 0)));
  updateSummary();
  setLocked(false);

  form.addEventListener('change', updateSummary);
  form.addEventListener('submit', startPayment);
  receiptButton.addEventListener('click', downloadReceipt);
  refundButton.addEventListener('click', () => {
    if (transaction?.status !== 'approved') return;
    transaction = { ...transaction, status: 'refunded', refundedAt: new Date().toISOString() };
    showResult(saveTransaction(transaction));
  });
  byId('new-payment').addEventListener('click', () => {
    transaction = null;
    result.hidden = true;
    setLocked(false);
    scenario.focus();
  });
})();

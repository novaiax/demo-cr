(() => {
  'use strict';
  const content = window.SILLAGE_CONTENT || {};
  const root = document.querySelector('#main');
  const dialog = document.querySelector('#search-dialog');
  const searchTrigger = () => document.querySelector('[data-search]');
  const params = new URLSearchParams(location.search);
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const scrollTargets = '.section > .wrap > :not(.tile-grid, .listing, .journal-grid), .tile-grid > *, .listing > *, .office-grid > *, .journal-grid .story, .feature-story img';
  const scrollObserver = typeof window.IntersectionObserver === 'function'
    ? new IntersectionObserver((entries, observer) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          observer.unobserve(target);
          const reveal = () => {
            if (motion.matches && target.isConnected) target.classList.add('scroll-arrival');
          };
          if (target instanceof HTMLImageElement && !target.complete) {
            target.addEventListener('load', reveal, { once: true });
          } else {
            reveal();
          }
        }
      }, { rootMargin: '0px 0px 4px' })
    : null;
  let lang = params.get('lang') === 'en' ? 'en' : 'fr';

  const pages = {
    these: ['Thèse', 'Thesis'], portefeuille: ['Portefeuille', 'Portfolio'], equipe: ['Équipe', 'Team'],
    actualites: ['Actualités', 'News'], programmes: ['Programmes', 'Programs'], podcast: ['Podcast', 'Podcast'],
    partenaires: ['Partenaires', 'Partners'], contact: ['Contact', 'Contact'], carrieres: ['Carrières', 'Careers'],
    mentions: ['Mentions et confidentialité', 'Legal and privacy']
  };
  const collections = { portefeuille: 'companies', equipe: 'people', actualites: 'articles', programmes: 'programs', podcast: 'episodes', partenaires: 'partners', carrieres: 'jobs' };
  const fieldLabels = { sector: ['Secteur', 'Sector'], region: ['Région', 'Region'], stage: ['Stade', 'Stage'], status: ['Statut', 'Status'], city: ['Ville', 'City'], expertise: ['Expertise', 'Expertise'], category: ['Catégorie', 'Category'], season: ['Saison', 'Season'] };
  const tileColors = [
    ['#dbe6ca', '#234639'], ['#e8d5be', '#5b3a23'], ['#d2ded0', '#2f4d36'],
    ['#e2dce7', '#4d3e61'], ['#f0d7c6', '#683728'], ['#dce4d1', '#3a5036']
  ];
  const arrow = '<span class="arrow" aria-hidden="true">↗</span>';

  const tr = (fr, en) => lang === 'en' ? en : fr;
  const local = value => value && typeof value === 'object' ? value[lang] || value.fr || '' : value ?? '';
  const label = key => tr(...pages[key]);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
  const name = item => local(item.name ?? item.title ?? item.city);
  const title = item => escape(name(item));
  const displayName = item => `<span class="display-name">${title(item)}</span>`;
  const port = (page = '', id = '') => '#/' + [page, id].filter(Boolean).map(encodeURIComponent).join('/');
  const checkout = offer => `checkout.html?${new URLSearchParams({ lang, ...(offer ? { offer } : {}) })}`;
  const date = value => value ? new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {dateStyle:'long', timeZone:'UTC'}).format(new Date(value + 'T12:00:00Z')) : '';
  const normalize = value => String(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const matches = (item, query) => normalize([name(item), local(item.summary), ...Object.keys(fieldLabels).map(key => local(item[key]))].join(' ')).includes(normalize(query));
  const readStore = (key, fallback = {}) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  };
  const saveStore = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  };

  function catalog(key) {
    const overlays = readStore('sillage-cms-v1')?.[key] || {};
    return (content[key] || []).map(item => {
      const entry = overlays[item.id];
      if (!entry) return item;
      const published = entry.status === 'published' || (entry.status === 'scheduled' && entry.publishAt && Date.parse(entry.publishAt) <= Date.now());
      const current = published ? entry : entry.live;
      if (!current) return item;
      const displayTitle = item.name === undefined ? 'title' : 'name';
      return { ...item, ...current.fields, [displayTitle]: { fr: current.fr || item[displayTitle]?.fr || item[displayTitle], en: current.en || item[displayTitle]?.en || item[displayTitle] } };
    });
  }

  const find = (key, id) => catalog(key).find(item => item.id === id);
  const route = () => /^#\//.test(location.hash) ? location.hash.slice(2).split('/').map(segment => {
    try { return decodeURIComponent(segment); } catch { return ''; }
  }) : [''];
  const link = (href, copy, css = 'inline-link') => `<a class="${css}" href="${escape(href)}">${escape(copy)} ${arrow}</a>`;
  const brand = () => `<a class="brand" href="#/" aria-label="Sillage Capital · ${tr('Accueil','Home')}"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span><span class="brand-main">Sillage</span><span class="brand-sub">CAPITAL</span></span></a>`;
  const nav = (key, page) => `<a href="${port(key)}"${page === key ? ' aria-current="page"' : ''}>${label(key)}</a>`;
  const sections = (page, heading, text = '', back = '') => `<section class="page-intro"><div class="wrap">${back ? link(port(page), back) : ''}<h1${back ? ' class="display-name"' : ''}>${escape(heading)}</h1>${text ? `<p>${escape(text)}</p>` : ''}</div></section>`;
  const block = (html, classes = '') => `<section class="section ${classes}"><div class="wrap">${html}</div></section>`;
  const bodyCopy = item => String(local(item.body)).split(/\n\n+/).filter(Boolean).map(paragraph => `<p>${escape(paragraph)}</p>`).join('');
  const heading = (copy, action = '') => `<div class="section-heading"><h2>${escape(copy)}</h2>${action}</div>`;

  function layout(page) {
    document.querySelector('.skip').textContent = tr('Aller au contenu', 'Skip to content');
    document.querySelector('#site-header').className = 'site-header';
    document.querySelector('#site-header').innerHTML = `<div class="wrap header-inner">${brand()}<nav class="nav-links" id="nav-links" aria-label="${tr('Navigation principale','Main navigation')}">
      ${['these','portefeuille','equipe','actualites','programmes'].map(key => nav(key, page)).join('')}
      <details class="nav-more"><summary>${tr('Plus','More')} <span aria-hidden="true">⌄</span></summary><div class="nav-pop">${['podcast','partenaires','carrieres','contact'].map(key => nav(key, page)).join('')}</div></details>
    </nav><div class="header-actions">
      <button type="button" class="icon-button" data-search aria-label="${tr('Rechercher','Search')}"><span class="glass" aria-hidden="true"></span></button>
      <a class="lang" href="?lang=${tr('en','fr')}${escape(location.hash || '#/')}" lang="${tr('en','fr')}" aria-label="${tr('English','Français')}">${tr('EN','FR')}</a>
      ${link(port('contact'), tr('Parlons de votre projet','Tell us about your project'), 'button button-light header-cta')}
      <button type="button" class="mobile-toggle" aria-controls="nav-links" aria-expanded="false">${tr('Menu','Menu')}</button>
    </div></div>`;
    document.querySelector('#site-footer').className = 'footer';
    document.querySelector('#site-footer').innerHTML = `<div class="wrap">
      <div class="footer-grid"><div>${brand()}<p>${tr('Capital-risque d’amorçage. Europe et Afrique de l’Ouest.','Early-stage venture capital. Europe and West Africa.')}</p></div>
      <div><h2>${tr('Le fonds','The firm')}</h2>${['these','portefeuille','equipe','partenaires'].map(key => nav(key, page)).join('')}</div>
      <div><h2>${tr('À découvrir','Explore')}</h2>${['actualites','podcast','programmes','carrieres'].map(key => nav(key, page)).join('')}</div>
      <div><h2>${tr('Nous joindre','Get in touch')}</h2>${nav('contact', page)}<a href="${port('contact','presse')}">${tr('Contact presse','Press enquiries')}</a>${nav('mentions', page)}<a href="admin.html">${tr('Administration démo','Demo admin')}</a></div></div>
      <div class="footer-end"><span>${tr('Sillage Capital · Société et contenus fictifs pour cette démonstration.','Sillage Capital · Fictional firm and content for this demonstration.')}</span><a href="${port('mentions','cookies')}">${tr('Préférences de confidentialité','Privacy preferences')}</a></div></div>`;
  }

  function company(item) {
    const [surface, ink] = tileColors[Math.max(0, catalog('companies').findIndex(company => company.id === item.id)) % tileColors.length];
    return `<a class="company-tile" href="${port('portefeuille', item.id)}" style="--tile-color:${surface};--tile-ink:${ink}"><div class="company-art" aria-hidden="true"><span class="tile-wordmark"><span class="company-symbol">${escape(({N:'⟋', M:'◈', T:'✳', K:'◬', S:'◒', L:'◫'})[item.symbol] || '◊')}</span>${title(item)}</span></div><div class="tile-copy"><div class="tile-name">${displayName(item)} ${arrow}</div><p>${escape(local(item.sector))} · ${escape(local(item.stage))}</p><p>${escape(local(item.summary))}</p></div></a>`;
  }

  function story(item, featured = false) {
    const articleUrl = port('actualites', item.id);
    return `<a href="${articleUrl}" class="${featured ? 'feature-story' : 'story'}">${featured ? '<img src="assets/terrain.webp" width="1000" height="667" loading="lazy" decoding="async" alt="">' : ''}<p class="kicker">${escape(local(item.category))} · ${escape(date(item.date))}</p><h3>${displayName(item)} ${arrow}</h3>${featured ? `<p>${escape(local(item.summary))}</p>` : ''}</a>`;
  }

  function home() {
    const firms = catalog('companies').slice(0, 3);
    const stories = catalog('articles');
    return `<section class="hero"><div class="wrap hero-inner"><div class="hero-copy"><p class="kicker">${tr('Capital-risque d’amorçage','Early-stage venture capital')}</p>
      <h1>${tr('Le capital des<br>premiers pas.', 'Capital for<br>the early days.')}</h1>
      <p>${tr('De Paris à Cotonou, nous investissons aux côtés des fondateurs qui développent des solutions pour les entreprises et les territoires où elles opèrent.', 'From Paris to Cotonou, we back founders building solutions for businesses and the places they operate.')}</p>
      ${link(port('these'), tr('Découvrir notre thèse', 'Explore our thesis'), 'button button-light')}
      </div><figure class="hero-image"><img src="assets/hero.webp" alt="" width="1400" height="1040" fetchpriority="high"><figcaption class="hero-location kicker">${tr('Vue d’atelier · Illustration','Studio view · Illustration')}</figcaption></figure></div></section>
      <div class="context-band"><div class="wrap context-inner"><p><span class="context-dot" aria-hidden="true"></span>${tr('Paris · Cotonou','Paris · Cotonou')}</p><p>${tr('Europe & Afrique de l’Ouest','Europe & West Africa')}</p><p>${tr('Du pré-amorçage à la série A','Pre-seed to Series A')}</p></div></div>
      ${block(`<div class="section-heading"><div><p class="kicker">${tr('Derniers investissements','Latest investments')}</p><h2>${tr('Les entreprises que nous accompagnons','The companies we back')}</h2></div>${link(port('portefeuille'), tr('Tout le portefeuille','View portfolio'))}</div><div class="tile-grid">${firms.map(company).join('')}</div>`, 'section-tight')}
      ${stories.length ? block(`${heading(tr('Le journal','The journal'), link(port('actualites'), tr('Toutes les actualités','All news')))}<div class="journal-grid">${story(stories[0], true)}<div>${stories.slice(1,3).map(item => story(item)).join('')}${link(port('podcast'), tr('Écouter le podcast','Listen to the podcast'))}</div></div>`, 'section-tight') : ''}
      ${block(`<div class="thesis-grid"><div><p class="kicker">${tr('Votre projet','Your project')}</p><h2>${tr('Quel est votre projet ?', 'What are you building?')}</h2></div><div><p>${tr('Présentez-nous votre équipe et le problème que vous cherchez à résoudre. Vous pouvez nous écrire dès le premier prototype.','Tell us about your team and the problem you want to solve. You can get in touch from your first prototype.')}</p>${link(port('contact'), tr('Présenter votre projet','Tell us about your project'))}</div></div>`, 'ink-section')}
      ${newsletter()}`;
  }

  function newsletter() {
    return block(`<div class="thesis-grid"><div><h2>${tr('Recevoir les nouvelles du fonds','Get news from the firm')}</h2></div><form data-demo-form>
      <label class="field" for="newsletter-email">${tr('Votre e-mail','Your email')}</label><div class="form-line"><input id="newsletter-email" name="email" type="email" autocomplete="email" required><button class="button">${tr('S’inscrire','Subscribe')}</button></div>
      <label class="check"><input type="checkbox" required> ${tr('J’accepte de tester l’inscription à la newsletter.','I agree to test the newsletter sign-up.')}</label>
      <p class="muted">${tr('Inscription simulée dans cette démo.','Sign-up is simulated in this demo.')}</p><p class="form-status" role="status"></p></form></div>`, 'section-tight newsletter');
  }

  function thesis() {
    return sections('these', tr('Notre thèse d’investissement','Our investment thesis'), tr('Nous investissons tôt dans des équipes qui connaissent le terrain sur lequel elles construisent.','We invest early in teams who know the ground they are building on.'))
      + block(`<div class="reading stack"><h2>${tr('Les projets que nous regardons','What we look for')}</h2>
      <p>${tr('Nous étudions des projets du pré-amorçage à la série A, en Europe et en Afrique de l’Ouest. Nous nous intéressons aux logiciels pour les entreprises, à la logistique, à la finance et aux outils qui améliorent l’usage de l’énergie et de l’eau.','We look at companies from pre-seed to Series A in Europe and West Africa. Our interests include business software, logistics, financial technology and tools that improve the use of energy and water.')}</p>
      <h3>${tr('Les premiers usages','Early traction')}</h3><p>${tr('Un premier client ou un prototype déjà testé nous aide à comprendre comment votre solution s’inscrit dans le travail quotidien de ses utilisateurs.','A first customer or a tested prototype helps us see how your solution fits into your users’ everyday work.')}</p>
      <h3>${tr('Le travail avec les fondateurs','Working with founders')}</h3><p>${tr('Selon le projet, nous pouvons travailler ensemble sur les premiers recrutements, le passage du pilote au contrat ou l’ouverture d’un nouveau marché.','Depending on the company, we can work together on early hiring, turning pilots into contracts or entering a new market.')}</p>
      <div class="action-row">${link(port('contact'), tr('Présenter votre projet','Tell us about your project'), 'button')}${link(port('portefeuille'), label('portefeuille'))}</div></div>`);
  }

  function person(item) {
    const initials = name(item).trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('');
    return `<a class="person-card" href="${port('equipe', item.id)}"><div class="person-art" aria-hidden="true">${escape(initials)}</div><h3>${displayName(item)} ${arrow}</h3><p>${escape(local(item.role))} · ${escape(item.city)}</p><p class="muted">${escape(local(item.expertise))}</p></a>`;
  }

  function resultCount(count) {
    return lang === 'fr' ? `${count} résultat${count === 1 ? '' : 's'}` : `${count} result${count === 1 ? '' : 's'}`;
  }

  function observeScrollContent(container = root) {
    if (!motion.matches || !scrollObserver) return;
    const viewportBottom = document.documentElement.clientHeight + 8;
    const belowViewport = Array.from(container.querySelectorAll(scrollTargets))
      .filter(element => element.getBoundingClientRect().top > viewportBottom);
    for (const element of belowViewport) scrollObserver.observe(element);
  }

  function directory(page, fields, intro, template, gridClass = 'tile-grid') {
    const records = catalog(collections[page]);
    const options = field => [...new Set(records.map(item => local(item[field])))].filter(Boolean).sort((a,b) => String(a).localeCompare(String(b), lang, { numeric: true }));
    const filter = field => `<label class="field">${tr(...fieldLabels[field])}<select name="${field}"><option value="">${tr('Tous les choix','All options')}</option>${options(field).map(value => `<option>${escape(value)}</option>`).join('')}</select></label>`;
    const rows = `<form class="filters" data-directory style="--filter-count:${fields.length}"><label class="field">${tr('Rechercher', 'Search')}<input name="q" type="search" placeholder="${tr('Nom ou mot-clé','Name or keyword')}" autocomplete="off"></label>${fields.map(filter).join('')}</form><div class="filter-summary"><p role="status" id="result-count">${resultCount(records.length)}</p><button class="text-button" type="button" data-reset>${tr('Effacer les filtres','Clear filters')}</button></div><div class="${gridClass}" id="directory-results">${records.map(template).join('')}</div>`;
    return { html: sections(page, label(page), intro) + block(rows, 'section-tight'), init: () => {
      const form = root.querySelector('[data-directory]');
      const results = root.querySelector('#directory-results');
      const refresh = () => {
        const values = new FormData(form);
        const result = records.filter(record => matches(record, values.get('q')) && fields.every(field => !values.get(field) || String(local(record[field])) === values.get(field)));
        root.querySelector('#result-count').textContent = resultCount(result.length);
        for (const card of results.children) scrollObserver?.unobserve(card);
        results.innerHTML = result.length ? result.map(template).join('') : `<p class="empty">${tr('Aucun résultat. Essayez un autre mot-clé ou effacez les filtres.','No results. Try another word or clear the filters.')}</p>`;
        observeScrollContent(results);
      };
      form.addEventListener('input', refresh);
      form.addEventListener('submit', event => { event.preventDefault(); refresh(); });
      root.querySelector('[data-reset]').addEventListener('click', () => { form.reset(); refresh(); form.elements.q.focus(); });
    }};
  }

  function standardCard(page, item) {
    const meta = local(item.category) || item.city || (item.deadline ? date(item.deadline) : '');
    return `<article class="listing-card">${meta ? `<p class="kicker muted">${escape(meta)}</p>` : ''}<h3>${displayName(item)}</h3><p>${escape(local(item.summary))}</p>${link(port(page, item.id), tr('Voir la fiche','View details'))}</article>`;
  }

  function episode(item) {
    return `<article class="listing-card"><p class="kicker muted">${tr('Saison','Season')} ${item.season} · ${tr('Épisode','Episode')} ${item.number}</p><h3>${displayName(item)}</h3><p>${escape(local(item.summary))}</p><audio controls preload="none" src="assets/${escape(item.id)}-${lang}.wav" aria-label="${tr('Écouter l’extrait','Listen to the excerpt')} · ${title(item)}"></audio><details><summary class="details-summary">${tr('Transcription de l’extrait','Excerpt transcript')}</summary><p>${escape(local(item.script))}</p></details>${link(port('podcast', item.id), tr('Voir l’épisode','View episode'))}</article>`;
  }

  function form(kind, item = '') {
    const subject = kind === 'presse' ? tr('Demande presse','Press enquiry') : kind === 'programmes' ? tr('Candidature','Application') : kind === 'partenaires' ? tr('Devenir partenaire','Become a partner') : kind === 'carrieres' ? tr('Postuler','Apply') : tr('Présenter votre projet','Tell us about your project');
    const customField = kind === 'programmes' || kind === 'partenaires' || kind === 'contact';
    return `<form class="form-box stack" data-demo-form><h2>${escape(subject)}</h2>${item ? `<p>${escape(item)}</p>` : ''}
      <p class="muted">${tr('Démo. Vous pouvez tester avec des coordonnées fictives.','Demo. Use fictional contact details to try it out.')}</p>
      <div class="form-grid">
      <label class="field">${tr('Nom complet','Full name')} *<input name="name" autocomplete="name" required></label>
      <label class="field">${tr('E-mail','Email')} *<input name="email" type="email" autocomplete="email" required></label>
      ${customField ? `<label class="field form-full">${tr('Entreprise ou organisation','Company or organisation')}<input name="organisation" autocomplete="organization"></label>` : ''}
      <label class="field form-full">${tr('Votre message','Your message')} *<textarea name="message" minlength="5" maxlength="4000" required></textarea></label>
      <div hidden><label>Fax <input name="fax" tabindex="-1" autocomplete="off"></label></div>
      <label class="check form-full"><input name="consent" type="checkbox" required>${tr('J’accepte l’utilisation de ces données fictives pour tester le formulaire.','I agree to use this fictional information to test the form.')} *</label>
      <div class="action-row form-full"><button type="submit" class="button">${tr('Envoyer la demande de test','Send test enquiry')} ${arrow}</button></div>
      <p class="form-status form-full" role="status"></p></div></form>`;
  }

  function contact(id) {
    return sections('contact', id === 'presse' ? tr('Contact presse','Press enquiries') : tr('Parlons de votre projet','Tell us about your project'), tr('Présentez-nous votre équipe, ce que vous développez et le stade de votre projet.','Tell us about your team, what you are building and your stage.')) +
      block(`<div class="thesis-grid">${form(id === 'presse' ? 'presse' : 'contact')}<div class="stack"><h2>${tr('Nos bureaux','Our offices')}</h2><div class="office-grid">${catalog('offices').map(office => `<article class="office-card"><span class="marker" aria-hidden="true"></span><h3 class="display-name">${escape(office.city)}</h3><p>${escape(local(office.region))}</p>${link(`https://www.openstreetmap.org/?mlat=${office.coordinates.lat}&mlon=${office.coordinates.lng}#map=12/${office.coordinates.lat}/${office.coordinates.lng}`, tr('Carte de la ville','City map'))}</article>`).join('')}</div><p class="muted">${tr('Les cartes donnent un repère par ville. Les adresses de bureau restent à confirmer.','Maps show the city centres. Office addresses are to be confirmed.')}</p>${id === 'presse' ? link(port('contact'), tr('Contact général','General enquiries')) : link(port('contact','presse'), tr('Contact presse','Press enquiries'))}</div></div>`, 'section-tight');
  }

  function legal() {
    return sections('mentions', label('mentions')) + block(`<div class="reading stack">
      <h2>${tr('À propos de la démonstration','About the demonstration')}</h2><p>${tr('Sillage Capital est un nom fictif. Les personnes, entreprises, partenaires, offres et visuels servent à illustrer l’interface. Les informations présentées ne constituent ni une offre d’investissement ni un conseil financier.','Sillage Capital is a fictional name. The people, companies, partners, offers and visuals illustrate the interface. This information does not constitute an investment offer or financial advice.')}</p>
      <h3>${tr('Confidentialité','Privacy')}</h3><p>${tr('Les formulaires et paiements de démonstration ne transmettent aucune donnée. Les scénarios de paiement et les modifications de l’administration peuvent être conservés dans le stockage local du navigateur. Les cartes de ville et les liens partenaires ouvrent des sites externes.','Demo forms and payments do not transmit data. Payment scenarios and admin changes may be kept in your browser’s local storage. City maps and partner links open external websites.')}</p>
      <h3>${tr('Préférences d’audience','Audience measurement preferences')}</h3><p>${tr('Cette démo ne charge aucun outil de mesure. Ce réglage illustre le choix qui serait proposé sur le site en production.','This demo does not load an analytics tool. This setting illustrates the choice that would be offered on the live site.')}</p>
      <form class="form-box stack" data-privacy><label class="check"><input type="checkbox" name="audience"${readStore('sillage-privacy', false) === true ? ' checked' : ''}>${tr('Autoriser la mesure d’audience (simulation)','Allow audience measurement (simulation)')}</label><div><button class="button">${tr('Enregistrer mon choix','Save my choice')}</button></div><p class="form-status" role="status"></p></form></div>`, 'section-tight');
  }

  function detail(page, item) {
    let extra = '';
    if (page === 'portefeuille') {
      const investor = find('people', item.person);
      const articles = catalog('articles').filter(article => article.company === item.id);
      extra = `<p>${['sector','region','stage','status'].map(field => escape(local(item[field]))).join(' · ')}</p>${investor ? link(port('equipe', investor.id), `${tr('Membre référent','Investment lead')} · ${name(investor)}`) : ''}${articles.map(article => link(port('actualites', article.id), name(article))).join('')}`;
    }
    if (page === 'equipe') {
      extra = `<p>${escape(local(item.role))} · ${escape(item.city)} · ${escape(local(item.expertise))}</p><h2>${tr('Investissements suivis','Investments') }</h2><div class="tile-grid">${catalog('companies').filter(companyItem => companyItem.person === item.id).map(company).join('')}</div>`;
    }
    if (page === 'actualites') {
      const author = find('people', item.author);
      const firm = find('companies', item.company);
      extra = `<p>${escape(local(item.category))} · ${escape(date(item.date))}</p>${author ? link(port('equipe', author.id), `${tr('Par','By')} ${name(author)}`) : ''}${firm ? link(port('portefeuille', firm.id), `${tr('Découvrir','Explore')} ${name(firm)}`) : ''}<div><button class="button button-outline" data-share>${tr('Copier le lien','Copy link')}</button><p class="form-status" role="status"></p><input data-share-url type="url" aria-label="${tr('Lien à copier','Link to copy')}" readonly hidden></div>`;
    }
    if (page === 'programmes') {
      extra = `${item.offer ? `<div>${link(checkout(item.offer), tr('Accéder à la réservation','Go to booking'), 'button button-outline')}</div>` : ''}${form(page, name(item))}`;
    }
    if (page === 'podcast') extra = `<div class="listing-card"><audio controls preload="none" src="assets/${escape(item.id)}-${lang}.wav" aria-label="${tr('Écouter l’extrait','Listen to the excerpt')}"></audio><details><summary class="details-summary">${tr('Transcription de l’extrait','Excerpt transcript')}</summary><p>${escape(local(item.script))}</p></details></div>`;
    if (page === 'partenaires') extra = `${item.url ? link(item.url, tr('Site d’exemple du partenaire','Example partner site')) : ''}${form(page, name(item))}`;
    if (page === 'carrieres') extra = form(page, name(item));
    return sections(page, name(item), local(item.summary), label(page)) + block(`<div class="${page === 'equipe' ? '' : 'reading'} stack">${bodyCopy(item)}${extra}</div>`, 'section-tight');
  }

  function pageContent(page, id) {
    if (!page) return home();
    if (page === 'these') return thesis();
    if (page === 'contact') return contact(id);
    if (page === 'mentions') return legal();
    if (id && collections[page]) {
      const item = find(collections[page], id);
      if (item) return detail(page, item);
    }
    if (id || !collections[page]) return sections('', tr('Page introuvable','Page not found')) + block(link(port(), tr('Revenir à l’accueil','Back to home'), 'button'));
    if (page === 'portefeuille') return directory(page, ['sector','region','stage','status'], tr('Explorez les entreprises par secteur, région, stade ou statut.','Explore companies by sector, geography, stage or status.'), company);
    if (page === 'equipe') return directory(page, ['city','expertise'], tr('Rencontrez les personnes qui suivent nos investissements de Paris à Cotonou.','Meet the people behind our investments from Paris to Cotonou.'), person);
    if (page === 'actualites') return directory(page, ['category'], tr('Annonces d’investissement et notes prises sur le terrain.','Investment announcements and notes from the field.'), item => story(item), 'listing');
    if (page === 'podcast') return directory(page, ['season'], tr('Des conversations sur les premiers clients et le développement d’une entreprise. Écoutez des extraits de démonstration.','Conversations about first customers and building companies. Listen to demo excerpts.'), episode, 'listing');
    if (page === 'programmes') return sections(page, label(page), tr('Ateliers et rencontres pour les équipes qui en sont aux premières étapes.','Workshops and events for teams in the early stages.')) +
      block(`<div class="tile-grid">${catalog('programs').map(item => standardCard(page, item)).join('')}</div><div class="section-tight">${link(checkout(), tr('Voir les offres et billets','Browse tickets and offers'))}</div>`, 'section-tight');
    if (page === 'partenaires') {
      const listing = directory(page, ['category'], tr('Les organisations avec lesquelles nous imaginons des ateliers et des rencontres.','Organisations we work with on workshops and events.'), item => standardCard(page, item));
      return { ...listing, html: listing.html + block('<div class="reading">' + form(page) + '</div>', 'section-tight') };
    }
    return sections(page, label(page), tr('Découvrez les postes proposés dans cette démonstration.','Explore the roles shown in this demonstration.')) + block(`<div class="tile-grid">${catalog('jobs').map(item => standardCard(page, item)).join('')}</div>`, 'section-tight');
  }

  function searchPage() {
    dialog.innerHTML = `<div class="search-head"><h2 id="search-title">${tr('Rechercher','Search')}</h2><button class="text-button" type="button" data-close>${tr('Fermer','Close')}</button></div><form><label class="field">${tr('Nom ou mot-clé','Name or keyword')}<input type="search" name="search" autocomplete="off" autofocus></label></form><p class="muted" role="status"></p><div class="search-results"></div>`;
    const input = dialog.querySelector('input');
    const status = dialog.querySelector('[role="status"]');
    const results = dialog.querySelector('.search-results');
    const update = () => {
      const q = input.value.trim();
      const found = q ? Object.entries(collections).flatMap(([page, key]) => catalog(key).filter(item => matches(item, q)).map(item => [page, item])) : [];
      status.textContent = q ? resultCount(found.length) : tr('Cherchez une entreprise, une personne ou une actualité.','Find a company, a person or a news article.');
      results.innerHTML = found.slice(0, 20).map(([page,item]) => `<a href="${port(page,item.id)}">${displayName(item)} <span class="kicker">${label(page)}</span></a>`).join('');
    };
    dialog.querySelector('form').addEventListener('submit', event => { event.preventDefault(); update(); });
    input.addEventListener('input', update);
    update();
    dialog.returnValue = '';
    dialog.showModal();
  }

  function render(focus = false) {
    scrollObserver?.disconnect();
    const [page, id] = route();
    document.documentElement.lang = lang;
    layout(page);
    const view = pageContent(page, id);
    root.innerHTML = typeof view === 'string' ? view : view.html;
    if (typeof view !== 'string') view.init();
    const heading = root.querySelector('h1')?.textContent;
    document.title = page && heading ? `${heading} · Sillage Capital` : 'Sillage Capital';
    if (focus) {
      root.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      root.getAnimations?.().forEach(animation => animation.cancel());
      if (motion.matches && typeof root.animate === 'function') {
        root.animate(
          [{ opacity: .46, transform: 'translateY(-13px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 230, easing: 'cubic-bezier(.22, 1, .36, 1)' }
        );
      }
    }
    observeScrollContent();
  }

  document.addEventListener('click', async event => {
    const target = event.target.closest('button, a');
    if (!target) return;
    if (target.closest('.skip')) {
      event.preventDefault();
      root.focus();
    }
    if (target.matches('[data-search]')) searchPage();
    if (target.matches('[data-close]')) dialog.close();
    if (dialog.contains(target) && target.matches('a')) dialog.close('navigate');
    if (target.matches('.mobile-toggle')) {
      const open = target.getAttribute('aria-expanded') === 'true';
      target.setAttribute('aria-expanded', String(!open));
      document.querySelector('.nav-links').classList.toggle('is-open', !open);
    }
    if (target.matches('[data-share]')) {
      const status = target.parentElement.querySelector('[role="status"]');
      try {
        await navigator.clipboard.writeText(location.href);
        status.textContent = tr('Lien copié.','Link copied.');
      } catch {
        const field = target.parentElement.querySelector('[data-share-url]');
        field.value = location.href;
        field.hidden = false;
        field.select();
        status.textContent = tr('Sélectionnez le lien pour le copier.','Select the link to copy it.');
      }
    }
  });

  document.addEventListener('submit', event => {
    const formElement = event.target;
    if (formElement.matches('[data-demo-form]')) {
      event.preventDefault();
      if (new FormData(formElement).get('fax')) return;
      formElement.querySelector('[role="status"]').textContent = tr('Simulation terminée. Aucune donnée envoyée.', 'Simulation complete. No data was sent.');
      formElement.reset();
    }
    if (formElement.matches('[data-privacy]')) {
      event.preventDefault();
      const saved = saveStore('sillage-privacy', formElement.elements.audience.checked);
      formElement.querySelector('[role="status"]').textContent = saved ? tr('Choix enregistré dans ce navigateur.','Choice saved in this browser.') : tr('Le stockage local est indisponible.','Local storage is unavailable.');
    }
  });

  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    }
  });
  dialog.addEventListener('close', () => {
    if (dialog.returnValue !== 'navigate') searchTrigger()?.focus();
  });
  window.addEventListener('hashchange', () => render(true));
  window.addEventListener('pageshow', event => { if (event.persisted) render(); });
  render();
})();

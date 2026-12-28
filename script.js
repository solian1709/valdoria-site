// Valdoria — site (commun à toutes les pages)
document.documentElement.classList.add("js-ok");
(() => {
  // ====== RÉGLAGES ======
  // Dépôt GitHub du site (pseudo/nom) : les classements en direct y sont lus, sur la branche « donnees ».
  const DEPOT = "solian1709/valdoria-site";
  const BRANCHE = "donnees";
  // Adresse interrogée pour le statut si le plugin n'a rien envoyé récemment
  const SERVEUR = "91.197.6.176:28659";
  const RAFRAICHIR = 90; // secondes
  // ======================

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const nombre = new Intl.NumberFormat("fr-FR");
  const tete = (nom, px) => "https://mc-heads.net/avatar/" + encodeURIComponent(nom) + "/" + px;
  // tête d'une ligne de classement : chef de l'île si connu, et Steve si le nom n'est pas un pseudo (nom d'île)
  const mettreTete = (img, j, px) => {
    img.onerror = () => { img.onerror = null; img.src = tete("MHF_Steve", px); };
    img.src = tete(j.tete || j.nom, px);
  };
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tactile = matchMedia("(hover: none)").matches;

  // ---------- écran de chargement ----------
  const finChargement = () => document.body.classList.add("charge");
  if (document.readyState === "complete") finChargement(); else addEventListener("load", finChargement);
  setTimeout(finChargement, 2500);

  // ---------- en-tête, barre de progression, parallaxe ----------
  const entete = $(".entete"), progression = $(".progression"), herosTexte = $(".heros-texte");
  const surDefile = () => {
    const y = scrollY;
    entete.classList.toggle("defile", y > 30 || !$(".heros"));
    if (progression) progression.style.transform = "scaleX(" + (y / Math.max(1, document.documentElement.scrollHeight - innerHeight)) + ")";
    if (herosTexte && !reduit && y < innerHeight) {
      herosTexte.style.transform = "translateY(" + y * 0.25 + "px)";
      herosTexte.style.opacity = 1 - y / (innerHeight * 0.8);
    }
  };
  addEventListener("scroll", surDefile, { passive: true });
  surDefile();

  const menuBouton = $(".menu-bouton"), nav = $("#nav");
  menuBouton.addEventListener("click", () => {
    const ouvert = nav.classList.toggle("ouvert");
    entete.classList.toggle("menu-ouvert", ouvert);
    menuBouton.setAttribute("aria-expanded", ouvert);
  });
  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") { nav.classList.remove("ouvert"); entete.classList.remove("menu-ouvert"); }
  });

  // lien du menu actif selon la section visible (accueil)
  const liens = [...nav.querySelectorAll('a[href^="#"]')];
  if (liens.length) {
    const actif = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      liens.forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-45% 0px -50% 0px" });
    liens.forEach((a) => { const s = $(a.getAttribute("href")); if (s) actif.observe(s); });
  }

  // ---------- titres mot par mot ----------
  $$("[data-mots]").forEach((h) => {
    const morceaux = [];
    h.childNodes.forEach((n) => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach((m) => morceaux.push(m.trim() ? { t: m } : { espace: true }));
      else morceaux.push({ el: n });
    });
    h.textContent = "";
    let i = 0;
    morceaux.forEach((m) => {
      if (m.espace) { h.append(" "); return; }
      const masque = document.createElement("span"); masque.className = "mot";
      const int = document.createElement("span"); int.style.transitionDelay = (i++ * 0.07) + "s";
      if (m.el) int.append(m.el); else int.textContent = m.t;
      masque.append(int); h.append(masque);
    });
    h.classList.add("mots");
  });

  // ---------- apparition au défilement ----------
  const vus = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("vu"); vus.unobserve(e.target); }
  }), { threshold: .12 });
  const observer = () => $$(".apparait:not(.vu), .mots:not(.vu)").forEach((el) => vus.observe(el));
  observer();
  addEventListener("valdoria:nouveau", observer);

  // ---------- reflet qui suit la souris ----------
  document.addEventListener("pointermove", (e) => {
    const c = e.target.closest && e.target.closest(".carte, .panneau");
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", (e.clientX - r.left) + "px");
    c.style.setProperty("--my", (e.clientY - r.top) + "px");
  }, { passive: true });

  // ---------- braises dorées ----------
  $$(".braises").forEach((cv) => {
    if (reduit) return;
    const ctx = cv.getContext("2d");
    let w, h, parts = [];
    const nouvelle = (partout) => ({
      x: Math.random() * w, y: partout ? Math.random() * h : h + 10,
      r: Math.random() * 1.6 + .4, v: Math.random() * .35 + .12,
      d: Math.random() * Math.PI * 2, a: Math.random() * .6 + .25,
    });
    const taille = () => {
      const r = devicePixelRatio > 1 ? 1.5 : 1;
      w = cv.clientWidth; h = cv.clientHeight; cv.width = w * r; cv.height = h * r; ctx.setTransform(r, 0, 0, r, 0, 0);
      parts = Array.from({ length: Math.round(Math.min(90, w * h / 16000)) }, () => nouvelle(true));
    };
    addEventListener("resize", taille); taille();
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cv);
    const anim = (t) => {
      requestAnimationFrame(anim);
      if (!visible || document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#f1d78f"; ctx.shadowColor = "#d6b25e"; ctx.shadowBlur = 8;
      parts.forEach((p, i) => {
        p.y -= p.v; p.x += Math.sin(t / 1800 + p.d) * .25;
        if (p.y < -10) parts[i] = nouvelle(false);
        const vie = Math.min(1, p.y / (h * .35));
        ctx.globalAlpha = Math.max(0, p.a * vie * (.65 + .35 * Math.sin(t / 400 + p.d)));
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      });
    };
    requestAnimationFrame(anim);
  });

  // ---------- compteurs ----------
  const compter = (el, fin) => {
    if (reduit) { el.textContent = fin; return; }
    const debut = performance.now();
    const pas = (t) => {
      const k = Math.min((t - debut) / 1400, 1);
      el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  };
  const compteurs = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { compter(e.target, +e.target.dataset.compte); compteurs.unobserve(e.target); }
  }), { threshold: .5 });
  $$("[data-compte]").forEach((el) => compteurs.observe(el));

  // ---------- copier ----------
  const toast = $("#toast");
  $$("[data-copier]").forEach((b) => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copier); } catch { return; }
    const avant = b.textContent;
    b.textContent = "Copié !";
    b.classList.add("copie");
    toast.classList.add("visible");
    setTimeout(() => { toast.classList.remove("visible"); b.textContent = avant; b.classList.remove("copie"); }, 1600);
  }));

  // ---------- statut ----------
  const statut = $("#statut");
  const afficherStatut = (enLigne, n) => {
    const nb = $("#nb-en-ligne");
    if (nb) compter(nb, enLigne ? n : 0);
    if (!statut) return;
    const texte = statut.querySelector("span:last-child");
    statut.classList.toggle("en-ligne", enLigne);
    statut.classList.toggle("hors-ligne", !enLigne);
    texte.innerHTML = enLigne
      ? "Serveur en ligne — <strong>" + n + "</strong> joueur" + (n > 1 ? "s" : "") + " connecté" + (n > 1 ? "s" : "")
      : "Serveur hors ligne pour le moment";
  };
  const statutSecours = () => fetch("https://api.mcsrvstat.us/3/" + SERVEUR)
    .then((r) => r.json())
    .then((d) => afficherStatut(!!d.online, d.players ? d.players.online : 0))
    .catch(() => { if (statut) statut.querySelector("span:last-child").textContent = "Statut indisponible"; });

  // ---------- classements ----------
  const choix = $("#choix"), tableau = $("#tableau"), connectes = $("#connectes"), maj = $("#maj");
  let donnees = null, actif = "argent", signature = "";

  const charger = () => fetch("https://api.github.com/repos/" + DEPOT + "/contents/classements.json?ref=" + BRANCHE, {
      headers: { Accept: "application/vnd.github.raw+json" }, cache: "no-store" })
    .then((r) => { if (!r.ok) throw 0; return r.json(); })
    // GitHub limite cette lecture à 60 par heure et par connexion : ensuite, même fichier sans limite (5 min de retard au plus)
    .catch(() => fetch("https://raw.githubusercontent.com/" + DEPOT + "/" + BRANCHE + "/classements.json", { cache: "no-store" })
      .then((r) => { if (!r.ok) throw 0; return r.json(); }))
    // la copie de secours peut être plus ancienne que ce qui est déjà affiché
    .then((d) => { if (!donnees || !donnees.maj || !d.maj || d.maj >= donnees.maj) recevoir(d); })
    // coupure : on garde les classements déjà affichés
    .catch(() => { if (!donnees) recevoir({}); });

  function recevoir(d) {
    d = d || {};
    const frais = d.maj && Date.now() - new Date(d.maj).getTime() < 10 * 60 * 1000;
    if (frais && d.en_ligne) afficherStatut(true, d.en_ligne.nombre); else statutSecours();
    afficherConnectes(frais ? d.en_ligne : null);
    // ne redessine que si quelque chose a changé (pas de clignotement)
    const s = JSON.stringify(d.categories || []);
    donnees = d;
    if (s !== signature) { signature = s; afficherChoix(); afficherTableau(); }
    if (d.maj) {
      const t = new Date(d.maj);
      maj.textContent = "Mis à jour à " + t.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
        + (t.toDateString() === new Date().toDateString() ? "" : " le " + t.toLocaleDateString("fr-FR"));
    }
  }

  function afficherConnectes(el) {
    if (!el || !el.nombre) { connectes.hidden = true; return; }
    connectes.hidden = false;
    connectes.innerHTML = "";
    const tetes = document.createElement("div");
    tetes.className = "tetes";
    el.joueurs.slice(0, 12).forEach((n) => {
      const i = document.createElement("img");
      i.src = tete(n, 34); i.alt = n; i.title = n; i.loading = "lazy";
      tetes.append(i);
    });
    const t = document.createElement("span");
    t.innerHTML = "<strong>" + el.nombre + "</strong> joueur" + (el.nombre > 1 ? "s" : "") + " dans le royaume en ce moment";
    connectes.append(tetes, t);
  }

  const categories = () => ((donnees && donnees.categories) || []).filter((c) => c.joueurs && c.joueurs.length);

  function afficherChoix() {
    const cats = categories();
    if (!cats.find((c) => c.id === actif) && cats.length) actif = cats[0].id;
    choix.hidden = cats.length < 2;
    choix.innerHTML = "";
    cats.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = c.nom;
      b.setAttribute("aria-pressed", c.id === actif);
      b.addEventListener("click", () => { actif = c.id; afficherChoix(); afficherTableau(); });
      choix.append(b);
    });
  }

  function attente() {
    // podium fantôme animé en attendant les premières données
    const marches = [2, 1, 3].map((p) =>
      '<div class="marche fantome p' + p + '"><div class="ombre-tete"></div><span class="place">' + p + '</span><span class="barre-f"></span><span class="barre-f courte"></span></div>').join("");
    tableau.innerHTML = '<div class="podium">' + marches + '</div><p class="vide-texte">Les premiers classements arrivent dès l\'ouverture du royaume.<br>À toi de prendre la première place.</p>';
  }

  // points boutique versés chaque mois au top 3 des votes (plugin : vote.top-mois)
  const GAINS_VOTES = [1000, 750, 500];

  function afficherTableau() {
    const c = categories().find((x) => x.id === actif);
    if (!c) { attente(); return; }
    const val = (j) => nombre.format(j.valeur) + (c.unite ? " " + c.unite : "");
    const nomDe = (j) => (c.id === "iles" ? "Île de " : "") + j.nom;
    const podium = document.createElement("div");
    podium.className = "podium";
    [1, 0, 2].forEach((i) => {
      const j = c.joueurs[i];
      const m = document.createElement("div");
      if (!j) { podium.append(m); return; }
      m.className = "marche p" + (i + 1);
      if (i === 0) { const cou = document.createElement("span"); cou.className = "couronne"; cou.textContent = "♛"; m.append(cou); }
      const img = document.createElement("img"); mettreTete(img, j, 100); img.alt = "";
      const place = document.createElement("span"); place.className = "place"; place.textContent = i + 1;
      const nom = document.createElement("span"); nom.className = "nom"; nom.textContent = nomDe(j);
      const v = document.createElement("span"); v.className = "valeur"; v.textContent = val(j);
      m.append(img, place, nom, v);
      if (c.id === "votes") {
        const g = document.createElement("span"); g.className = "gain"; g.textContent = "+" + nombre.format(GAINS_VOTES[i]) + " PB";
        m.append(g);
      }
      podium.append(m);
    });
    const ol = document.createElement("ol");
    ol.className = "suite";
    const max = c.joueurs[0].valeur || 1;
    c.joueurs.slice(3, 10).forEach((j, k) => {
      const li = document.createElement("li");
      li.style.animationDelay = (k * 0.05) + "s";
      li.style.setProperty("--part", Math.max(4, (j.valeur / max) * 100) + "%");
      const r = document.createElement("span"); r.className = "rang"; r.textContent = k + 4;
      const img = document.createElement("img"); mettreTete(img, j, 32); img.alt = ""; img.loading = "lazy";
      const nom = document.createElement("span"); nom.className = "nom"; nom.textContent = nomDe(j);
      const v = document.createElement("span"); v.className = "valeur"; v.textContent = val(j);
      li.append(r, img, nom, v);
      ol.append(li);
    });
    tableau.replaceChildren(podium, ol);
    if (c.id === "votes") {
      const p = document.createElement("p"); p.className = "maj";
      p.textContent = "À la fin du mois, les 3 premiers reçoivent leurs points boutique (PB) en jeu.";
      tableau.append(p);
    }
  }

  if (tableau) {
    charger();
    setInterval(() => { if (!document.hidden) charger(); }, RAFRAICHIR * 1000);
  } else if (statut) {
    statutSecours();
  }

  // ---------- votes : compte à rebours avant de pouvoir revoter ----------
  // Délais réels des sites (vérifiés le 22/12/2026). Le compte à rebours part du clic sur le lien de vote.
  const SITES_VOTE = [
    { cle: "smo", trouve: "serveurs-minecraft.org", minutes: 24 * 60, texte: "toutes les 24 h" },
    { cle: "sp", trouve: "serveur-prive.net", minutes: 90, texte: "toutes les 1 h 30" },
    { cle: "ts", trouve: "top-serveurs.net", minutes: 120, texte: "toutes les 2 h" },
  ];
  const lireVote = (c) => { try { return +localStorage.getItem("vote-" + c) || 0; } catch { return 0; } };
  const ecrireVote = (c) => { try { localStorage.setItem("vote-" + c, Date.now()); } catch {} };
  const duree = (ms) => {
    const t = Math.ceil(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
    const d = (n) => String(n).padStart(2, "0");
    return h ? h + " h " + d(m) + " min " + d(s) + " s" : m ? m + " min " + d(s) + " s" : s + " s";
  };
  const chronos = [];
  SITES_VOTE.forEach((site) => {
    $$('a[href*="' + site.trouve + '"]').forEach((a) => {
      // Serveurs-Minecraft.org ne connaît pas les pseudos : ailleurs que sur la page de vote, on passe d'abord par elle
      // (compte.html?vote), où le clic relie le vote au compte. Le lien reste celui du site pour le référencement.
      if (site.cle === "smo" && a.href.includes("vote.php") && !document.querySelector("#vue-vote")) {
        a.addEventListener("click", (e) => { e.preventDefault(); location.href = "compte.html?vote"; });
      } else
      a.addEventListener("click", () => { if (Date.now() - lireVote(site.cle) >= site.minutes * 60000) { ecrireVote(site.cle); majChronos(); } });
      if (a.closest("footer")) return;
      let info = a.nextElementSibling;
      if (!info || info.tagName !== "SMALL") { info = document.createElement("small"); info.className = "chrono-vote"; info.hidden = true; a.after(info); }
      chronos.push({ site, a, info, defaut: info.textContent, cache: info.hidden });
    });
  });
  function majChronos() {
    chronos.forEach((c) => {
      const reste = lireVote(c.site.cle) + c.site.minutes * 60000 - Date.now();
      const attend = reste > 0;
      c.a.classList.toggle("vote-attente", attend);
      c.info.classList.toggle("chrono-actif", attend);
      c.info.textContent = attend ? "revote dans " + duree(reste) : c.defaut || c.site.texte;
      c.info.hidden = attend ? false : c.cache;
    });
  }
  if (chronos.length) {
    majChronos();
    setInterval(majChronos, 1000);
    addEventListener("storage", majChronos);
  }
})();

// Valdoria — boutique : points boutique (PB)
// ====== À MODIFIER : offres et liens de paiement ======
// paquet : numéro du paquet Tebex (paiement sur le site via Tebex.js) ; lien : page Tebex de secours ; rien = fenêtre « bientôt ».
const TEBEX_JETON = "15mpa-6c076e032dd4aaf4f15a7b4ef59cd68fa07789be"; // jeton PUBLIC de la boutique (jamais la clé privée)
// Base : 5 € = 500 PB (100 PB par euro) ; le bonus est calculé à partir de là (prix arrondi à l'euro).
// Prix psychologiques : 4,99 € au lieu de 5 €, etc.
const PB_PAR_EURO = 100;
const OFFRES = [
  { prix: 4.99,  points: 500,   couleur: "#c9ced8", paquet: 7898320, lien: "https://valdoria-store.tebex.store/package/7898320" },
  { prix: 9.99,  points: 1000,  couleur: "#5ad19a", paquet: 7898321, lien: "https://valdoria-store.tebex.store/package/7898321" },
  { prix: 24.99, points: 2750,  couleur: "#f1d78f", paquet: 7898325, lien: "https://valdoria-store.tebex.store/package/7898325", populaire: true },
  { prix: 49.99, points: 6000,  couleur: "#5aa9f0", paquet: 7898327, lien: "https://valdoria-store.tebex.store/package/7898327" },
  { prix: 99.99, points: 12500, couleur: "#b05cff", paquet: 7898335, lien: "https://valdoria-store.tebex.store/package/7898335" },
];
// =================================================

(() => {
  const fenetre = document.getElementById("fenetre");
  const nombre = (n) => n.toLocaleString("fr-FR");
  const euros = (n) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";

  const achat = document.getElementById("fenetre-achat");
  const form = document.getElementById("form-achat");
  const champ = document.getElementById("achat-pseudo");
  const erreur = document.getElementById("achat-erreur");
  const payer = document.getElementById("achat-payer");
  let choisie = null;

  // Moyen de paiement choisi ici : Tebex l'ouvre en premier (noms Tebex : globalcards_proxy, applepay, googlepay, paypal).
  const PSEUDO = /^\.?[A-Za-z0-9_ ]{2,19}$/;
  const zoneQr = document.getElementById("achat-qr");
  const noteApple = document.getElementById("achat-apple");
  const appleDispo = () => { try { return !!window.ApplePaySession && ApplePaySession.canMakePayments(); } catch { return false; } };
  const moyen = () => form.elements.moyen.value;
  function majMoyen() {
    const bloque = moyen() === "applepay" && !appleDispo();
    payer.disabled = bloque;
    // Sur ordinateur : QR code à scanner avec l'iPhone (créé ici, sans service extérieur). Sur téléphone : simple message.
    const qr = bloque && !!window.qrcode && !matchMedia("(pointer: coarse)").matches;
    noteApple.hidden = !bloque || qr;
    zoneQr.hidden = !qr;
    if (qr) dessinerQr();
  }
  // Le lien met l'offre et le pseudo après « # » : ils ne sont jamais envoyés au serveur du site.
  function dessinerQr() {
    const p = new URLSearchParams({ achat: choisie.paquet });
    const pseudo = champ.value.trim();
    if (PSEUDO.test(pseudo)) p.set("pseudo", pseudo);
    const q = qrcode(0, "M");
    q.addData(location.origin + location.pathname + "#" + p);
    q.make();
    document.getElementById("achat-qr-image").innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  }
  champ.addEventListener("input", () => { if (!zoneQr.hidden) dessinerQr(); });
  document.getElementById("achat-moyens").addEventListener("change", () => { majMoyen(); if (!zoneQr.hidden) zoneQr.scrollIntoView({ block: "nearest" }); });

  function acheter(o, lien) {
    if (!o.paquet) {
      if (o.lien) { window.open(o.lien, "_blank", "noopener"); return; }
      document.getElementById("fenetre-titre").textContent = nombre(o.points) + " points boutique";
      document.getElementById("fenetre-prix").textContent = euros(o.prix);
      fenetre.showModal();
      return;
    }
    choisie = o;
    document.getElementById("achat-titre").textContent = nombre(o.points) + " points boutique";
    document.getElementById("achat-prix").textContent = euros(o.prix);
    champ.value = (lien && lien.pseudo) || localStorage.getItem("valdoria-pseudo") || "";
    erreur.hidden = true;
    form.elements.moyen.value = lien || appleDispo() ? "applepay" : "globalcards_proxy";
    majMoyen();
    payer.textContent = "Payer " + euros(o.prix);
    achat.showModal();
    if (!lien || !champ.value) champ.focus();
  }

  async function api(url, corps) {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(corps) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.data) throw new Error(j.detail || j.title || "Erreur " + r.status);
    return j.data;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const pseudo = champ.value.trim();
    if (!PSEUDO.test(pseudo)) {
      erreur.textContent = "Pseudo invalide : vérifie l'orthographe exacte.";
      erreur.hidden = false;
      return;
    }
    localStorage.setItem("valdoria-pseudo", pseudo);
    payer.disabled = true;
    payer.textContent = "Ouverture du paiement…";
    erreur.hidden = true;
    try {
      const page = location.origin + location.pathname;
      const panier = await api("https://headless.tebex.io/api/accounts/" + TEBEX_JETON + "/baskets",
        { username: pseudo, complete_url: page + "?merci", cancel_url: page, complete_auto_redirect: true });
      await api("https://headless.tebex.io/api/baskets/" + panier.ident + "/packages", { package_id: String(choisie.paquet), quantity: 1 });
      if (!window.Tebex) throw new Error("Tebex indisponible");
      achat.close();
      Tebex.checkout.init({ ident: panier.ident, theme: "dark", locale: "fr_FR", defaultPaymentMethod: moyen(), colors: [{ name: "primary", color: "#d4a537" }] });
      Tebex.checkout.on("payment:complete", () => document.getElementById("fenetre-merci").showModal());
      Tebex.checkout.launch();
    } catch (err) {
      payer.disabled = false;
      payer.textContent = "Payer " + euros(choisie.prix);
      erreur.textContent = /username|player|user/i.test(err.message)
        ? "Pseudo introuvable : vérifie qu'il est exact (Bedrock : un point devant)."
        : "Le paiement n'a pas pu s'ouvrir (" + err.message + "). Réessaie, ou passe par la boutique Tebex.";
      erreur.hidden = false;
    }
  });
  document.getElementById("fermer-achat").addEventListener("click", () => achat.close());
  achat.addEventListener("click", (e) => { if (e.target === achat) achat.close(); });
  if (new URLSearchParams(location.search).has("merci")) document.getElementById("fenetre-merci").showModal();

  fenetre.addEventListener("click", (e) => { if (e.target === fenetre) fenetre.close(); });

  const liste = document.getElementById("liste-points");
  const modeTest = new URLSearchParams(location.search).has("test");
  OFFRES.filter((o) => !o.test || modeTest).forEach((o, i) => {
    const bonus = Math.round((o.points / (Math.round(o.prix) * PB_PAR_EURO) - 1) * 100);
    const a = document.createElement("article");
    a.className = "carte offre apparait" + (o.populaire ? " populaire" : "");
    a.style.setProperty("--g", o.couleur);
    a.style.setProperty("--retard", i * 0.08 + "s");
    a.innerHTML =
      (o.populaire || o.test ? '<span class="ruban-pop">' + (o.test ? "Test" : "Le plus vendu") + "</span>" : "") +
      '<div class="carte-tete"><b>' + nombre(o.points) + "</b><small>points boutique</small></div>" +
      '<p class="bonus">' + (bonus > 0 ? "<b>+" + bonus + " %</b> de points offerts" : "") + "</p>" +
      '<p class="prix"><strong>' + euros(o.prix) + "</strong></p>";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "bouton " + (o.populaire ? "bouton-or" : "bouton-ligne");
    b.textContent = "Acheter";
    b.addEventListener("click", () => acheter(o));
    a.append(b);
    liste.append(a);
  });

  // Arrivée par le QR code : ouvrir directement l'offre avec Apple Pay.
  function ouvrirLien() {
    const p = new URLSearchParams(location.hash.slice(1));
    const o = OFFRES.find((x) => String(x.paquet) === p.get("achat"));
    if (!o || achat.open) return;
    const pseudo = p.get("pseudo") || "";
    history.replaceState(null, "", location.pathname + location.search);
    acheter(o, { pseudo: PSEUDO.test(pseudo) ? pseudo : "" });
  }
  ouvrirLien();
  window.addEventListener("hashchange", ouvrirLien);

  // les cartes créées ici doivent aussi apparaître au défilement
  window.dispatchEvent(new Event("valdoria:nouveau"));
})();

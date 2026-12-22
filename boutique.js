// Valdoria — boutique : points boutique (PB)
// ====== À MODIFIER : offres et liens de paiement ======
// lien : adresse de paiement (Tebex...) ; vide = fenêtre « bientôt ».
// Base : 5 € = 500 PB (100 PB par euro) ; le bonus est calculé à partir de là (prix arrondi à l'euro).
// Prix psychologiques : 4,99 € au lieu de 5 €, etc.
const PB_PAR_EURO = 100;
const OFFRES = [
  { prix: 4.99,  points: 500,   couleur: "#c9ced8", lien: "https://valdoria-store.tebex.store/package/7898320" },
  { prix: 9.99,  points: 1000,  couleur: "#5ad19a", lien: "https://valdoria-store.tebex.store/package/7898321" },
  { prix: 24.99, points: 2750,  couleur: "#f1d78f", lien: "https://valdoria-store.tebex.store/package/7898325", populaire: true },
  { prix: 49.99, points: 6000,  couleur: "#5aa9f0", lien: "https://valdoria-store.tebex.store/package/7898327" },
  { prix: 99.99, points: 12500, couleur: "#b05cff", lien: "https://valdoria-store.tebex.store/package/7898335" },
  // offre de test : visible seulement avec ?test dans l'adresse (boutique.html?test). À retirer après le test.
  { prix: 1, points: 100, couleur: "#ff7a6b", lien: "https://valdoria-store.tebex.store/package/7898346", test: true },
];
// =================================================

(() => {
  const fenetre = document.getElementById("fenetre");
  const nombre = (n) => n.toLocaleString("fr-FR");
  const euros = (n) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";

  function acheter(o) {
    if (o.lien) { window.open(o.lien, "_blank", "noopener"); return; }
    document.getElementById("fenetre-titre").textContent = nombre(o.points) + " points boutique";
    document.getElementById("fenetre-prix").textContent = euros(o.prix);
    fenetre.showModal();
  }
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

  // les cartes créées ici doivent aussi apparaître au défilement
  window.dispatchEvent(new Event("valdoria:nouveau"));
})();

// Valdoria — boutique
// ====== À MODIFIER : grades, clés et prix ======
// lien : adresse de paiement (Tebex...) ; vide = fenêtre « bientôt ».
const GRADES = [
  { id: "vip", nom: "VIP", prix: 4.99, couleur: "#4ade80", lien: "",
    accroche: "Le premier pas dans la noblesse." },
  { id: "vipplus", nom: "VIP+", prix: 9.99, couleur: "#38bdf8", lien: "",
    accroche: "Plus de style, plus de couleurs." },
  { id: "elite", nom: "Élite", prix: 19.99, couleur: "#c084fc", lien: "", populaire: true,
    accroche: "On te remarque de loin." },
  { id: "legende", nom: "Légende", prix: 34.99, couleur: "#f5c451", lien: "",
    accroche: "Le prestige absolu du royaume." },
];

// avantages : [texte, VIP, VIP+, Élite, Légende] — true/false ou un texte
const AVANTAGES = [
  ["Préfixe en jeu", true, true, true, "Animé"],
  ["Rôle et couleur sur le Discord", true, true, true, true],
  ["Place réservée quand le serveur est plein", true, true, true, true],
  ["Couleur du pseudo", "1", "3", "6", "Toutes"],
  ["Tags exclusifs", "1", "3", "6", "Tous"],
  ["Messages en couleur", false, true, true, true],
  ["Annonce de connexion", false, true, true, true],
  ["Particules de marche", false, "1", "3", "Toutes"],
  ["Cape cosmétique", false, false, true, true],
  ["Ailes cosmétiques", false, false, false, true],
  ["Salon Discord privé", false, false, true, true],
  ["Nom au tableau d'honneur du site", false, false, false, true],
];

const CLES = [
  { id: "commune", nom: "Clé du paysan", coffre: "Coffre du paysan", classe: "c-paysan",
    desc: "Argent, blocs précieux et bouteilles d'expérience.", packs: [[1, 0.99], [5, 3.99], [10, 6.99]], lien: "" },
  { id: "rare", nom: "Clé du chevalier", coffre: "Coffre du chevalier", classe: "c-chevalier",
    desc: "Spawners, minions et entonnoirs de chunk.", packs: [[1, 1.99], [5, 7.99], [10, 13.99]], lien: "", populaire: true },
  { id: "royale", nom: "Clé du roi", coffre: "Coffre du roi", classe: "c-roi",
    desc: "Les lots les plus rares du royaume.", packs: [[1, 3.99], [5, 15.99], [10, 27.99]], lien: "" },
];
// =================================================

(() => {
  const euros = (p) => p.toFixed(2).replace(".", ",") + " €";
  const fenetre = document.getElementById("fenetre");

  function acheter(nom, prix, lien) {
    if (lien) { window.open(lien, "_blank", "noopener"); return; }
    document.getElementById("fenetre-titre").textContent = nom;
    document.getElementById("fenetre-prix").textContent = prix;
    fenetre.showModal();
  }
  fenetre.addEventListener("click", (e) => { if (e.target === fenetre) fenetre.close(); });

  // ---------- grades ----------
  const liste = document.getElementById("liste-grades");
  GRADES.forEach((g, i) => {
    const a = document.createElement("article");
    a.className = "carte grade incline apparait" + (g.populaire ? " populaire" : "");
    a.style.setProperty("--g", g.couleur);
    a.style.setProperty("--retard", i * 0.08 + "s");
    const points = AVANTAGES.filter((av) => av[i + 1]).slice(0, 7).map((av) => {
      const v = av[i + 1];
      return "<li>" + av[0] + (typeof v === "string" && v !== g.nom ? " <b>" + v + "</b>" : "") + "</li>";
    }).join("");
    a.innerHTML =
      (g.populaire ? '<span class="ruban-pop">Le plus choisi</span>' : "") +
      '<div class="grade-embleme"><span>' + g.nom + "</span></div>" +
      "<h3>" + g.nom + "</h3>" +
      '<p class="accroche">' + g.accroche + "</p>" +
      '<p class="prix"><strong>' + euros(g.prix).replace(" €", "") + '</strong><span>€ · à vie</span></p>' +
      '<ul class="avantages">' + points + "</ul>";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "bouton " + (g.populaire ? "bouton-or" : "bouton-verre");
    b.textContent = "Obtenir " + g.nom;
    b.addEventListener("click", () => acheter("Grade " + g.nom, euros(g.prix) + " · à vie", g.lien));
    a.append(b);
    liste.append(a);
  });

  // ---------- tableau comparatif ----------
  const table = document.getElementById("table-grades");
  let html = "<thead><tr><th></th>" + GRADES.map((g) => '<th style="color:' + g.couleur + '">' + g.nom + "</th>").join("") + "</tr></thead><tbody>";
  AVANTAGES.forEach((av) => {
    html += "<tr><td>" + av[0] + "</td>" + av.slice(1).map((v) =>
      "<td>" + (v === true ? '<span class="oui">✓</span>' : v === false ? '<span class="non">—</span>' : v) + "</td>").join("") + "</tr>";
  });
  html += '<tr class="ligne-prix"><td>Prix</td>' + GRADES.map((g) => "<td>" + euros(g.prix) + "</td>").join("") + "</tr></tbody>";
  table.innerHTML = html;

  // ---------- clés ----------
  const lc = document.getElementById("liste-cles");
  CLES.forEach((c, i) => {
    const a = document.createElement("article");
    a.className = "carte cle incline apparait" + (c.populaire ? " populaire" : "");
    a.style.setProperty("--retard", i * 0.08 + "s");
    a.innerHTML =
      (c.populaire ? '<span class="ruban-pop">Populaire</span>' : "") +
      '<div class="mini-scene"><div class="coffre petit ' + c.classe + '"><div class="face f1"></div><div class="face f2"></div><div class="face f3"></div><div class="face f4"></div><div class="face f5"></div><div class="face f6"></div></div></div>' +
      "<h3>" + c.nom + "</h3>" +
      '<p class="accroche">Ouvre le ' + c.coffre + ". " + c.desc + "</p>";
    const packs = document.createElement("div");
    packs.className = "packs";
    packs.setAttribute("role", "radiogroup");
    let choix = 1;
    const prix = document.createElement("p");
    prix.className = "prix";
    const maj = () => {
      const [n, p] = c.packs[choix];
      const unite = c.packs[0][1] * n;
      prix.innerHTML = "<strong>" + euros(p).replace(" €", "") + "</strong><span>€ · " + n + " clé" + (n > 1 ? "s" : "") + "</span>" +
        (p < unite ? ' <em class="remise">-' + Math.round((1 - p / unite) * 100) + " %</em>" : "");
      packs.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-checked", k === choix));
    };
    c.packs.forEach(([n], k) => {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "radio"); b.textContent = "×" + n;
      b.addEventListener("click", () => { choix = k; maj(); });
      packs.append(b);
    });
    maj();
    const b = document.createElement("button");
    b.type = "button";
    b.className = "bouton " + (c.populaire ? "bouton-or" : "bouton-verre");
    b.textContent = "Acheter";
    b.addEventListener("click", () => {
      const [n, p] = c.packs[choix];
      acheter(n + " × " + c.nom, euros(p), c.lien);
    });
    a.append(packs, prix, b);
    lc.append(a);
  });

  // les cartes créées ici doivent aussi apparaître au défilement
  window.dispatchEvent(new Event("valdoria:nouveau"));
})();

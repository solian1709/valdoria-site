// Valdoria — page privée des fondateurs : votes et place sur chaque site de vote.
// Les données (table stats_votes) ne sont lisibles que par les comptes de la table « fondateurs » (règles RLS de Supabase).
const SUPABASE_URL = "https://shukwxhrzvhbzazysfxh.supabase.co";
const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNodWt3eGhyenZoYnphenlzZnhoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4NzYyMjEsImV4cCI6MjExMzQ1MjIyMX0.8lPI3TPN2xr26HshUoMwNHoyI_55JqEVolZ1d69HrWk";
const COULEURS = ["#d6b25e", "#5ad19a", "#6f8cff", "#e06a6a", "#c58a5a"];

(() => {
  const $ = (s) => document.querySelector(s);
  const etat = $("#etat");
  const msg = (html) => { etat.innerHTML = html; etat.hidden = false; $("#contenu").hidden = true; };
  if (!window.supabase) { msg("Le service des comptes est injoignable. Réessaie dans un instant."); return; }
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nb = (v) => (v == null ? "—" : Number(v).toLocaleString("fr-FR"));
  const ordinal = (n) => n + "<sup>" + (n === 1 ? "er" : "e") + "</sup>";
  let lignes = [];

  async function charger(jours) {
    const depuis = new Date(Date.now() - jours * 86400000).toISOString();
    const tout = [];
    for (let de = 0; ; de += 1000) {
      const r = await sb.from("stats_votes").select("site, releve, votes_jour, votes_mois, votes_total, place, details")
        .gte("releve", depuis).order("releve", { ascending: true }).range(de, de + 999);
      if (r.error) throw r.error;
      tout.push(...r.data);
      if (r.data.length < 1000) break;
    }
    return tout;
  }

  function cartes() {
    const parSite = {};
    lignes.forEach((l) => { (parSite[l.site] = parSite[l.site] || []).push(l); });
    const noms = Object.keys(parSite).sort();
    const il24h = Date.now() - 86400000;
    $("#sites").innerHTML = noms.map((nom) => {
      const s = parSite[nom];
      const der = s[s.length - 1];
      const avant = [...s].reverse().find((l) => new Date(l.releve).getTime() <= il24h && l.place != null);
      let evol = "Pas encore assez de relevés pour comparer à hier.";
      if (der.place == null) evol = "Ce site ne donne pas la place au classement.";
      else if (avant) {
        const d = avant.place - der.place;
        evol = d > 0 ? '<span class="monte">▲ ' + d + " place" + (d > 1 ? "s" : "") + "</span> en 24 h"
          : d < 0 ? '<span class="baisse">▼ ' + -d + " place" + (d < -1 ? "s" : "") + "</span> en 24 h" : "Même place qu'il y a 24 h";
      }
      const note = der.details && der.details.note ? '<p class="fonda-note">' + esc(der.details.note) + "</p>" : "";
      return '<article class="panneau"><span class="marqueur">Site de vote</span><h2>' + esc(nom) + "</h2>"
        + (der.place != null ? '<div class="fonda-place">' + ordinal(der.place) + "</div>" : '<div class="fonda-place vide">Place non fournie</div>')
        + '<p class="fonda-evol">' + evol + "</p>"
        + '<div class="fonda-chiffres"><div><b>' + nb(der.votes_jour) + "</b><span>Aujourd'hui</span></div><div><b>" + nb(der.votes_mois) + "</b><span>Ce mois</span></div><div><b>"
        + nb(der.votes_total) + "</b><span>Total</span></div></div>" + note + "</article>";
    }).join("");
    const derniere = lignes.length ? new Date(lignes[lignes.length - 1].releve) : null;
    $("#maj").textContent = derniere ? "Dernier relevé : " + derniere.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" }) : "";
    $("#legende").innerHTML = noms.map((n, i) => '<span><i style="background:' + COULEURS[i % COULEURS.length] + '"></i>' + esc(n) + "</span>").join("");
    return noms;
  }

  function graphe(cible, noms, champ, inverse) {
    const W = 1000, H = 260, G = 46, D = 16, Hh = 14, B = 30;
    const pts = lignes.filter((l) => l[champ] != null);
    if (!pts.length) { $(cible).innerHTML = '<p class="compte-aide">Pas encore de données.</p>'; return; }
    const t0 = new Date(lignes[0].releve).getTime(), t1 = Math.max(t0 + 1, new Date(lignes[lignes.length - 1].releve).getTime());
    let vmin = Math.min(...pts.map((l) => l[champ])), vmax = Math.max(...pts.map((l) => l[champ]));
    if (vmin === vmax) { vmin -= 1; vmax += 1; }
    const x = (t) => G + (W - G - D) * (t - t0) / (t1 - t0);
    const y = (v) => inverse ? Hh + (H - Hh - B) * (v - vmin) / (vmax - vmin) : H - B - (H - Hh - B) * (v - vmin) / (vmax - vmin);
    let svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img">';
    for (let i = 0; i <= 4; i++) {
      const v = vmin + (vmax - vmin) * i / 4, yy = y(v);
      svg += '<line x1="' + G + '" x2="' + (W - D) + '" y1="' + yy + '" y2="' + yy + '" stroke="rgba(236,228,210,.08)"/>'
        + '<text x="' + (G - 8) + '" y="' + (yy + 4) + '" fill="#8a8b93" font-size="12" text-anchor="end">' + Math.round(v) + "</text>";
    }
    for (let i = 0; i <= 4; i++) {
      const t = t0 + (t1 - t0) * i / 4;
      svg += '<text x="' + x(t) + '" y="' + (H - 8) + '" fill="#8a8b93" font-size="12" text-anchor="middle">'
        + new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) + "</text>";
    }
    noms.forEach((nom, i) => {
      const s = pts.filter((l) => l.site === nom);
      if (!s.length) return;
      const d = s.map((l, k) => (k ? "L" : "M") + x(new Date(l.releve).getTime()).toFixed(1) + " " + y(l[champ]).toFixed(1)).join(" ");
      svg += '<path d="' + d + '" fill="none" stroke="' + COULEURS[i % COULEURS.length] + '" stroke-width="2.2" stroke-linejoin="round"/>';
    });
    $(cible).innerHTML = svg + "</svg>";
  }

  async function afficher() {
    const { data } = await sb.auth.getSession();
    const session = data.session;
    if (!session) { msg('Page réservée. <a class="lien" href="compte.html">Connecte-toi d\'abord avec ton compte</a>, puis reviens ici.'); return; }
    $("#email").textContent = session.user.email;
    const f = await sb.rpc("est_fondateur");
    if (f.error || f.data !== true) { msg("Accès réservé aux fondateurs."); return; }
    try {
      lignes = await charger(Number($("#periode").value));
    } catch (e) {
      msg("Impossible de lire les statistiques : " + esc(e.message || e)); return;
    }
    if (!lignes.length) { msg("Aucun relevé pour le moment : le serveur envoie les chiffres toutes les 15 minutes."); return; }
    etat.hidden = true;
    $("#contenu").hidden = false;
    const noms = cartes();
    graphe("#graphe-place", noms, "place", true);
    graphe("#graphe-votes", noms, "votes_mois", false);
  }

  $("#periode").addEventListener("change", afficher);
  $("#deconnexion").addEventListener("click", () => sb.auth.signOut());
  sb.auth.onAuthStateChange(() => afficher());
  setInterval(afficher, 5 * 60000);
})();

// Valdoria — Mon compte (comptes Supabase, reliés au pseudo Minecraft par /lier en jeu)
// La clé « anon » est publique par nature : les données sont protégées par les règles (RLS) de la base.
const SUPABASE_URL = "https://shukwxhrzvhbzazysfxh.supabase.co";
const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNodWt3eGhyenZoYnphenlzZnhoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4NzYyMjEsImV4cCI6MjExMzQ1MjIyMX0.8lPI3TPN2xr26HshUoMwNHoyI_55JqEVolZ1d69HrWk";
const CLASSEMENTS = "https://raw.githubusercontent.com/solian1709/valdoria-site/donnees/classements.json";

(() => {
  const $ = (s) => document.querySelector(s);
  const vues = ["#vue-chargement", "#vue-connexion", "#vue-lier", "#vue-profil", "#vue-vote"];
  // compte.html?vote : arrivée depuis /vote en jeu → connexion proposée, puis les liens de vote
  const VOTE = new URLSearchParams(location.search).has("vote");
  if (VOTE) {
    document.title = "Voter — Valdoria";
    document.querySelector(".page-heros h1").innerHTML = 'Voter pour <span class="or">Valdoria</span>';
    document.querySelector(".page-heros p").textContent = "Connecte-toi à ton compte, puis vote sur les 3 sites : chaque vote te rapporte 2 500 $ et une clé vote en jeu.";
  }
  const montrer = (v) => {
    vues.forEach((id) => { $(id).hidden = id !== v; });
    $("#bandeau-vote").hidden = !(VOTE && v === "#vue-connexion");
  };
  $("#voter-sans-compte").addEventListener("click", (e) => {
    e.preventDefault();
    $("#vote-pour").textContent = "Voter sans compte";
    $("#vote-pied").innerHTML = '<a class="lien" href="compte.html?vote">Me connecter pour relier mes votes</a>';
    montrer("#vue-vote");
  });

  if (!window.supabase) {
    $("#vue-chargement").textContent = "Le service des comptes est injoignable. Réessaie dans un instant.";
    return;
  }
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);

  const traduire = (m) => {
    m = String(m || "");
    if (/invalid login credentials/i.test(m)) return "E-mail ou mot de passe incorrect.";
    if (/already registered|already exists/i.test(m)) return "Un compte existe déjà avec cet e-mail : connecte-toi.";
    if (/password should be|at least/i.test(m)) return "Le mot de passe doit faire au moins 8 caractères.";
    if (/invalid.*email|email.*invalid|unable to validate email/i.test(m)) return "Cette adresse e-mail n'est pas valide.";
    if (/rate limit|too many/i.test(m)) return "Trop d'essais : patiente quelques minutes.";
    if (/code invalide/i.test(m)) return "Code invalide ou expiré : refais /lier en jeu pour en avoir un nouveau.";
    if (/fetch|network/i.test(m)) return "Connexion impossible. Vérifie ta connexion internet.";
    return "Une erreur est survenue : " + m;
  };

  // ---------- connexion / inscription ----------
  let mode = "connexion";
  const form = $("#form-compte");
  const erreur = $("#erreur-compte");
  const bouton = $("#bouton-compte");
  const changerMode = (m) => {
    mode = m;
    document.querySelectorAll(".compte-onglets button").forEach((b) => b.setAttribute("aria-selected", b.dataset.mode === m));
    document.querySelectorAll(".inscription-seul").forEach((e) => { e.hidden = m !== "inscription"; });
    document.querySelectorAll(".connexion-seul").forEach((e) => { e.hidden = m !== "connexion"; });
    form.mdp.autocomplete = m === "inscription" ? "new-password" : "current-password";
    bouton.textContent = m === "inscription" ? "Créer mon compte" : "Se connecter";
    erreur.textContent = "";
  };
  document.querySelectorAll(".compte-onglets button").forEach((b) => b.addEventListener("click", () => changerMode(b.dataset.mode)));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    erreur.textContent = "";
    const email = form.email.value.trim();
    const mdp = form.mdp.value;
    if (!email || !mdp) { erreur.textContent = "Remplis l'e-mail et le mot de passe."; return; }
    if (mode === "inscription") {
      if (mdp.length < 8) { erreur.textContent = "Le mot de passe doit faire au moins 8 caractères."; return; }
      if (mdp !== form.mdp2.value) { erreur.textContent = "Les deux mots de passe ne sont pas identiques."; return; }
      if (!form.accord.checked) { erreur.textContent = "Coche la case de la politique de confidentialité."; return; }
    }
    bouton.disabled = true;
    const r = mode === "inscription"
      ? await sb.auth.signUp({ email, password: mdp })
      : await sb.auth.signInWithPassword({ email, password: mdp });
    bouton.disabled = false;
    if (r.error) { erreur.textContent = traduire(r.error.message); return; }
    if (!r.data.session) { erreur.textContent = "Compte créé : connecte-toi maintenant."; changerMode("connexion"); return; }
    form.reset();
  });

  // ---------- liaison ----------
  const formLier = $("#form-lier");
  const erreurLier = $("#erreur-lier");
  formLier.code.addEventListener("input", () => {
    formLier.code.value = formLier.code.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  });
  formLier.addEventListener("submit", async (e) => {
    e.preventDefault();
    erreurLier.textContent = "";
    const code = formLier.code.value.trim();
    if (code.length !== 6) { erreurLier.textContent = "Le code fait 6 caractères."; return; }
    const b = formLier.querySelector("button");
    b.disabled = true;
    const r = await sb.rpc("lier_compte", { p_code: code });
    b.disabled = false;
    if (r.error) { erreurLier.textContent = traduire(r.error.message); return; }
    formLier.reset();
    afficher();
  });

  // Serveurs-Minecraft.org ne connaît que l'adresse IP du votant : au clic, la base garde (48 h) le pseudo du compte et
  // l'adresse de la connexion, et le serveur de jeu y retrouve le vote. Sans compte relié, rien n'est envoyé.
  let relie = false;
  document.querySelectorAll('a[href*="serveurs-minecraft.org/vote"]').forEach((a) => {
    const noter = () => { if (relie) sb.rpc("vote_clic", { p_site: "serveurs-minecraft-org" }).then(() => {}, () => {}); };
    a.addEventListener("click", noter);
    a.addEventListener("auxclick", (e) => { if (e.button === 1) noter(); });
  });

  document.querySelectorAll(".deconnexion").forEach((b) => b.addEventListener("click", () => sb.auth.signOut()));
  $("#changer-pseudo").addEventListener("click", () => montrer("#vue-lier"));

  // ---------- profil ----------
  async function rangs(pseudo) {
    const liste = $("#profil-rangs");
    try {
      const d = await fetch(CLASSEMENTS + "?t=" + Date.now(), { cache: "no-store" }).then((r) => r.json());
      const lignes = [];
      (d.categories || []).forEach((c) => {
        const i = (c.joueurs || []).findIndex((j) => String(j.nom || "").toLowerCase() === pseudo.toLowerCase());
        if (i >= 0) lignes.push("<li><span>" + c.nom + "</span><b>" + (i + 1) + "<sup>" + (i ? "e" : "er") + "</sup></b></li>");
      });
      liste.innerHTML = lignes.length ? lignes.join("")
        : '<li class="compte-aide">Tu n\'es pas encore dans un top 10. Vote, farme et grimpe : ta place t\'attend.</li>';
    } catch (e) {
      liste.innerHTML = '<li class="compte-aide">Classements indisponibles pour le moment.</li>';
    }
  }

  async function afficher() {
    const { data } = await sb.auth.getSession();
    const session = data.session;
    relie = false;
    if (!session) { changerMode(mode); montrer("#vue-connexion"); return; }
    document.querySelectorAll(".email").forEach((e) => { e.textContent = session.user.email; });
    const r = await sb.from("profils").select("pseudo, lie_le").maybeSingle();
    if (r.error || !r.data) { montrer("#vue-lier"); return; }
    const p = r.data;
    relie = true;
    $("#profil-pseudo").textContent = p.pseudo;
    $("#profil-tete").src = "https://mc-heads.net/avatar/" + encodeURIComponent(p.pseudo) + "/96";
    $("#profil-tete").alt = p.pseudo;
    $("#profil-date").textContent = "Relié le " + new Date(p.lie_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
    if (VOTE) {
      $("#vote-pour").textContent = "Connecté : " + p.pseudo;
      montrer("#vue-vote");
      return;
    }
    montrer("#vue-profil");
    rangs(p.pseudo);
  }

  sb.auth.onAuthStateChange(() => afficher());
  afficher();
})();

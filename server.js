const express = require("express");
const cors = require("cors");
const pool = require("./db/database");
const bcrypt = require("bcrypt");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("API Studenity fonctionne");
});

app.post("/test", (req, res) => {
  console.log("Route /test appelée");  
  res.json({ message: "Route POST test OK" });
});

pool.connect()
    .then(() => {
        console.log("Connecté à PostgreSQL");
    })
    .catch((err) => {
        console.error("Erreur connexion PostgreSQL :", err.message);
    });

app.post("/register", async (req, res) => {
  const { prenom, nom, email, password, telephone, pays } = req.body;

  try {
    const userExiste = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (userExiste.rows.length > 0) {
      return res.status(400).json({ message: "Email déjà utilisé" });
    }

    const hashPassword = await bcrypt.hash(password, 10);

    const nouvelUtilisateur = await pool.query(
      "INSERT INTO users (prenom, nom, email, password, telephone, pays) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, prenom, nom, email, telephone, pays, created_at",
      [prenom, nom, email, hashPassword, telephone, pays]
    );

    res.status(201).json({
      message: "Utilisateur créé avec succès",
      user: nouvelUtilisateur.rows[0],
    });
  } catch (error) {
    console.error("Erreur register :", error.message);
    res.status(500).json({ message: "Erreur serveur" });
  }
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const utilisateur = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (utilisateur.rows.length === 0) {
      return res.status(400).json({ message: "Utilisateur introuvable" });
    }

    const user = utilisateur.rows[0];

    const motDePasseValide = await bcrypt.compare(password, user.password);

    if (!motDePasseValide) {
      return res.status(400).json({ message: "Mot de passe incorrect" });
    }

    res.status(200).json({
      message: "Connexion réussie",
      user: {
        id: user.id,
        prenom: user.prenom,
        nom: user.nom,
        email: user.email,
        telephone: user.telephone,
        pays: user.pays,
      },
    });
  } catch (error) {
    console.error("Erreur login :", error.message);
    res.status(500).json({ message: "Erreur serveur" });
  }
});

app.get("/psychologues", async (req, res) => {
    try {
        const psychologues = await pool.query(
            "SELECT * FROM psychologues ORDER BY id ASC"
        );

        res.status(200).json(psychologues.rows);
    } catch (error) {
        console.error("Erreur de récupération psychologues :", error.message);
        res.status(500).json({ message: "Erreur serveur"});
    }
});

app.post("/journal", async (req, res) => {
  const { user_id, contenu, humeur } = req.body;

  try {
    const nouveauJournal = await pool.query(
      "INSERT INTO journals (user_id, contenu, humeur) VALUES ($1, $2, $3) RETURNING *",
      [user_id, contenu, humeur]
    );

    res.status(201).json({
      message: "Entrée du journal enregistrée",
      journal: nouveauJournal.rows[0],
    });

  } catch (error) {
    console.error("Erreur journal :", error.message);
    res.status(500).json({ message: "Erreur serveur" });
  }
});

app.get("/journal/:user_id", async (req, res) =>{
    const { user_id } = req.params;

    try {
        const journals = await pool.query(
            "SELECT * FROM journals WHERE user_id = $1 ORDER BY created_at DESC",
            [user_id]
        );
        res.status(200).json(journals.rows);
    } catch (error) {
      console.error("Erreur récupération journal :", error.message);
      res.status(500).json({ message: "Erreur serveur"});
    }
});

app.post("/rendezvous", async (req, res) => {
    const { user_id, psychologue_id, date_rendezvous, statut } = req.body;

    try {
        const nouveauRendezVous = await pool.query(
            "INSERT INTO rendezvous (user_id, psychologue_id, date_rendezvous, statut) VALUES ($1, $2, $3, $4) RETURNING *",
            [user_id, psychologue_id, date_rendezvous, statut || "confirmé"]
        );

        res.status(201).json({
            message: "Rendez-vous enregistré avec succès",
            rendezvous: nouveauRendezVous.rows[0],
        });
    } catch (error) {
        console.error("Erreur rendezvous :", error.message);
        res.status(500).json({ message: "Erreur serveur"});
    }
});

app.get("/rendezvous/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    const result = await pool.query(
      `SELECT 
        rendezvous.id,
        rendezvous.date_rendezvous,
        rendezvous.statut,
        psychologues.prenom,
        psychologues.nom,
        psychologues.specialite
       FROM rendezvous
       JOIN psychologues ON rendezvous.psychologue_id = psychologues.id
       WHERE rendezvous.user_id = $1
       ORDER BY rendezvous.date_rendezvous ASC`,
      [user_id]
    );

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Erreur récupération rendezvous :", error.message);
    res.status(500).json({ message: "Erreur serveur" });
  }
});

app.listen(5050, () => {
    console.log("Serveur lancé sur http://localhost:5050");
});
CREATE TABLE psychologues (
	id SERIAL PRIMARY KEY,
	prenom VARCHAR(50),
	nom VARCHAR(50),
	specialite VARCHAR(100),
	description TEXT,
	email VARCHAR(100) UNIQUE,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
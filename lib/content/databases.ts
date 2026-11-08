/**
 * Les deux bases d'exemple du cours « Bases de données relationnelles et langage SQL »,
 * reconstituées à l'identique depuis les captures du support (figures 4, 16 à 20, 29 à 51).
 *
 * Elles sont chargées dans le navigateur par le bac à sable SQL (SQLite compilé en
 * WebAssembly, comme le logiciel DB Browser for SQLite utilisé dans le support), et
 * par les tests, qui exécutent chaque requête SQL du cours sur ces mêmes données.
 */

export type SampleDatabaseKey = "festival" | "playlists";

export type SampleTable = {
  name: string;
  description: string;
  columns: { name: string; type: string; key?: "PK" | "FK" | "PK, FK"; note?: string }[];
};

export type SampleDatabase = {
  key: SampleDatabaseKey;
  title: string;
  description: string;
  sql: string;
  tables: SampleTable[];
  /** Requête proposée à l'ouverture du bac à sable. */
  starter: string;
};

const FESTIVAL_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE Artiste (
  id_artiste INTEGER PRIMARY KEY,
  nom TEXT NOT NULL,
  pays TEXT,
  style TEXT
);

CREATE TABLE Concert (
  id_concert INTEGER PRIMARY KEY,
  date TEXT,
  lieu TEXT,
  ville TEXT
);

CREATE TABLE Spectateur (
  id_spectateur INTEGER PRIMARY KEY,
  nom TEXT NOT NULL,
  age INTEGER,
  ville TEXT,
  id_parrain INTEGER,
  FOREIGN KEY (id_parrain) REFERENCES Spectateur(id_spectateur) ON DELETE SET NULL
);

CREATE TABLE Identite (
  id_identite INTEGER PRIMARY KEY,
  id_artiste INTEGER UNIQUE,
  numero_secu TEXT NOT NULL,
  FOREIGN KEY (id_artiste) REFERENCES Artiste(id_artiste) ON DELETE CASCADE
);

CREATE TABLE Participation (
  id_artiste INTEGER,
  id_concert INTEGER,
  cachet INTEGER,
  PRIMARY KEY (id_artiste, id_concert),
  FOREIGN KEY (id_artiste) REFERENCES Artiste(id_artiste) ON DELETE CASCADE,
  FOREIGN KEY (id_concert) REFERENCES Concert(id_concert) ON DELETE CASCADE
);

CREATE TABLE Billet (
  id_billet INTEGER PRIMARY KEY,
  id_spectateur INTEGER,
  id_concert INTEGER,
  prix INTEGER,
  FOREIGN KEY (id_spectateur) REFERENCES Spectateur(id_spectateur) ON DELETE CASCADE,
  FOREIGN KEY (id_concert) REFERENCES Concert(id_concert) ON DELETE CASCADE
);

INSERT INTO Artiste VALUES
  (1, 'Aya Nakamura', 'France', 'pop'),
  (2, 'Stromae', 'Belgique', 'pop'),
  (3, 'Daft Punk', 'France', 'electro'),
  (4, 'Angèle', 'Belgique', 'pop'),
  (5, 'Orelsan', 'France', 'rap'),
  (6, 'PNL', 'France', 'rap'),
  (7, 'Jul', 'France', 'rap'),
  (8, 'David Guetta', 'France', 'electro'),
  (9, 'Jain', 'France', 'pop'),
  (10, 'Kendrick Lamar', 'USA', 'rap'),
  (11, 'Coldplay', 'UK', 'rock'),
  (12, 'Muse', 'UK', 'rock');

INSERT INTO Concert VALUES
  (1, '2025-07-14', 'Hippodrome', 'Paris'),
  (2, '2025-07-15', 'ParcBordeaux', 'Bordeaux'),
  (3, '2025-07-16', 'VieuxPort', 'Marseille'),
  (4, '2025-07-17', 'Zenith', 'Lyon'),
  (5, '2025-07-18', 'GrandPlace', 'Lille'),
  (6, '2025-07-19', 'Hippodrome', 'Paris'),
  (7, '2025-08-01', 'Zenith', 'Lyon'),
  (8, '2025-08-02', 'ParcBordeaux', 'Bordeaux'),
  (9, '2025-08-03', 'VieuxPort', 'Marseille'),
  (10, '2025-08-04', 'GrandPlace', 'Lille');

INSERT INTO Spectateur VALUES
  (1, 'Alice', 19, 'Paris', NULL),
  (2, 'Bob', 21, 'Lyon', NULL),
  (3, 'Chloé', 18, 'Bordeaux', NULL),
  (4, 'Diego', 23, 'Marseille', NULL),
  (5, 'Emma', 20, 'Paris', NULL),
  (6, 'Farid', 22, 'Lille', NULL),
  (7, 'Gaëlle', 19, 'Lyon', NULL),
  (8, 'Hugo', 24, 'Marseille', NULL),
  (9, 'Inès', 20, 'Lille', NULL),
  (10, 'Jules', 18, 'Bordeaux', NULL),
  (11, 'Zoé', 25, 'Nantes', NULL),
  (12, 'Karim', 22, 'Nantes', NULL);

UPDATE Spectateur SET id_parrain = 5 WHERE id_spectateur = 1;
UPDATE Spectateur SET id_parrain = 10 WHERE id_spectateur = 3;
UPDATE Spectateur SET id_parrain = 4 WHERE id_spectateur = 5;
UPDATE Spectateur SET id_parrain = 2 WHERE id_spectateur = 7;
UPDATE Spectateur SET id_parrain = 6 WHERE id_spectateur = 9;

INSERT INTO Identite VALUES
  (1, 1, '1840575123456'),
  (2, 2, '2870415234567'),
  (3, 3, '1900123456789'),
  (4, 4, '2930815234598'),
  (5, 5, '1790512234567');

INSERT INTO Participation VALUES
  (1, 1, 30000),
  (2, 1, 45000),
  (8, 1, 70000),
  (11, 2, 80000),
  (9, 2, 25000),
  (7, 3, 40000),
  (5, 3, 50000),
  (3, 4, 90000),
  (8, 4, 65000),
  (12, 5, 85000),
  (11, 5, 82000),
  (4, 6, 42000),
  (9, 6, 26000),
  (5, 6, 52000),
  (10, 7, 120000),
  (5, 7, 60000),
  (2, 8, 47000),
  (1, 8, 32000),
  (6, 9, 55000),
  (7, 9, 42000),
  (11, 10, 78000),
  (12, 10, 88000);

INSERT INTO Billet VALUES
  (1, 1, 1, 69),
  (2, 5, 1, 69),
  (3, 1, 6, 59),
  (4, 5, 6, 59),
  (5, 3, 2, 55),
  (6, 10, 2, 55),
  (7, 3, 8, 60),
  (8, 4, 3, 50),
  (9, 8, 9, 62),
  (10, 2, 4, 57),
  (11, 7, 4, 57),
  (12, 2, 7, 75),
  (13, 6, 5, 53),
  (14, 9, 10, 58),
  (15, 4, 9, 62),
  (16, 6, 10, 58);
`;

const PLAYLISTS_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE Utilisateur (
  id_utilisateur INTEGER PRIMARY KEY,
  nom TEXT NOT NULL
);

CREATE TABLE Playlist (
  id_playlist INTEGER PRIMARY KEY,
  titre TEXT NOT NULL,
  id_utilisateur INTEGER NOT NULL,
  FOREIGN KEY (id_utilisateur) REFERENCES Utilisateur(id_utilisateur)
);

CREATE TABLE Morceau (
  id_morceau INTEGER PRIMARY KEY,
  titre TEXT NOT NULL
);

CREATE TABLE Contenir (
  id_playlist INTEGER,
  id_morceau INTEGER,
  PRIMARY KEY (id_playlist, id_morceau),
  FOREIGN KEY (id_playlist) REFERENCES Playlist(id_playlist),
  FOREIGN KEY (id_morceau) REFERENCES Morceau(id_morceau)
);

INSERT INTO Utilisateur VALUES (1, 'Alice'), (2, 'Arnaud');

INSERT INTO Playlist VALUES
  (1, 'Rock', 1),
  (2, 'Chill', 1),
  (3, 'Jazz / Autres', 2),
  (4, 'Rock années 70', 2);

INSERT INTO Morceau VALUES
  (1, 'Highway to Hell'),
  (2, 'Smoke on the Water'),
  (3, 'Imagine'),
  (4, 'Let it Be'),
  (5, 'Take Five');

INSERT INTO Contenir VALUES
  (1, 1), (1, 2),
  (2, 3), (2, 4),
  (3, 5), (3, 3),
  (4, 1), (4, 3);
`;

export const SAMPLE_DATABASES: Record<SampleDatabaseKey, SampleDatabase> = {
  festival: {
    key: "festival",
    title: "festival.db",
    description: "L'organisation d'un festival de musique : artistes, concerts, spectateurs et billets.",
    sql: FESTIVAL_SQL,
    starter: "SELECT nom, pays, style\nFROM Artiste\nWHERE pays = 'France'\nORDER BY nom;",
    tables: [
      {
        name: "Artiste",
        description: "Les artistes qui participent au festival.",
        columns: [
          { name: "id_artiste", type: "INTEGER", key: "PK" },
          { name: "nom", type: "TEXT", note: "NOT NULL" },
          { name: "pays", type: "TEXT" },
          { name: "style", type: "TEXT" },
        ],
      },
      {
        name: "Concert",
        description: "Chaque concert organisé, avec sa date, son lieu et sa ville.",
        columns: [
          { name: "id_concert", type: "INTEGER", key: "PK" },
          { name: "date", type: "TEXT" },
          { name: "lieu", type: "TEXT" },
          { name: "ville", type: "TEXT" },
        ],
      },
      {
        name: "Participation",
        description: "Quel artiste joue dans quel concert, et pour quel cachet (en euros).",
        columns: [
          { name: "id_artiste", type: "INTEGER", key: "PK, FK", note: "→ Artiste, ON DELETE CASCADE" },
          { name: "id_concert", type: "INTEGER", key: "PK, FK", note: "→ Concert, ON DELETE CASCADE" },
          { name: "cachet", type: "INTEGER" },
        ],
      },
      {
        name: "Spectateur",
        description: "Les spectateurs, et leur parrain éventuel.",
        columns: [
          { name: "id_spectateur", type: "INTEGER", key: "PK" },
          { name: "nom", type: "TEXT", note: "NOT NULL" },
          { name: "age", type: "INTEGER" },
          { name: "ville", type: "TEXT" },
          { name: "id_parrain", type: "INTEGER", key: "FK", note: "→ Spectateur, ON DELETE SET NULL" },
        ],
      },
      {
        name: "Billet",
        description: "Les billets vendus : un spectateur, un concert, un prix (en euros).",
        columns: [
          { name: "id_billet", type: "INTEGER", key: "PK" },
          { name: "id_spectateur", type: "INTEGER", key: "FK", note: "→ Spectateur, ON DELETE CASCADE" },
          { name: "id_concert", type: "INTEGER", key: "FK", note: "→ Concert, ON DELETE CASCADE" },
          { name: "prix", type: "INTEGER" },
        ],
      },
      {
        name: "Identite",
        description: "L'identité administrative d'un artiste.",
        columns: [
          { name: "id_identite", type: "INTEGER", key: "PK" },
          { name: "id_artiste", type: "INTEGER", key: "FK", note: "UNIQUE → Artiste" },
          { name: "numero_secu", type: "TEXT", note: "NOT NULL" },
        ],
      },
    ],
  },
  playlists: {
    key: "playlists",
    title: "playlists.db",
    description: "Les playlists de deux utilisateurs d'un site d'écoute de musique.",
    sql: PLAYLISTS_SQL,
    starter: "SELECT titre, id_utilisateur\nFROM Playlist\nWHERE id_playlist = 2;",
    tables: [
      {
        name: "Utilisateur",
        description: "Les utilisateurs du site.",
        columns: [
          { name: "id_utilisateur", type: "INTEGER", key: "PK" },
          { name: "nom", type: "TEXT" },
        ],
      },
      {
        name: "Playlist",
        description: "Chaque playlist appartient à un utilisateur.",
        columns: [
          { name: "id_playlist", type: "INTEGER", key: "PK" },
          { name: "titre", type: "TEXT" },
          { name: "id_utilisateur", type: "INTEGER", key: "FK", note: "→ Utilisateur" },
        ],
      },
      {
        name: "Morceau",
        description: "Les morceaux de musique, stockés une seule fois.",
        columns: [
          { name: "id_morceau", type: "INTEGER", key: "PK" },
          { name: "titre", type: "TEXT" },
        ],
      },
      {
        name: "Contenir",
        description: "La relation « cette playlist contient ce morceau ».",
        columns: [
          { name: "id_playlist", type: "INTEGER", key: "PK, FK", note: "→ Playlist" },
          { name: "id_morceau", type: "INTEGER", key: "PK, FK", note: "→ Morceau" },
        ],
      },
    ],
  },
};

export const isSampleDatabaseKey = (key: string | undefined): key is SampleDatabaseKey =>
  key === "festival" || key === "playlists";

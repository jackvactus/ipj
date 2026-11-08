import { readFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "dotenv";
import { Client } from "pg";

config({ path: join(process.cwd(), ".env.local") });
config({ path: join(process.cwd(), ".env") });

/**
 * Connexion d'administration à la base. Le certificat de Supabase est vérifié
 * par rapport à son autorité racine, conservée dans le dépôt : la connexion
 * reste chiffrée et authentifiée.
 */
export async function connect(): Promise<Client> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL manquante. Renseignez-la dans .env.local (voir .env.example).");
  }
  const client = new Client({
    connectionString,
    ssl: { ca: readFileSync(join(process.cwd(), "supabase", "prod-ca-2021.crt"), "utf8") },
  });
  await client.connect();
  return client;
}

import { SQLDatabase } from "encore.dev/storage/sqldb";

export const licenseDB = new SQLDatabase("license", {
  migrations: "./migrations",
});

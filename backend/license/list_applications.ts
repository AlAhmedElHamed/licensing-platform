import { api } from "encore.dev/api";
import { licenseDB } from "./db";
import { Application } from "./types";

interface ListApplicationsResponse {
  applications: Application[];
}

// Lists all applications
export const listApplications = api<void, ListApplicationsResponse>(
  { expose: true, method: "GET", path: "/applications" },
  async () => {
    const applications: Application[] = [];
    
    for await (const row of licenseDB.query<any>`
      SELECT * FROM applications ORDER BY created_at DESC
    `) {
      applications.push({
        id: row.id,
        name: row.name,
        description: row.description,
        appKey: row.app_key,
        appSecret: row.app_secret,
        platform: row.platform,
        allowedDomains: row.allowed_domains,
        packageName: row.package_name,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      });
    }

    return { applications };
  }
);

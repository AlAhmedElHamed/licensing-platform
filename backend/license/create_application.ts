import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";
import { Application } from "./types";
import { generateAppKey, generateAppSecret } from "./utils/crypto";

interface CreateApplicationRequest {
  name: string;
  description?: string;
  platform: 'web' | 'mobile' | 'desktop';
  allowedDomains?: string[];
  packageName?: string;
}

// Creates a new application for license management
export const createApplication = api<CreateApplicationRequest, Application>(
  { expose: true, method: "POST", path: "/applications" },
  async (request) => {
    if (!request.name || !request.platform) {
      throw APIError.invalidArgument("Name and platform are required");
    }

    const appKey = generateAppKey();
    const appSecret = generateAppSecret();

    const result = await licenseDB.queryRow<any>`
      INSERT INTO applications (name, description, app_key, app_secret, platform, allowed_domains, package_name)
      VALUES (${request.name}, ${request.description || null}, ${appKey}, ${appSecret}, ${request.platform}, 
              ${request.allowedDomains || null}, ${request.packageName || null})
      RETURNING *
    `;

    if (!result) {
      throw APIError.internal("Failed to create application");
    }

    return {
      id: result.id,
      name: result.name,
      description: result.description,
      appKey: result.app_key,
      appSecret: result.app_secret,
      platform: result.platform as 'web' | 'mobile' | 'desktop',
      allowedDomains: result.allowed_domains || [],
      packageName: result.package_name,
      createdAt: result.created_at,
      updatedAt: result.updated_at
    };
  }
);

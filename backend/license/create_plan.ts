import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";
import { LicensePlan } from "./types";

interface CreatePlanRequest {
  name: string;
  description?: string;
  durationDays?: number;
  maxDevices?: number;
  maxUsers?: number;
  features?: Record<string, any>;
  priceMonthly?: number;
  priceYearly?: number;
}

// Creates a new license plan
export const createPlan = api<CreatePlanRequest, LicensePlan>(
  { expose: true, method: "POST", path: "/plans" },
  async (request) => {
    if (!request.name) {
      throw APIError.invalidArgument("Plan name is required");
    }

    const result = await licenseDB.queryRow<any>`
      INSERT INTO license_plans (
        name, description, duration_days, max_devices, max_users, 
        features, price_monthly, price_yearly
      )
      VALUES (
        ${request.name}, 
        ${request.description || null}, 
        ${request.durationDays || null},
        ${request.maxDevices || 1}, 
        ${request.maxUsers || 1}, 
        ${JSON.stringify(request.features || {})}, 
        ${request.priceMonthly || null}, 
        ${request.priceYearly || null}
      )
      RETURNING *
    `;

    if (!result) {
      throw APIError.internal("Failed to create plan");
    }

    return {
      id: result.id,
      name: result.name,
      description: result.description,
      durationDays: result.duration_days,
      maxDevices: result.max_devices,
      maxUsers: result.max_users,
      features: result.features,
      priceMonthly: result.price_monthly,
      priceYearly: result.price_yearly,
      isActive: result.is_active,
      createdAt: result.created_at,
      updatedAt: result.updated_at
    };
  }
);

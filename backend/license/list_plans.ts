import { api } from "encore.dev/api";
import { licenseDB } from "./db";
import { LicensePlan } from "./types";

interface ListPlansResponse {
  plans: LicensePlan[];
}

// Lists all license plans
export const listPlans = api<void, ListPlansResponse>(
  { expose: true, method: "GET", path: "/plans" },
  async () => {
    const plans: LicensePlan[] = [];
    
    for await (const row of licenseDB.query<any>`
      SELECT * FROM license_plans ORDER BY created_at DESC
    `) {
      plans.push({
        id: row.id,
        name: row.name,
        description: row.description,
        durationDays: row.duration_days,
        maxDevices: row.max_devices,
        maxUsers: row.max_users,
        features: row.features,
        priceMonthly: row.price_monthly ? parseFloat(row.price_monthly) : null,
        priceYearly: row.price_yearly ? parseFloat(row.price_yearly) : null,
        isActive: row.is_active,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      });
    }

    return { plans };
  }
);

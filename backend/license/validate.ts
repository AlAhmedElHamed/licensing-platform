import { api, APIError } from "encore.dev/api";
import { ValidationRequest, ValidationResponse } from "./types";
import { validateLicense } from "./utils/validation";

// Validates a license key for client applications
export const validate = api<ValidationRequest, ValidationResponse>(
  { expose: true, method: "POST", path: "/license/validate" },
  async (request) => {
    if (!request.licenseKey || !request.appKey) {
      throw APIError.invalidArgument("License key and app key are required");
    }

    return await validateLicense(request);
  }
);

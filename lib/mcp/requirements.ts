export interface SubmissionFieldRequirement {
  name: string;
  type: "string" | "enum" | "array" | "boolean";
  required: boolean;
  description: string;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  allowedValues?: readonly string[];
  format?: string;
}

export interface SubmissionRequirementsResponse {
  workflow: {
    requiresAccount: true;
    submissionType: "founder";
    initialStatus: "pending";
    autoPublish: false;
    summary: string;
  };
  requiredFields: SubmissionFieldRequirement[];
  optionalFields: SubmissionFieldRequirement[];
}

export const FOUNDER_SUBMISSION_REQUIRED_FIELDS: readonly SubmissionFieldRequirement[] =
  [
    {
      name: "name",
      type: "string",
      required: true,
      description: "Official name of the digital product.",
      minLength: 2,
      maxLength: 80,
    },
    {
      name: "tagline",
      type: "string",
      required: true,
      description: "Concise one-line summary of what the product does.",
      minLength: 10,
      maxLength: 140,
    },
    {
      name: "websiteUrl",
      type: "string",
      required: true,
      format: "http/https URL",
      description: "Live public website URL of the product.",
    },
    {
      name: "shortDescription",
      type: "string",
      required: true,
      description: "Short overview shown in directory listings and previews.",
      minLength: 20,
      maxLength: 300,
    },
    {
      name: "fullDescription",
      type: "string",
      required: true,
      description: "Detailed description of features, value, and use cases.",
      minLength: 40,
      maxLength: 4000,
    },
    {
      name: "primaryCategoryId",
      type: "string",
      required: true,
      minLength: 1,
      description:
        "Active category ID retrieved from list_categories.",
    },
    {
      name: "pricingModel",
      type: "enum",
      required: true,
      description: "Product pricing model.",
      allowedValues: ["free", "freemium", "paid", "open_source", "contact"],
    },
    {
      name: "platforms",
      type: "array",
      required: true,
      minItems: 1,
      description: "One or more supported platforms.",
      allowedValues: ["web", "android", "ios", "desktop", "api", "other"],
    },
    {
      name: "availabilityStatus",
      type: "enum",
      required: true,
      description: "Current launch/availability state of the product.",
      allowedValues: ["live", "beta", "waitlist", "coming_soon"],
    },
    {
      name: "nigerianConnectionType",
      type: "enum",
      required: true,
      description: "How the product qualifies for NaijaLaunches.",
      allowedValues: [
        "nigerian_founded",
        "nigerian_built",
        "nigerian_origin",
      ],
    },
    {
      name: "confirmedPublishable",
      type: "boolean",
      required: true,
      allowedValues: ["true"],
      description:
        "Explicit confirmation that submitted information and media may be published.",
    },
    {
      name: "declaredAuthorized",
      type: "boolean",
      required: true,
      allowedValues: ["true"],
      description:
        "Explicit declaration that the submitter is authorised to submit this product.",
    },
  ] as const;

export const FOUNDER_SUBMISSION_OPTIONAL_FIELDS: readonly SubmissionFieldRequirement[] =
  [
    {
      name: "nigerianConnectionDescription",
      type: "string",
      required: false,
      maxLength: 600,
      description: "Brief context explaining the product's Nigerian connection.",
    },
    {
      name: "companyName",
      type: "string",
      required: false,
      maxLength: 100,
      description: "Registered or operating company/team name.",
    },
    {
      name: "logoUrl",
      type: "string",
      required: false,
      format: "http/https URL",
      description: "Publicly reachable http(s) URL for the product logo image.",
    },
    {
      name: "demoVideoUrl",
      type: "string",
      required: false,
      format: "http/https URL",
      description: "Publicly reachable http(s) URL for a product demo video.",
    },
  ] as const;

/**
 * Returns structured founder submission requirements aligned with
 * lib/validation/submissions.ts (founderSubmissionSchema).
 */
export function getSubmissionRequirementsData(): SubmissionRequirementsResponse {
  return {
    workflow: {
      requiresAccount: true,
      submissionType: "founder",
      initialStatus: "pending",
      autoPublish: false,
      summary:
        "All founder submissions require an authenticated NaijaLaunches account and enter the editorial moderation queue with status 'pending'. Products are never auto-published.",
    },
    requiredFields: [...FOUNDER_SUBMISSION_REQUIRED_FIELDS],
    optionalFields: [...FOUNDER_SUBMISSION_OPTIONAL_FIELDS],
  };
}

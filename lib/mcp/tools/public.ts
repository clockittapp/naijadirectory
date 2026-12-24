import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getSubmissionRequirementsData } from "@/lib/mcp/requirements";
import { McpSafeError, toSafeMcpError } from "@/lib/mcp/errors";
import { createSupabasePublicClient } from "@/lib/supabase/bearer";
import {
  getActiveCategories,
  getPublishedProductBySlug,
  searchDirectoryProducts,
} from "@/modules/products/queries";
import type { ProductDetail } from "@/modules/products/types";
import type { ProductSummary } from "@/types/domain";

const MAX_SEARCH_PAGE_SIZE = 24;
const DEFAULT_SEARCH_PAGE_SIZE = 12;
const MAX_CATEGORIES_LIMIT = 100;
const MAX_TAGLINE_LENGTH = 140;
const MAX_SHORT_DESCRIPTION_LENGTH = 300;
const MAX_FULL_DESCRIPTION_LENGTH = 4000;
const MAX_CONNECTION_DESCRIPTION_LENGTH = 600;

function capText(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength - 1)}…`;
}

export const listCategoriesInputSchema = z.object({}).strict();

export const searchProductsInputSchema = z
  .object({
    q: z.string().trim().max(120).optional(),
    category: z.string().trim().max(80).optional(),
    pricing: z
      .enum(["free", "freemium", "paid", "open_source", "contact"])
      .optional(),
    platform: z.string().trim().max(40).optional(),
    availability: z
      .enum(["live", "beta", "waitlist", "coming_soon"])
      .optional(),
    sort: z
      .enum([
        "trending",
        "newest",
        "most_upvoted",
        "highest_rated",
        "recently_updated",
        "featured",
        "launching_now",
      ])
      .optional(),
    page: z.number().int().min(1).max(100).optional(),
    pageSize: z.number().int().min(1).max(MAX_SEARCH_PAGE_SIZE).optional(),
  })
  .strict();

export const getProductInputSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(1, "Product slug is required.")
      .max(120, "Product slug is too long.")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Product slug must contain only lowercase letters, numbers, and hyphens."
      ),
  })
  .strict();

function toPublicCategory(cat: {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
}) {
  return {
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description,
    icon: cat.icon,
    sort_order: cat.sort_order,
  };
}

function toPublicProductSummary(product: ProductSummary) {
  return {
    name: product.name,
    slug: product.slug,
    tagline: capText(product.tagline, MAX_TAGLINE_LENGTH),
    website_url: product.website_url,
    logo_url: product.logo_url,
    category_name: product.category_name,
    category_slug: product.category_slug,
    pricing_model: product.pricing_model,
    platforms: product.platforms,
    availability_status: product.availability_status,
    nigerian_connection_type: product.nigerian_connection_type,
    verification_status: product.verification_status,
    is_featured: product.is_featured,
    vote_count: product.vote_count,
  };
}

function toPublicProductDetail(product: ProductDetail) {
  return {
    ...toPublicProductSummary(product),
    short_description: capText(
      product.short_description,
      MAX_SHORT_DESCRIPTION_LENGTH
    ),
    full_description: capText(
      product.full_description,
      MAX_FULL_DESCRIPTION_LENGTH
    ),
    nigerian_connection_description: capText(
      product.nigerian_connection_description,
      MAX_CONNECTION_DESCRIPTION_LENGTH
    ),
    published_at: product.published_at,
    updated_at: product.updated_at,
  };
}

function jsonToolResponse(payload: unknown, isError = false) {
  return {
    isError,
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

function resolvePublicClient(
  injected?: SupabaseClient | null
): SupabaseClient {
  const client =
    injected !== undefined ? injected : createSupabasePublicClient();
  if (!client) {
    throw new McpSafeError(
      "SERVICE_UNAVAILABLE",
      "Public directory data source is not configured."
    );
  }
  return client;
}

export async function handleGetSubmissionRequirements() {
  return getSubmissionRequirementsData();
}

export async function handleListCategories(
  client?: SupabaseClient | null
) {
  const supabase = resolvePublicClient(client);
  const categories = await getActiveCategories(supabase);
  return {
    ok: true as const,
    categories: categories.slice(0, MAX_CATEGORIES_LIMIT).map(toPublicCategory),
  };
}

export async function handleSearchProducts(
  input: z.infer<typeof searchProductsInputSchema>,
  client?: SupabaseClient | null
) {
  const parsed = searchProductsInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new McpSafeError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid search parameters."
    );
  }

  const supabase = resolvePublicClient(client);
  const result = await searchDirectoryProducts(
    {
      ...parsed.data,
      page: parsed.data.page ?? 1,
      pageSize: parsed.data.pageSize ?? DEFAULT_SEARCH_PAGE_SIZE,
    },
    supabase
  );

  // Defense-in-depth: strictly enforce published-only output.
  const publishedOnly = result.items.filter(
    (item) => item.publication_status === "published"
  );

  return {
    ok: true as const,
    items: publishedOnly.map(toPublicProductSummary),
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    totalPages: result.totalPages,
  };
}

export async function handleGetProduct(
  input: z.infer<typeof getProductInputSchema>,
  client?: SupabaseClient | null
) {
  const parsed = getProductInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new McpSafeError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid product slug."
    );
  }

  const supabase = resolvePublicClient(client);
  const { product, related } = await getPublishedProductBySlug(
    parsed.data.slug,
    supabase
  );

  if (!product || product.publication_status !== "published") {
    throw new McpSafeError(
      "NOT_FOUND",
      `Published product '${parsed.data.slug}' was not found.`
    );
  }

  const publishedRelated = related.filter(
    (item) => item.publication_status === "published"
  );

  return {
    ok: true as const,
    product: toPublicProductDetail(product),
    related: publishedRelated.map(toPublicProductSummary),
  };
}

export function registerPublicTools(
  server: McpServer,
  options?: { publicClient?: SupabaseClient | null }
): void {
  server.tool(
    "get_submission_requirements",
    "Return all NaijaLaunches founder product submission requirements, including required and optional fields, allowed enum values, and editorial review rules.",
    {},
    async () => {
      try {
        const data = await handleGetSubmissionRequirements();
        return jsonToolResponse(data);
      } catch (error) {
        return jsonToolResponse(toSafeMcpError(error), true);
      }
    }
  );

  server.tool(
    "list_categories",
    "Retrieve active NaijaLaunches product categories.",
    listCategoriesInputSchema.shape,
    async () => {
      try {
        const data = await handleListCategories(options?.publicClient);
        return jsonToolResponse(data);
      } catch (error) {
        return jsonToolResponse(toSafeMcpError(error), true);
      }
    }
  );

  server.tool(
    "search_products",
    "Search and filter published Nigerian digital products on NaijaLaunches by keyword, category slug, pricing model, platform, availability status, and sort order.",
    searchProductsInputSchema.shape,
    async (args) => {
      try {
        const data = await handleSearchProducts(args, options?.publicClient);
        return jsonToolResponse(data);
      } catch (error) {
        return jsonToolResponse(toSafeMcpError(error), true);
      }
    }
  );

  server.tool(
    "get_product",
    "Retrieve public details for a single published product on NaijaLaunches by its slug, along with related published products.",
    getProductInputSchema.shape,
    async (args) => {
      try {
        const data = await handleGetProduct(args, options?.publicClient);
        return jsonToolResponse(data);
      } catch (error) {
        return jsonToolResponse(toSafeMcpError(error), true);
      }
    }
  );
}

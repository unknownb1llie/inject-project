import { z } from "zod";

type Source = Record<string, string | undefined>;

const required = z.string().trim().min(1, "is required");
const optional = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null));
const margin = z.coerce.number().min(0).max(5).default(0.3);
const bool = z
  .enum(["true", "false"])
  .default("false")
  .transform((v) => v === "true");

const schema = z
  .object({
    NEXT_PUBLIC_SITE_URL: z.url(),
    DATABASE_URL: required,
    BETTER_AUTH_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32, "must be at least 32 characters"),
    LZT_API_BASE_URL: z.url().default("https://api.lzt.market"),
    LZT_API_TOKEN: optional,
    LZT_BALANCE_ID: optional,
    LZT_USE_FIXTURES: bool,
    ASCENT_API_BASE_URL: z.url().default("https://onlyascent.com/api/v1"),
    ASCENT_API_KEY: required,
    ASCENT_WEBHOOK_SECRET: required,
    ASCENT_FAKE: bool,
    META_CAPI_ACCESS_TOKEN: optional,
    META_CAPI_TEST_EVENT_CODE: optional,
    MARGIN_VALORANT: margin,
    MARGIN_STEAM: margin,
    MARGIN_FORTNITE: margin,
    MAX_PRICE_CENTS: z.coerce.number().int().min(100).max(100000).default(100000),
    CREDENTIALS_KEY: z
      .string()
      .refine((v) => Buffer.from(v, "base64").length === 32, "must be 32 bytes in base64"),
    CRON_SECRET: z.string().min(32, "must be at least 32 characters"),
  })
  .superRefine((env, ctx) => {
    if (!env.LZT_USE_FIXTURES && !env.LZT_API_TOKEN) {
      ctx.addIssue({ code: "custom", path: ["LZT_API_TOKEN"], message: "is required unless LZT_USE_FIXTURES=true" });
    }
  });

export type ServerEnv = ReturnType<typeof parseServerEnv>;

export function parseServerEnv(source: Source) {
  const result = schema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment:\n${lines.join("\n")}`);
  }
  const e = result.data;
  return {
    siteUrl: e.NEXT_PUBLIC_SITE_URL.replace(/\/$/, ""),
    databaseUrl: e.DATABASE_URL,
    auth: { url: e.BETTER_AUTH_URL, secret: e.BETTER_AUTH_SECRET },
    lzt: {
      baseUrl: e.LZT_API_BASE_URL,
      token: e.LZT_API_TOKEN,
      balanceId: e.LZT_BALANCE_ID,
      useFixtures: e.LZT_USE_FIXTURES,
    },
    ascent: {
      baseUrl: e.ASCENT_API_BASE_URL,
      apiKey: e.ASCENT_API_KEY,
      webhookSecret: e.ASCENT_WEBHOOK_SECRET,
      fake: e.ASCENT_FAKE,
      liveMode: e.ASCENT_API_KEY.startsWith("asc_live_"),
    },
    meta: { accessToken: e.META_CAPI_ACCESS_TOKEN, testEventCode: e.META_CAPI_TEST_EVENT_CODE },
    margins: { valorant: e.MARGIN_VALORANT, steam: e.MARGIN_STEAM, fortnite: e.MARGIN_FORTNITE },
    maxPriceCents: e.MAX_PRICE_CENTS,
    credentialsKey: Buffer.from(e.CREDENTIALS_KEY, "base64"),
    cronSecret: e.CRON_SECRET,
  };
}

let cached: ServerEnv | null = null;

/** Server-only, lazily validated environment. Throws on first use if misconfigured. */
export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}

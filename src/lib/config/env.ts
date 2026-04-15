import "server-only";

type ServerEnv = {
  openaiApiKey: string | null;
  anthropicApiKey: string | null;
  appEnv: string;
};

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  cachedEnv = {
    openaiApiKey: process.env.OPENAI_API_KEY ?? null,
    anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? null,
    appEnv: process.env.NODE_ENV ?? "development",
  };

  return cachedEnv;
}

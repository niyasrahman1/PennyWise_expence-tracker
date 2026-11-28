const { z } = require('zod');

function isLocalOllamaUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:'
      && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

const runtimeSchema = z.object({
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5001),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),
  OLLAMA_BASE_URL: z.string().url()
    .default('http://127.0.0.1:11434')
    .refine(isLocalOllamaUrl, 'OLLAMA_BASE_URL must use a loopback address'),
  OLLAMA_MODEL: z.string().trim().min(1).max(100).default('llama3.2'),
});

function getRuntimeConfig() {
  const parsed = runtimeSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    throw new Error(`Invalid server configuration: ${details}`);
  }
  return parsed.data;
}

function getTokenConfig() {
  const parsed = runtimeSchema.pick({
    JWT_ACCESS_SECRET: true,
    JWT_REFRESH_SECRET: true,
    JWT_ACCESS_TTL: true,
    JWT_REFRESH_TTL: true,
    NODE_ENV: true,
  }).safeParse(process.env);
  if (!parsed.success) {
    throw new Error('Authentication secrets are not configured correctly');
  }
  return parsed.data;
}

function getOllamaConfig() {
  const parsed = runtimeSchema.pick({
    OLLAMA_BASE_URL: true,
    OLLAMA_MODEL: true,
  }).safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    throw new Error(`Invalid local AI configuration: ${details}`);
  }
  return parsed.data;
}

module.exports = { getOllamaConfig, getRuntimeConfig, getTokenConfig };

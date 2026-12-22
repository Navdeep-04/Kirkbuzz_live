import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/krikbuzz_live',
  jwtSecret: process.env.JWT_SECRET || 'dev-krikbuzz-secret-change-in-prod',
  llmApiKey: process.env.LLM_API_KEY || '',
  llmProvider: process.env.LLM_PROVIDER || 'gemini',
  llmModel: process.env.LLM_MODEL || 'gemini-2.0-flash',
  redisUrl: process.env.REDIS_URL || '',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  simulatorIntervalMs: Number(process.env.SIMULATOR_INTERVAL_MS) || 3000,
};

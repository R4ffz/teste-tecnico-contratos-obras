import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`🚀 API rodando em ${env.APP_URL} (env: ${env.NODE_ENV})`);
  console.log(`   Health: ${env.APP_URL}/api/health`);
});

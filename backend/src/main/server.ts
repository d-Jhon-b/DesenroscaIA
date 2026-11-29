import { createApp } from '../app';
import { env } from '../infrastructure/config/env';

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`[DesenroscaIA API] Rodando em http://localhost:${env.PORT}`);
});

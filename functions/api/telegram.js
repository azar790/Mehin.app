import { handleTelegram } from '../../netlify/functions/telegram.mjs';

export function onRequest({ request, env }) {
  return handleTelegram(request, env.TELEGRAM_BOT_TOKEN, env.MEHIN_TELEGRAM_STORE);
}

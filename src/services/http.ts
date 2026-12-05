import { Capacitor, CapacitorHttp } from '@capacitor/core';

const UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

export class HttpError extends Error {
  constructor(
    public status: number,
    public url: string,
  ) {
    super(status === 0 ? 'Sem conexão' : `HTTP ${status}`);
  }
}

/** No navegador (quasar dev) passa pelo proxy do Vite; no celular vai direto, via HTTP nativo (sem CORS). */
const WEB_PROXY: Array<[string, string]> = [
  ['https://api-web.pelando.com.br', '/__proxy/pelando-api'],
  ['https://www.pelando.com.br', '/__proxy/pelando'],
  ['https://www.promobit.com.br', '/__proxy/promobit'],
];

export const isNative = Capacitor.isNativePlatform();

interface GetOptions {
  headers?: Record<string, string>;
  params?: Record<string, string>;
  timeout?: number;
}

function withParams(url: string, params?: Record<string, string>): string {
  if (!params) return url;
  const u = new URL(url);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return u.toString();
}

async function get(url: string, responseType: 'json' | 'text', opts: GetOptions = {}): Promise<unknown> {
  const full = withParams(url, opts.params);
  const headers = { 'Accept-Language': 'pt-BR,pt;q=0.9', ...opts.headers };

  if (isNative) {
    const res = await CapacitorHttp.get({
      url: full,
      headers: { 'User-Agent': UA, ...headers },
      responseType,
      connectTimeout: opts.timeout ?? 15000,
      readTimeout: opts.timeout ?? 15000,
    });
    if (res.status < 200 || res.status >= 300) throw new HttpError(res.status, full);
    if (responseType === 'json' && typeof res.data === 'string') return JSON.parse(res.data) as unknown;
    return res.data as unknown;
  }

  let target = full;
  for (const [origin, path] of WEB_PROXY) {
    if (target.startsWith(origin)) {
      target = path + target.slice(origin.length);
      break;
    }
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeout ?? 15000);
  try {
    // Origin/Referer são proibidos no fetch do navegador; o proxy coloca.
    const { Origin: _o, Referer: _r, ...safe } = headers as Record<string, string>;
    const res = await fetch(target, { headers: safe, signal: ctrl.signal });
    if (!res.ok) throw new HttpError(res.status, full);
    return responseType === 'json' ? ((await res.json()) as unknown) : await res.text();
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(0, full);
  } finally {
    clearTimeout(timer);
  }
}

export const http = {
  json: (url: string, opts?: GetOptions) => get(url, 'json', opts),
  text: (url: string, opts?: GetOptions) => get(url, 'text', opts) as Promise<string>,
};

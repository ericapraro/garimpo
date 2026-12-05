import { Geolocation } from '@capacitor/geolocation';
import { http, isNative } from './http';
import { ufFromGeocode } from './region';

export type UfResult = { uf: string } | { uf: null; reason: 'denied' | 'unavailable' };

const UA = 'Garimpo/1.0 (app pessoal de promocoes; github.com/ericapraro/garimpo)';

type Obj = Record<string, unknown>;

/** Coordenadas → sigla do estado. Nominatim (OpenStreetMap) e, de reserva, BigDataCloud. */
async function reverse(lat: number, lon: number): Promise<string | null> {
  try {
    const r = (await http.json('https://nominatim.openstreetmap.org/reverse', {
      params: { lat: String(lat), lon: String(lon), format: 'jsonv2', zoom: '5', 'accept-language': 'pt-BR' },
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      timeout: 10000,
    })) as Obj;
    const a = (r.address ?? {}) as Obj;
    const uf = ufFromGeocode(a['ISO3166-2-lvl4'] as string, a.state as string);
    if (uf) return uf;
  } catch {
    /* tenta a reserva */
  }
  const r = (await http.json('https://api.bigdatacloud.net/data/reverse-geocode-client', {
    params: { latitude: String(lat), longitude: String(lon), localityLanguage: 'pt' },
    timeout: 10000,
  })) as Obj;
  return ufFromGeocode(r.principalSubdivisionCode as string, r.principalSubdivision as string);
}

/**
 * Descobre o estado pelo GPS (localização aproximada basta).
 * prompt=false: só usa se a permissão já foi dada (não incomoda o usuário).
 */
export async function detectUf(prompt: boolean): Promise<UfResult> {
  try {
    if (isNative) {
      let p = await Geolocation.checkPermissions();
      const ok = () => p.coarseLocation === 'granted' || p.location === 'granted';
      if (!ok()) {
        if (!prompt) return { uf: null, reason: 'denied' };
        p = await Geolocation.requestPermissions({ permissions: ['coarseLocation'] });
        if (!ok()) return { uf: null, reason: 'denied' };
      }
    }
    const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 15000, maximumAge: 30 * 60_000 });
    const uf = await reverse(pos.coords.latitude, pos.coords.longitude);
    return uf ? { uf } : { uf: null, reason: 'unavailable' };
  } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    return { uf: null, reason: /denied|permission/i.test(msg) ? 'denied' : 'unavailable' };
  }
}

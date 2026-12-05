import { Notify } from 'quasar';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Clipboard } from '@capacitor/clipboard';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { money } from '@/services/text';
import type { Deal } from '@/services/types';

const native = Capacitor.isNativePlatform();

export function tap(style: 'light' | 'medium' = 'light') {
  if (!native) return;
  void Haptics.impact({ style: style === 'light' ? ImpactStyle.Light : ImpactStyle.Medium }).catch(() => undefined);
}

export function toast(message: string, icon?: string) {
  Notify.create({ message, classes: 'g-toast', ...(icon ? { icon } : {}) });
}

export async function openUrl(url: string) {
  tap();
  if (native) {
    await Browser.open({ url, toolbarColor: '#0D1513' });
  } else {
    window.open(url, '_blank', 'noopener');
  }
}

export async function copyText(text: string, message = 'Copiado') {
  try {
    if (native) await Clipboard.write({ string: text });
    else await navigator.clipboard.writeText(text);
    tap('medium');
    toast(message, 'content_copy');
  } catch {
    toast('Não deu para copiar. Segure o texto para copiar manualmente.');
  }
}

export async function shareDeal(d: Deal) {
  const url = d.storeUrl && !d.storeUrl.includes('promobit.com.br/Redirect') ? d.storeUrl : d.dealUrl;
  const text = `${d.title}\n${money(d.price)} na ${d.storeName}${d.coupon ? `\nCupom: ${d.coupon}` : ''}`;
  try {
    if (native) {
      await Share.share({ title: d.title, text, url, dialogTitle: 'Compartilhar oferta' });
    } else if (navigator.share) {
      await navigator.share({ title: d.title, text, url });
    } else {
      await copyText(`${text}\n${url}`, 'Link copiado');
    }
  } catch {
    /* usuário cancelou */
  }
}

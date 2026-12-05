// @vitest-environment happy-dom
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { _pelando } from '../src/services/sources/pelando';
import { _promobit } from '../src/services/sources/promobit';
import { mergeDeals } from '../src/services/sources/deal';

// Amostras reais gravadas (opcional): defina FIXTURES=/caminho com pelando_feed.json e promobit_next_data.json
const FIX = process.env.FIXTURES ?? '';

const astroDeal = {
  id: [0, 'abc-1'],
  slug: [0, 'kit-6-cerveja-heineken-350ml-1a2b'],
  title: [0, 'Kit 6 Cerveja Heineken 350ml'],
  price: [0, 29.9],
  discountPercentage: [0, 25],
  status: [0, 'active'],
  kind: [0, 'promotion'],
  temperature: [0, 812],
  store: [0, { name: [0, 'Amazon'], slug: [0, 'amazon'] }],
  imageUrl: [0, 'https://media.pelando.com.br/x.jpg'],
  sourceUrl: [0, 'https://www.amazon.com.br/dp/B000'],
  firstApprovedAt: [0, '2026-12-05T02:00:00.000Z'],
};

describe('Pelando', () => {
  it('lê ofertas das astro-islands', () => {
    const props = JSON.stringify({ initialDeals: [1, [[0, astroDeal]]] }).replace(/"/g, '&quot;');
    const html = `<html><body><astro-island uid="x" props="${props}"></astro-island></body></html>`;
    const deals = _pelando.fromHtml(html);
    expect(deals).toHaveLength(1);
    const d = deals[0]!;
    expect(d.storeKey).toBe('amazon');
    expect(d.pack.units).toBe(6);
    expect(d.unitPrice).toBeCloseTo(4.98, 2);
    expect(d.oldPrice).toBeCloseTo(39.87, 2);
    expect(d.storeUrl).toContain('amazon.com.br');
  });

  it('cai para os cards do HTML se não houver JSON', () => {
    const html = `<ul><li><div class="_deal-card_abc"><h3><a href="/d/fone-jbl-1" data-deal-id="d1">Fone JBL Tune 520BT</a></h3>
      <span class="_deal-card-stamp_x">R$ 199,90</span><div class="_deal-card-store_y"><strong>Mercado Livre</strong></div>
      <div class="_deal-card-temperature_z"><span>430</span></div></div></li></ul>`;
    const [d] = _pelando.fromHtml(html);
    expect(d?.price).toBe(199.9);
    expect(d?.storeKey).toBe('mercadolivre');
    expect(d?.heat).toBe(430);
  });

  it.skipIf(!existsSync(`${FIX}/pelando_feed.json`))('amostra real da API', () => {
    const raw = JSON.parse(readFileSync(`${FIX}/pelando_feed.json`, 'utf8'));
    const deals = raw.data.deals.map(_pelando.toDeal).filter(Boolean);
    expect(deals.length).toBeGreaterThan(20);
    for (const d of deals) {
      expect(d.price).toBeGreaterThan(0);
      expect(d.dealUrl).toMatch(/^https:\/\/www\.pelando\.com\.br\/d\//);
    }
    console.log('pelando lojas:', [...new Set(deals.map((d: { storeName: string }) => d.storeName))].join(', '));
  });
});

describe('Promobit', () => {
  it.skipIf(!existsSync(`${FIX}/promobit_next_data.json`))('amostra real do __NEXT_DATA__', () => {
    const json = readFileSync(`${FIX}/promobit_next_data.json`, 'utf8');
    const deals = _promobit.fromHtml(`<html><body><script id="__NEXT_DATA__" type="application/json">${json}</script></body></html>`);
    expect(deals.length).toBeGreaterThan(10);
    const d = deals[0]!;
    expect(d.image).toMatch(/^https:\/\/i\.promobit\.com\.br\/268\//);
    expect(d.dealUrl).toMatch(/^https:\/\/www\.promobit\.com\.br\/oferta\//);
    console.log('promobit lojas:', [...new Set(deals.map((x) => `${x.storeName}(${x.storeKey})`))].join(', '));
    console.log('kits:', deals.filter((x) => x.pack.label).map((x) => `${x.pack.label} | ${x.title}`));
  });
});

describe('junção de fontes', () => {
  it('junta a mesma oferta do Pelando e do Promobit', () => {
    const base = _promobit.toDeal({ offerId: 9, offerTitle: 'Kit 6 Cerveja Heineken 350ml', offerPrice: 29.9, storeName: 'Amazon', offerSlug: 'x-9', offerLikes: 10 })!;
    const props = JSON.stringify({ initialDeals: [1, [[0, astroDeal]]] }).replace(/"/g, '&quot;');
    const [pel] = _pelando.fromHtml(`<astro-island props="${props}"></astro-island>`);
    const merged = mergeDeals([base], [pel!]);
    expect(merged).toHaveLength(1);
    expect(merged[0]!.source).toBe('pelando');
    expect(merged[0]!.alsoOn).toEqual(['promobit']);
  });
});

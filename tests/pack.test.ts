import { describe, expect, it } from 'vitest';
import { parsePack, unitPriceOf, measurePriceOf } from '../src/services/pack';
import { parseQuery, matchesQuery } from '../src/services/text';
import { resolveStore } from '../src/services/stores';

const cases: Array<[string, Partial<ReturnType<typeof parsePack>>]> = [
  ['Kit 6 Cerveja Heineken Long Neck 330ml', { units: 6, label: '6 un', measure: { total: 1.98, unit: 'L' } }],
  ['Kit com 10 pares de meias esportivas', { units: 10, label: '10 pares' }],
  ['Papel Higiênico Neve Folha Tripla 32 rolos', { units: 32, label: '32 rolos' }],
  ['Água Mineral 12x500ml', { units: 12, measure: { total: 6, unit: 'L' } }],
  ['6x Água de coco 1L', { units: 6, measure: { total: 6, unit: 'L' } }],
  ['Leve 3 pague 2 Camisetas Básicas', { units: 3 }],
  ['Camiseta básica algodão várias cores', { units: null, variations: true }],
  ['Tênis Nike Revolution 7 do 38 ao 44', { variations: true }],
  ['Jogo de Panelas Tramontina 10 peças', { units: null, label: '10 peças', measure: null }],
  ['Fritadeira Air Fryer Mondial 4L', { units: null, measure: null }],
  ['Smartphone Samsung Galaxy A16 128GB 4GB RAM', { units: null, label: null, measure: null }],
  ['Monitor LG 27" IPS 2x HDMI 100Hz', { units: null, label: null }],
  ['Kit 2 em 1 Shampoo e Condicionador 400ml', { units: null }],
  ['Parcelado em 12x sem juros Notebook Dell', { units: null }],
  ['Café Pilão Torrado e Moído 500g', { units: null, measure: { total: 0.5, unit: 'kg' } }],
  ['Fralda Pampers Confort Sec M 80 unidades', { units: 80, label: '80 un' }],
  ['Kit 3 Cuecas Boxer Lupo', { units: 3, label: '3 cuecas' }],
  ['Cápsulas Nescafé Dolce Gusto 30 cápsulas', { units: 30 }],
];

describe('parsePack', () => {
  for (const [title, expected] of cases) {
    it(title, () => {
      const p = parsePack(title);
      for (const [k, v] of Object.entries(expected)) expect(p[k as keyof typeof p], k).toEqual(v);
    });
  }

  it('preço por unidade e por litro', () => {
    const p = parsePack('Kit 6 Cerveja Heineken 350ml');
    expect(unitPriceOf(30, p)).toBe(5);
    expect(measurePriceOf(21, p)).toBeCloseTo(10, 5);
  });

  it('"a partir de" vira variação', () => {
    expect(parsePack('Tênis Adidas', true).variations).toBe(true);
  });
});

describe('busca', () => {
  it('aceita frase e exclusão', () => {
    const q = parseQuery('ssd 1tb -usado "nvme gen4"');
    expect(q.include).toEqual(['ssd', '1tb', 'nvme gen4']);
    expect(q.exclude).toEqual(['usado']);
    expect(matchesQuery('SSD Kingston 1TB NVMe Gen4', q)).toBe(true);
    expect(matchesQuery('SSD 1TB NVMe Gen4 usado', q)).toBe(false);
  });
});

describe('lojas', () => {
  it('normaliza nomes', () => {
    expect(resolveStore('Magazine Luiza').key).toBe('magalu');
    expect(resolveStore('Mercado Livre').key).toBe('mercadolivre');
    expect(resolveStore('Amazon Marketplace').key).toBe('amazon');
    expect(resolveStore('Loja do Zé').key).toBe('x-loja-do-ze');
  });
});

describe('peças', () => {
  it('kit de roupas em peças conta como unidades', () => {
    expect(parsePack('Kit Camiseta Hering C 3 Peças Masculina').units).toBe(3);
  });
  it('jogo de panelas não', () => {
    expect(parsePack('Jogo de Panelas Casambiente 8 Peças').units).toBe(null);
  });
});

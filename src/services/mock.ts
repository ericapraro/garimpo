/** Ofertas de exemplo, usadas só no modo demonstração (navegador sem proxy). */
import { makeDeal, type RawDeal } from './sources/deal';
import type { Deal } from './types';

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

const raw: Array<Omit<RawDeal, 'dealUrl'> & { dealUrl?: string }> = [
  { source: 'pelando', rawId: 'm1', title: 'Kit 6 Cerveja Heineken Long Neck 330ml', price: 29.9, discountPct: 32, storeName: 'Amazon', heat: 1240, publishedAt: ago(4), storeUrl: 'https://www.amazon.com.br' },
  { source: 'pelando', rawId: 'm2', title: 'Fone de Ouvido Bluetooth JBL Tune 520BT', price: 199.9, oldPrice: 299, storeName: 'Mercado Livre', heat: 830, publishedAt: ago(11), coupon: 'JBLTUNE20', freeShipping: true, storeUrl: 'https://www.mercadolivre.com.br' },
  { source: 'promobit', rawId: 'm3', title: 'Camiseta Básica Algodão Hering várias cores', price: 34.99, oldPrice: 59.99, storeName: 'Shopee', heat: 41, publishedAt: ago(18), startingAt: true },
  { source: 'pelando', rawId: 'm4', title: 'SSD Kingston NV3 1TB NVMe M.2 PCIe Gen4', price: 389.9, discountPct: 22, storeName: 'KaBuM!', heat: 610, publishedAt: ago(26), storeUrl: 'https://www.kabum.com.br' },
  { source: 'promobit', rawId: 'm5', title: 'Papel Higiênico Neve Folha Dupla 32 rolos', price: 52.9, oldPrice: 74.9, storeName: 'Amazon', heat: 58, publishedAt: ago(35), freeShipping: true },
  { source: 'pelando', rawId: 'm6', title: 'Mini Projetor Portátil HY300 Android Wi-Fi 4K', price: 219.53, discountPct: 64, storeName: 'AliExpress', heat: 455, publishedAt: ago(42), coupon: 'BRAE30', storeUrl: 'https://pt.aliexpress.com' },
  { source: 'pelando', rawId: 'm7', title: 'Kit com 10 pares de meias esportivas cano médio', price: 49.9, storeName: 'Shopee', heat: 320, publishedAt: ago(55), storeUrl: 'https://shopee.com.br' },
  { source: 'promobit', rawId: 'm8', title: 'Smartphone Samsung Galaxy A56 5G 256GB 8GB RAM', price: 1799, oldPrice: 2499, storeName: 'Magazine Luiza', heat: 77, publishedAt: ago(63) },
  { source: 'pelando', rawId: 'm9', title: 'Café Torrado e Moído Pilão Tradicional 500g', price: 17.49, discountPct: 18, storeName: 'Mercado Livre', heat: 270, publishedAt: ago(80), storeUrl: 'https://www.mercadolivre.com.br' },
  { source: 'pelando', rawId: 'm10', title: 'Air Fryer Mondial Family 4L 1500W', price: 279.9, oldPrice: 449.9, storeName: 'Casas Bahia', heat: 980, publishedAt: ago(95), freeShipping: true, storeUrl: 'https://www.casasbahia.com.br' },
  { source: 'promobit', rawId: 'm11', title: 'Água Mineral sem gás 12x500ml', price: 15.9, storeName: 'Amazon', heat: 22, publishedAt: ago(120) },
  { source: 'pelando', rawId: 'm12', title: 'Tênis Olympikus Corre 3 Masculino do 38 ao 44', price: 249.99, discountPct: 37, storeName: 'Netshoes', heat: 510, publishedAt: ago(140), coupon: 'CORRE15', storeUrl: 'https://www.netshoes.com.br' },
  { source: 'promobit', rawId: 'm13', title: 'Controle Sem Fio Xbox Series Carbon Black', price: 359, oldPrice: 499, storeName: 'Amazon', heat: 152, publishedAt: ago(170), tags: ['AMAZON PRIME'] },
  { source: 'promobit', rawId: 'm14', title: 'Fralda Pampers Confort Sec G 80 unidades', price: 89.9, oldPrice: 129.9, storeName: 'Mercado Livre', heat: 35, publishedAt: ago(200), coupon: 'FRALDA10' },
  { source: 'pelando', rawId: 'm15', title: 'Cabo USB-C 1m Baseus 100W', price: 12.38, discountPct: 55, storeName: 'AliExpress', heat: 190, publishedAt: ago(230), storeUrl: 'https://pt.aliexpress.com' },
  { source: 'pelando', rawId: 'm16', title: 'Leve 3 pague 2 Cuecas Boxer Lupo Microfibra', price: 59.8, storeName: 'Shopee', heat: 140, publishedAt: ago(260), storeUrl: 'https://shopee.com.br' },
  { source: 'promobit', rawId: 'm17', title: 'Monitor LG UltraGear 27" IPS 180Hz 1ms', price: 899, oldPrice: 1299, storeName: 'KaBuM!', heat: 64, publishedAt: ago(300) },
  { source: 'pelando', rawId: 'm19', title: '[REGIONAL] Sabão em Pó Omo Lavagem Perfeita 2,2kg [SP]', price: 19.9, discountPct: 41, storeName: 'Carrefour', heat: 640, publishedAt: ago(7), storeUrl: 'https://www.carrefour.com.br' },
  { source: 'pelando', rawId: 'm20', title: '[RJ] Kit Cerveja Brahma Duplo Malte 12 latas 350ml', price: 36.9, discountPct: 25, storeName: 'Americanas', heat: 380, publishedAt: ago(9), storeUrl: 'https://www.americanas.com.br' },
  { source: 'pelando', rawId: 'm21', title: '(Regional) Arroz Tio João Tipo 1 5kg', price: 22.9, storeName: 'Amazon', heat: 450, publishedAt: ago(14), storeUrl: 'https://www.amazon.com.br' },
  { source: 'pelando', rawId: 'm18', title: 'Whey Protein Concentrado Growth 1kg', price: 99.9, discountPct: 28, storeName: 'Mercado Livre', heat: 700, publishedAt: ago(340), freeShipping: true, storeUrl: 'https://www.mercadolivre.com.br' },
];

export function mockDeals(): Deal[] {
  return raw
    .map((r) => makeDeal({ ...r, dealUrl: r.dealUrl ?? (r.source === 'pelando' ? 'https://www.pelando.com.br' : 'https://www.promobit.com.br') }))
    .filter((d): d is Deal => !!d);
}

import { describe, expect, it } from 'vitest';
import { parseConditions, regionFit, regionFromText, regionFromTitle, ufFromGeocode } from '../src/services/region';

describe('região no título', () => {
  const cases: Array<[string, boolean, string[]]> = [
    ['[REGIONAL] Amaciante Concentrado Downy 3 L', true, []],
    ['[SP][Estoque regional] Whey piracanjuba', true, ['SP']],
    ['(REGIONAL) Kit Achocolatado Nescau 1,02Kg', true, []],
    ['Cerveja Heineken 350ml válido para SP', true, ['SP']],
    ['Arroz Tio João 5kg [SP/RJ]', true, ['SP', 'RJ']],
    ['Kit Pneus Aro 15 - RJ', true, ['RJ']],
    ['Capinha para iPhone SE 2022', false, []],
    ['Protetor para pé de mesa', false, []],
    ['Camisa São Paulo FC 2025', false, []],
    ['Smartphone Samsung Galaxy A56 5G', false, []],
    ['Fone JBL - PRETO', false, []],
    ['[APP] Tênis Olympikus', false, []],
  ];
  for (const [title, regional, ufs] of cases) {
    it(title, () => {
      const r = regionFromTitle(title);
      expect(r.regional).toBe(regional);
      expect(r.ufs.sort()).toEqual(ufs.sort());
    });
  }
});

describe('região na descrição', () => {
  it('estoque regional com cidade', () => {
    const r = regionFromText('🚨Estoque Regional consulte sua Região, preços podem variar.\nGuarulhos SP\nMínimo de compras 30 reais!!');
    expect(r).toEqual({ regional: true, ufs: ['SP'] });
  });
  it('"para" não vira Pará e "Casas Bahia" não vira BA', () => {
    const r = regionFromText('Preço regional, confira para o seu CEP na Casas Bahia');
    expect(r).toEqual({ regional: true, ufs: [] });
  });
  it('SE em caixa alta não vira Sergipe', () => {
    expect(regionFromText('ESTOQUE REGIONAL, VEJA SE TEM NO SEU CEP').ufs).toEqual([]);
  });
  it('texto sem falar de região é ignorado', () => {
    expect(regionFromText('Ótimo fone, SP é onde eu moro').regional).toBe(false);
  });
});

describe('encaixe com o estado do usuário', () => {
  it('compara', () => {
    expect(regionFit({ regional: true, ufs: ['SP'] }, 'PR')).toBe('other');
    expect(regionFit({ regional: true, ufs: ['SP'] }, 'SP')).toBe('mine');
    expect(regionFit({ regional: true, ufs: [] }, 'SP')).toBe('unknown');
    expect(regionFit({ regional: false, ufs: [] }, 'SP')).toBe('none');
  });
  it('geocode', () => {
    expect(ufFromGeocode('BR-PR', null)).toBe('PR');
    expect(ufFromGeocode(null, 'Pará')).toBe('PA');
    expect(ufFromGeocode(null, 'Rio Grande do Sul')).toBe('RS');
  });
});

describe('condições do preço', () => {
  it('tags do Promobit e colchetes', () => {
    expect(parseConditions('Tênis Nike', ['AMAZON PRIME', 'Frete Grátis'])).toEqual(['Só com Prime']);
    expect(parseConditions('[APP] Pizza iFood')).toEqual(['Só no app da loja']);
    expect(parseConditions('[1ª compra] Fralda Pampers')).toEqual(['Só na 1ª compra']);
    expect(parseConditions('Smart TV LG 50"')).toEqual([]);
  });
});

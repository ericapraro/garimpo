# Garimpo

App Android de promoções: Mercado Livre, Amazon, Shopee, AliExpress, Magalu, KaBuM! e qualquer outra loja que apareça no **Pelando** e no **Promobit**.

Vue 3 + Quasar + TypeScript + Pinia, empacotado com Capacitor 9.

## O que faz

- Lista de ofertas das duas fontes, juntando repetidas (mesma oferta postada nos dois lugares vira uma só)
- **Filtro por loja** na barra do topo (as 4 principais fixas + as que mais aparecem no momento) e na tela de filtros (todas)
- **Kits e variações**: lê o título e entende `Kit 6`, `12x500ml`, `32 rolos`, `10 pares`, `Leve 3 pague 2`, `várias cores`, `do 38 ao 44`, "a partir de"
  - mostra preço por unidade (`R$ 4,98 cada`) e por kg/litro quando faz sentido
  - ordenação por **preço por unidade**, filtro "só kits" / "sem kits", esconder "a partir de"
- **Preço regional**: lê o estado pela localização do aparelho (ou você escolhe nos filtros) e marca ofertas regionais. As de outro estado (ex.: "[SP]") ficam escondidas; as sem estado ganham o aviso "Preço regional". No detalhe aparece a descrição de quem postou e o que fazer (conferir com seu CEP)
- **Condições do preço**: "Só com Prime", "Só no app", "Só na 1ª compra"... (tags do Promobit e marcações no título)
- Busca com `-exclusão` e `"frase exata"`: `ssd 1tb -usado "nvme"`
- Filtros de preço, desconto mínimo, só cupom, só frete grátis, palavras para esconder (`usado`, `vitrine`...)
- Ordenar por recentes, mais quentes, menor preço, maior desconto, preço por unidade
- Detalhe em bottom sheet: abrir na loja, copiar cupom, salvar, compartilhar
- Salvos: ofertas e buscas
- Puxar para atualizar, rolagem infinita, cache para abrir instantâneo, botão voltar do Android fecha os painéis

## Gerar o APK (sem instalar nada)

1. Crie um repositório no GitHub e suba esta pasta:
   ```bash
   git init && git add . && git commit -m "Garimpo"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/garimpo.git
   git push -u origin main
   ```
2. O workflow **APK Android** roda sozinho (aba *Actions*, ~5 min).
3. Baixe o `garimpo.apk` em **Releases** (direto pelo celular) ou no artifact do workflow.
4. No Android, permita instalar apps de fontes desconhecidas para o navegador/arquivos e abra o APK.

Cada push na `main` gera um APK novo em Releases.

## Rodar no computador

```bash
npm install
npm run dev          # abre no navegador; o proxy do Vite contorna o CORS das fontes
npm test             # testes do leitor de kits, busca e parsers
```

Com Android Studio instalado:

```bash
npm run android:sync # build web + copia pro projeto Android
npm run android:open # abre no Android Studio (Run ▶ no celular via USB)
```

Abrindo `dist/spa` num servidor qualquer (sem o proxy), o app entra em modo demonstração com ofertas de exemplo. Para forçar: `?demo` na URL.

## Onde mexer

| O quê | Arquivo |
| --- | --- |
| Paleta, fontes, tokens | `src/css/app.scss`, `src/css/quasar.variables.scss` |
| Lojas conhecidas (nome, cor, slug do Promobit) | `src/services/stores.ts` |
| Detecção de kits/variações | `src/services/pack.ts` (+ `tests/pack.test.ts`) |
| Preço regional, condições, estado | `src/services/region.ts`, `src/services/location.ts` (+ `tests/region.test.ts`) |
| Leitura do Pelando / Promobit | `src/services/sources/` |
| Filtros e ordenação | `src/services/filter.ts` |
| Tela principal | `src/pages/DealsPage.vue` |
| Ícone e splash | `android/app/src/main/res/` |

## Sobre as fontes

- **Pelando**: HTML de `/recentes` e `/busca/<termo>` (JSON embutido nas ilhas Astro), com a API interna `api-web.pelando.com.br/feed/highlights` de reserva.
- **Promobit**: JSON do Next.js na home e em `/promocoes/loja/<loja>/`. A API e a busca do Promobit são proibidas no `robots.txt`, então a busca por texto do Promobit é feita no próprio app, sobre o que foi carregado.

Nenhuma das duas tem API pública oficial: se mudarem o site, o parser pode precisar de ajuste. O app falha de forma isolada (se uma fonte cair, mostra a outra e avisa).

O que aparece são as promoções que a comunidade postou, não o catálogo inteiro de cada loja.

**Preço regional:** as fontes publicam um único preço, o de quem postou. Não existe "o preço da sua região" nos dados, então o app não corrige o valor: ele identifica a oferta regional, compara com o seu estado e esconde ou avisa. O valor certo só aparece na loja, com o seu CEP.

A localização é aproximada e só serve para descobrir o estado (via OpenStreetMap/Nominatim). Nada é enviado para outro lugar.

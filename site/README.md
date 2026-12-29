# Copa do Mundo: inscrição e sorteio

Site para organizar uma Copa de 32 jogadores no FIFA 16. As pessoas se inscrevem com o Discord, o admin conduz a cerimônia de sorteio em 3D e, no fim, baixa um arquivo com os grupos prontos para o programa da raiz deste repositório.

- **Inscrição**: login com Discord e escolha de apelido. As vagas que sobram viram bots.
- **Cerimônia**: Three.js, com telão. Primeiro cada jogador recebe uma seleção, depois os potes definem os grupos.
- **Admin**: edita e apaga inscritos, tira as bolinhas, desfaz a última e copia o link da cerimônia para o OBS.
- **Arquivo dos grupos**: baixe `copa-do-mundo.db` no admin e use **Importar torneio do site…** no programa.

## Pastas

| Pasta | O que é |
|---|---|
| `src/` | O site (Next.js + SQLite) |
| `public/` | Bandeiras e a cerimônia já compilada |
| `scripts/` | Gera o hash da senha do admin |
| `cerimonia/` | Código-fonte da cerimônia 3D. Só é preciso para mudar a cerimônia |

## Rodar no PC

Precisa do Node.js 22 ou mais novo.

```bash
cd site
npm install
cp .env.example .env.development.local   # preencha; DEV_LOGIN=1 libera um login de teste
npm run dev                              # http://localhost:3001/fifa
```

A senha do admin vai no `.env` como hash: `node scripts/hash-password.mjs "sua-senha"`.

Depois de mexer em `cerimonia/`, gere a cerimônia de novo:

```bash
cd site/cerimonia
npm install
npm run build
```

## Publicar

O site roda em `/fifa` (`basePath` em `next.config.ts` e `BASE` em `src/lib/caminho.ts`).

1. Crie um app no Discord Developer Portal e cadastre o redirect `https://seu-dominio/fifa/auth/callback`.
2. Crie `.env` a partir do `.env.example`, com `SITE_URL=https://seu-dominio`.
3. Rode `npm ci`, `npm run build` e `npm start`, atrás de um proxy com HTTPS.

Os inscritos ficam em `dados/`. Essa pasta e os arquivos `.env` não vão para o git: faça backup dela e não a apague ao atualizar.

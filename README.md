# desp · Orçado × Realizado

Site de controle de despesas mensais: você cadastra receitas e contas fixas com o valor **orçado** e vai lançando o **realizado** durante o mês.

- HTML/CSS/JS puro, sem build e sem dependências — funciona direto no GitHub Pages.
- Dados ficam no navegador (`localStorage`); opcionalmente sincronizam entre aparelhos via **Gist secreto** da sua conta GitHub.
- Instalável no celular (PWA) e funciona offline.

## Publicar no GitHub Pages
Settings → Pages → *Build and deployment* → Source: **Deploy from a branch** → escolha a branch e a pasta **/ (root)** → Save.
O site fica em `https://<usuario>.github.io/desp/`.

## Sincronizar celular e PC
1. No app: ⚙ → *Gere um token clássico no GitHub* (link já vem só com a permissão `gist`; escolha *No expiration*).
2. Cole o token e clique em **Conectar**. Os dados vão para um Gist secreto (`desp-data.json`).
3. No outro aparelho: ⚙ → **Copiar link p/ outro aparelho** e abra o link nele. O link contém o token — envie só para você.

A mesclagem é automática (por conta e por lançamento), então editar em dois aparelhos não perde dados.

## Backup
⚙ → *Exportar backup* gera um `.json`; *Importar backup* mescla um arquivo no que já existe.

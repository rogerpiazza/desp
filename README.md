# desp · Orçado × Realizado

Site de controle de despesas mensais: cadastre receitas e contas fixas com o valor **orçado** e vá lançando o **realizado** durante o mês.

- HTML/CSS/JS puro, sem build e sem dependências — roda direto no GitHub Pages.
- Funciona no navegador do celular (e instala como app: *Adicionar à tela inicial*), inclusive offline.
- Os dados ficam no aparelho e, com o Supabase configurado, sincronizam entre celular e PC com login por e-mail/senha.

## Publicar (GitHub Pages)
Settings → Pages → Source: **Deploy from a branch** → `main` / `/ (root)`.

## Ligar o Supabase (uma vez)
1. Crie um projeto grátis em [supabase.com](https://supabase.com).
2. **SQL Editor** → cole o conteúdo de [`supabase/setup.sql`](supabase/setup.sql) → **Run**. Cria a tabela `budgets` com RLS (cada usuário só enxerga a própria linha).
3. **Authentication → Users → Add user → Create new user**: informe e-mail e senha e marque **Auto Confirm User**.
4. **Authentication → Sign In / Providers**: desligue **Allow new users to sign up** (ninguém além de você consegue criar conta).
5. **Project Settings → API**: copie a **Project URL** e a chave **anon / publishable** para [`config.js`](config.js) e faça commit.
   A anon key é pública por design; quem protege os dados é o login + RLS. **Nunca** use a chave `service_role`/`secret`.

Depois é só abrir o site em cada aparelho e entrar com o e-mail e a senha.

### Como a sincronização funciona
Cada usuário tem uma linha em `budgets` com o orçamento inteiro em `data` (jsonb) e um `version`. O app baixa, **mescla por conta e por lançamento** (o mais recente vence, exclusões são preservadas) e grava com trava otimista (`version`). Editar em dois aparelhos ao mesmo tempo não perde dados, e a mescla roda de novo se houver conflito.

## Backup
⚙ → *Exportar backup* gera um `.json`; *Importar backup* mescla um arquivo no que já existe.

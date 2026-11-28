# Configuração local do Supabase

1. Copie `.env.example` para `.env.local` na raiz do projeto.
2. Em `.env.local`, substitua `COLE_SUA_CHAVE_SB_PUBLISHABLE_AQUI` pela sua chave `sb_publishable_...`.
3. Nunca coloque `secret key`, `service_role`, senha do banco ou tokens privados em variáveis `VITE_*`, no GitHub ou no navegador.
4. Confirme que `.env.local` está listado no `.gitignore` antes de fazer commit.
5. Reinicie o servidor de desenvolvimento após alterar as variáveis.

A URL do projeto foi montada a partir do Project Reference informado. A chave publishable é destinada ao uso no cliente, desde que RLS e políticas estejam corretamente configuradas.

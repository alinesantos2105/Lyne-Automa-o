# Configuração do Supabase

## 1. Criar o projeto
1. Acesse https://supabase.com/dashboard.
2. Crie um projeto chamado **Lyne Automação**.
3. Guarde a senha do banco em um local seguro.

## 2. Criar as tabelas
1. No painel do Supabase, abra **SQL Editor**.
2. Abra o arquivo `supabase/migrations/202611280001_initial_schema.sql` deste repositório.
3. Copie todo o conteúdo, cole no SQL Editor e execute.
4. Confirme em **Table Editor** que as tabelas foram criadas.

O script ativa Row Level Security (RLS) e aplica políticas para que cada conta só acesse os próprios dados.

## 3. Configurar as chaves no ambiente local
1. No Supabase, abra **Project Settings → API** (ou **Data API**, conforme a versão do painel).
2. Copie a Project URL e a chave publicável (anon/public).
3. Na raiz do projeto, crie um arquivo chamado `.env.local`, usando `.env.example` como modelo.
4. Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

Nunca coloque a chave `service_role` no frontend, no GitHub ou em variáveis com prefixo `VITE_`.

## 4. Próxima integração
O cliente Supabase já está preparado em `src/lib/supabase.ts`. A conexão só será considerada ativa depois de inserir as credenciais válidas e testar autenticação e consultas.

## Segurança
- Mantenha RLS habilitado.
- Use somente a chave publicável no navegador.
- Operações privilegiadas e chamadas de IA devem passar por funções server-side/Edge Functions com segredos guardados no ambiente seguro.

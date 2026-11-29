import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: corsHeaders })

  const url = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const authorization = request.headers.get('Authorization') || ''
  const token = authorization.replace(/^Bearer\s+/i, '')
  if (!token) return Response.json({ error: 'Não autenticado.' }, { status: 401, headers: corsHeaders })

  const authClient = createClient(url, anonKey)
  const { data: { user }, error: authError } = await authClient.auth.getUser(token)
  if (authError || !user) return Response.json({ error: 'Sessão inválida.' }, { status: 401, headers: corsHeaders })

  const body = await request.json().catch(() => null)
  if (!body?.subscription?.endpoint || !body?.subscription?.keys?.p256dh || !body?.subscription?.keys?.auth) {
    return Response.json({ error: 'Assinatura de notificação inválida.' }, { status: 400, headers: corsHeaders })
  }

  const admin = createClient(url, serviceRoleKey)
  const { error } = await admin.from('push_subscriptions').upsert({
    user_id: user.id,
    endpoint: body.subscription.endpoint,
    subscription: body.subscription,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'endpoint' })

  if (error) return Response.json({ error: 'Não foi possível salvar a permissão de notificação.' }, { status: 500, headers: corsHeaders })
  return Response.json({ ok: true }, { headers: corsHeaders })
})

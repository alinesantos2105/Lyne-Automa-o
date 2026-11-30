import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: corsHeaders })

const requiredEnv = (name: string) => {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Secret ${name} não configurado.`)
  return value
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) return json({ error: 'Configuração interna do Supabase ausente.' }, 500)

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const url = new URL(request.url)
  const redirectUri = `${supabaseUrl}/functions/v1/instagram-oauth`

  try {
    // The Meta redirects back here with ?code=...&state=...
    if (request.method === 'GET' && url.searchParams.has('code')) {
      const code = url.searchParams.get('code')
      const state = url.searchParams.get('state')
      const metaError = url.searchParams.get('error_description') || url.searchParams.get('error')
      if (metaError) { const safeError = metaError.replace(/[&<>\"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;' }[char] || char)); return new Response(`<h2>Conexão não autorizada</h2><p>${safeError}</p>`, { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } }) }
      if (!code || !state) return new Response('Parâmetros OAuth ausentes.', { status: 400 })

      const { data: stateRow, error: stateError } = await admin
        .from('instagram_oauth_states')
        .select('user_id, expires_at')
        .eq('state', state)
        .maybeSingle()
      if (stateError || !stateRow || new Date(stateRow.expires_at).getTime() < Date.now()) {
        return new Response('Solicitação de conexão expirada ou inválida. Volte à Lyne e tente novamente.', { status: 400 })
      }
      await admin.from('instagram_oauth_states').delete().eq('state', state)

      const appId = requiredEnv('INSTAGRAM_APP_ID')
      const appSecret = requiredEnv('INSTAGRAM_APP_SECRET')
      const tokenForm = new URLSearchParams({
        client_id: appId,
        client_secret: appSecret,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code,
      })
      const shortResponse = await fetch('https://api.instagram.com/oauth/access_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: tokenForm,
      })
      const shortData = await shortResponse.json()
      if (!shortResponse.ok || !shortData.access_token) {
        console.error('Instagram token exchange failed:', shortData)
        throw new Error('A Meta não concluiu a troca do código de autorização.')
      }

      const longUrl = new URL('https://graph.instagram.com/access_token')
      longUrl.searchParams.set('grant_type', 'ig_exchange_token')
      longUrl.searchParams.set('client_secret', appSecret)
      longUrl.searchParams.set('access_token', shortData.access_token)
      const longResponse = await fetch(longUrl)
      const longData = await longResponse.json()
      if (!longResponse.ok || !longData.access_token) {
        console.error('Instagram long-lived token exchange failed:', longData)
        throw new Error('Não foi possível obter o token de longa duração do Instagram.')
      }

      const { error: saveError } = await admin.from('instagram_connections').upsert({
        user_id: stateRow.user_id,
        instagram_user_id: String(shortData.user_id),
        access_token: longData.access_token,
        token_expires_at: new Date(Date.now() + Number(longData.expires_in || 5184000) * 1000).toISOString(),
        connected_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })
      if (saveError) throw saveError

      return new Response(
        '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Instagram conectado</title><body style="font-family:Arial,sans-serif;background:#111;color:#fff;padding:32px;text-align:center"><h2>Instagram conectado à Lyne!</h2><p>Autorização concluída. Você já pode fechar esta aba e voltar à Lyne Automação.</p></body></html>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
      )
    }

    // Starting OAuth requires a valid signed-in Lyne user.
    if (request.method !== 'POST') return json({ error: 'Método não permitido.' }, 405)
    const authorization = request.headers.get('Authorization') || ''
    const jwt = authorization.replace(/^Bearer\s+/i, '')
    if (!jwt) return json({ error: 'Faça login na Lyne antes de conectar o Instagram.' }, 401)
    const { data: authData, error: authError } = await admin.auth.getUser(jwt)
    if (authError || !authData.user) return json({ error: 'Sessão inválida. Entre novamente na Lyne.' }, 401)

    const body = await request.json().catch(() => ({}))
    if (body?.action === 'status') {
      const { data: connection, error: connectionError } = await admin.from('instagram_connections').select('instagram_user_id, token_expires_at').eq('user_id', authData.user.id).maybeSingle()
      if (connectionError) throw connectionError
      const valid = Boolean(connection?.instagram_user_id && connection?.token_expires_at && new Date(connection.token_expires_at).getTime() > Date.now())
      return json({ connected: valid, instagram_user_id: valid ? connection.instagram_user_id : null, token_expires_at: valid ? connection.token_expires_at : null })
    }

    const appId = requiredEnv('INSTAGRAM_APP_ID')
    const stateBytes = crypto.getRandomValues(new Uint8Array(32))
    const state = Array.from(stateBytes, (b) => b.toString(16).padStart(2, '0')).join('')
    const { error: stateInsertError } = await admin.from('instagram_oauth_states').insert({
      state,
      user_id: authData.user.id,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    })
    if (stateInsertError) throw stateInsertError

    const authorizeUrl = new URL('https://www.instagram.com/oauth/authorize')
    authorizeUrl.searchParams.set('client_id', appId)
    authorizeUrl.searchParams.set('redirect_uri', redirectUri)
    authorizeUrl.searchParams.set('response_type', 'code')
    authorizeUrl.searchParams.set('scope', 'instagram_business_basic,instagram_business_content_publish')
    authorizeUrl.searchParams.set('state', state)
    authorizeUrl.searchParams.set('enable_fb_login', '0')
    return json({ authorization_url: authorizeUrl.toString() })
  } catch (error) {
    console.error('instagram-oauth:', error)
    return json({ error: error instanceof Error ? error.message : 'Falha na integração com Instagram.' }, 500)
  }
})

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    if (request.method !== 'POST') {
      return Response.json({ error: 'Método não permitido.' }, { status: 405, headers: corsHeaders })
    }

    const openAiKey = Deno.env.get('OPENAI_API_KEY')
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const authorization = request.headers.get('Authorization')

    if (!openAiKey) throw new Error('A chave OPENAI_API_KEY não está configurada nos Secrets.')
    if (!supabaseUrl || !supabaseAnonKey) throw new Error('Configuração interna do Supabase indisponível.')
    if (!authorization) {
      return Response.json({ error: 'Faça login para usar a Lyne IA.' }, { status: 401, headers: corsHeaders })
    }

    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: supabaseAnonKey, Authorization: authorization },
    })
    if (!authResponse.ok) {
      return Response.json({ error: 'Sua sessão expirou. Entre novamente na Lyne.' }, { status: 401, headers: corsHeaders })
    }

    const body = await request.json()
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : ''
    if (!prompt) {
      return Response.json({ error: 'Descreva o conteúdo que deseja criar.' }, { status: 400, headers: corsHeaders })
    }
    if (prompt.length > 3000) {
      return Response.json({ error: 'O pedido deve ter no máximo 3.000 caracteres.' }, { status: 400, headers: corsHeaders })
    }

    const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.8,
        messages: [
          {
            role: 'system',
            content: 'Você é Lyne, uma assistente de marketing para afiliados brasileiros. Crie textos persuasivos, naturais e éticos para Shopee e infoprodutos. Não invente preços, descontos, resultados, escassez ou características que não foram informadas. Quando faltarem dados, use linguagem genérica e indique que a pessoa deve conferir a oferta. Responda em português do Brasil e entregue texto pronto para divulgação, com chamada para ação e hashtags relevantes quando fizer sentido.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    })

    const result = await aiResponse.json()
    if (!aiResponse.ok) {
      const message = result?.error?.message || 'Não foi possível gerar o conteúdo na OpenAI.'
      console.error('OpenAI API error:', aiResponse.status, message)
      return Response.json({ error: message }, { status: aiResponse.status === 429 ? 429 : 502, headers: corsHeaders })
    }

    const generated = result?.choices?.[0]?.message?.content?.trim()
    if (!generated) throw new Error('A IA não retornou um texto. Tente novamente.')
    return Response.json({ content: generated }, { headers: corsHeaders })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('Erro em generate-content:', message)
    return Response.json({ error: message }, { status: 500, headers: corsHeaders })
  }
})

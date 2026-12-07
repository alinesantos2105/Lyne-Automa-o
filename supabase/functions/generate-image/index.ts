const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Método não permitido.' }, 405)

  try {
    const openAiKey = Deno.env.get('OPENAI_API_KEY')
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const authorization = request.headers.get('Authorization')

    if (!openAiKey) return json({ error: 'A geração com IA ainda não está configurada. Adicione OPENAI_API_KEY aos Secrets do Supabase.' }, 503)
    if (!supabaseUrl || !supabaseAnonKey) return json({ error: 'Configuração interna do Supabase indisponível.' }, 500)
    if (!authorization) return json({ error: 'Faça login para gerar uma imagem.' }, 401)

    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: supabaseAnonKey, Authorization: authorization },
    })
    if (!authResponse.ok) return json({ error: 'Sua sessão expirou. Entre novamente na Lyne.' }, 401)

    const body = await request.json()
    const productName = typeof body?.productName === 'string' ? body.productName.trim() : ''
    const category = typeof body?.category === 'string' ? body.category.trim() : ''
    const brand = typeof body?.brand === 'string' ? body.brand.trim() : 'Marca'
    const format = body?.format === 'story' ? 'story' : 'feed'
    const customPrompt = typeof body?.prompt === 'string' ? body.prompt.trim() : ''

    if (!productName) return json({ error: 'Informe o nome do produto antes de gerar a imagem.' }, 400)
    if (productName.length > 120 || category.length > 100 || brand.length > 80 || customPrompt.length > 500) {
      return json({ error: 'Alguma informação ultrapassou o limite permitido.' }, 400)
    }

    const ratioGuidance = format === 'story'
      ? 'Composição vertical 9:16 para Story/Status, com área visual importante centralizada e respiro nas bordas.'
      : 'Composição vertical 4:5 para publicação de Feed, com assunto principal centralizado e respiro nas bordas.'

    const prompt = [
      'Crie uma fotografia publicitária comercial realista, elegante e visualmente marcante para uma campanha de afiliados.',
      `Produto/tema: ${productName}.`,
      category ? `Categoria informada: ${category}. Use isso apenas como referência visual, sem inventar características técnicas.` : '',
      `Identidade da marca: ${brand}. Use uma direção de arte sofisticada em grafite, violeta profundo e pequenos acentos magenta, sem escrever o nome da marca.`,
      ratioGuidance,
      'Adapte o cenário, os objetos de apoio, a iluminação e a paleta ao tipo de produto. Fotografia de produto com aparência natural, materiais e sombras realistas, composição de campanha profissional, profundidade de campo sutil.',
      'Não inclua palavras, letras, números, logotipos, marcas d’água, preços, selos, botões ou interfaces. Não invente embalagem, rótulo ou especificações do produto. Se o produto for pouco conhecido, crie um cenário conceitual coerente com sua categoria em vez de simular detalhes exatos.',
      customPrompt ? `Direção visual adicional: ${customPrompt}` : '',
    ].filter(Boolean).join(' ')

    const imageResponse = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-image-1',
        prompt,
        size: '1024x1536',
        quality: 'medium',
        output_format: 'png',
      }),
    })

    const result = await imageResponse.json()
    if (!imageResponse.ok) {
      const message = result?.error?.message || 'O serviço de imagens não conseguiu concluir a geração.'
      console.error('OpenAI image API error:', imageResponse.status, message)
      return json({ error: imageResponse.status === 429
        ? 'Limite de uso atingido. Verifique o saldo e os limites da sua conta de API.'
        : 'Não foi possível gerar a imagem: ' + message }, imageResponse.status === 429 ? 429 : 502)
    }

    const imageBase64 = result?.data?.[0]?.b64_json
    if (typeof imageBase64 !== 'string' || !imageBase64) {
      return json({ error: 'O serviço não retornou a imagem. Tente novamente.' }, 502)
    }

    return json({ image: 'data:image/png;base64,' + imageBase64 })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('Erro em generate-image:', message)
    return json({ error: 'Ocorreu um erro ao preparar a imagem. Tente novamente.' }, 500)
  }
})

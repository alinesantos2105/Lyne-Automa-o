const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: corsHeaders })

const requiredEnv = (name: string) => {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Segredo ${name} não configurado no Supabase.`)
  return value
}

const sha256 = async (value: string) => {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Método não permitido.' }, 405)

  try {
    const supabaseUrl = requiredEnv('SUPABASE_URL')
    const serviceRoleKey = requiredEnv('SUPABASE_SERVICE_ROLE_KEY')
    const authorization = request.headers.get('Authorization') || ''
    const jwt = authorization.replace(/^Bearer\s+/i, '')
    if (!jwt) return json({ error: 'Faça login na Lyne antes de testar a conexão.' }, 401)

    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: serviceRoleKey, Authorization: `Bearer ${jwt}` },
    })
    if (!authResponse.ok) return json({ error: 'Sessão inválida. Entre novamente na Lyne.' }, 401)

    const appId = requiredEnv('SHOPEE_APP_ID').trim()
    const appSecret = requiredEnv('SHOPEE_APP_SECRET').trim()
    if (!/^[0-9]+$/.test(appId) || !appSecret) {
      return json({ error: 'As credenciais da Shopee não parecem estar no formato esperado. Confira os segredos no Supabase.' }, 500)
    }

    const input = await request.json().catch(() => ({}))
    const action = input?.action === 'offers' ? 'offers' : 'test'
    const keyword = typeof input?.keyword === 'string' ? input.keyword.trim().slice(0, 80) : ''
    const isCommissionSort = input?.sort === 'commission'
    const sortType = isCommissionSort ? 5 : 2
    const listType = isCommissionSort ? 0 : 2
    const query = action === 'offers'
      ? `query Offers($keyword: String, $listType: Int, $sortType: Int, $page: Int, $limit: Int) { productOfferV2(keyword: $keyword, listType: $listType, sortType: $sortType, page: $page, limit: $limit) { nodes { itemId productName offerLink imageUrl priceMin priceMax commissionRate sales shopName } } }`
      : 'query { productOfferV2(listType: 0, sortType: 2, limit: 1) { nodes { itemId productName } } }'
    const payload = JSON.stringify({ query, ...(action === 'offers' ? { variables: { keyword, listType, sortType, page: 1, limit: 20 } } : {}) })
    let response: Response | null = null
    let result: any = null
    let lastError = ''

    // A API da Shopee pode apresentar falhas transitórias. Repetimos apenas
    // erros temporários, gerando uma assinatura nova em cada tentativa.
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const timestamp = Math.floor(Date.now() / 1000).toString()
        const signature = await sha256(appId + timestamp + payload + appSecret)
        response = await fetch('https://open-api.affiliate.shopee.com.br/graphql', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${signature}`,
          },
          body: payload,
          signal: AbortSignal.timeout(20000),
        })
        result = await response.json().catch(() => null)

        const graphQLError = result?.errors?.map((item: any) => String(item?.message || '')).join('; ') || ''
        const temporaryFailure = !response.ok && response.status >= 500
          || /system error|internal server|temporar|timeout/i.test(graphQLError)

        if (!temporaryFailure || attempt === 3) break
        lastError = graphQLError || `HTTP ${response.status}`
      } catch (error) {
        lastError = error instanceof Error ? error.message : 'Falha temporária de comunicação'
        if (attempt === 3) break
      }

      await new Promise((resolve) => setTimeout(resolve, attempt * 700))
    }

    if (!response) {
      console.error('Shopee API request failed after retries:', lastError)
      return json({ connected: false, error: 'Não foi possível alcançar a Shopee após 3 tentativas. Tente novamente em instantes.' })
    }
    if (!response.ok) {
      console.error('Shopee API HTTP error:', response.status)
      return json({ connected: false, error: `A Shopee recusou a solicitação (HTTP ${response.status}). Tente novamente em instantes.` })
    }
    if (result?.errors?.length) {
      console.error('Shopee GraphQL error:', JSON.stringify(result.errors))
      const details = result.errors.map((item: any) => String(item?.message || 'Erro GraphQL')).slice(0, 2).join('; ')
      return json({ connected: false, error: `A Shopee não aceitou esta consulta: ${details}` })
    }

    const nodes = result?.data?.productOfferV2?.nodes
    if (!Array.isArray(nodes)) {
      console.error('Unexpected Shopee API response:', JSON.stringify(result).slice(0, 1200))
      return json({ connected: false, error: 'A resposta da Shopee veio em um formato inesperado. Tente novamente.' })
    }

    if (action === 'offers') {
      const mappedOffers = nodes.map((item: any) => ({
        itemId: String(item.itemId ?? ''),
        productName: String(item.productName ?? ''),
        offerLink: String(item.offerLink ?? ''),
        imageUrl: String(item.imageUrl ?? ''),
        priceMin: String(item.priceMin ?? ''),
        priceMax: String(item.priceMax ?? ''),
        commissionRate: String(item.commissionRate ?? ''),
        sales: Number(item.sales ?? 0),
        ratingStar: String(item.ratingStar ?? ''),
        shopName: String(item.shopName ?? ''),
      })).filter((item: any) => item.productName)
      const normalizeText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, ' ').trim()
      const searchTerms = normalizeText(keyword).split(' ').filter(Boolean)
      const matchingOffers = searchTerms.length
        ? mappedOffers.filter((item: any) => {
            const name = normalizeText(item.productName)
            return searchTerms.every((term: string) => name.includes(term))
          })
        : mappedOffers
      return json({
        connected: true,
        offers: matchingOffers,
        count: matchingOffers.length,
        totalReturnedByShopee: nodes.length,
        sampleProductNames: matchingOffers.length ? [] : mappedOffers.slice(0, 5).map((item: any) => item.productName),
      })
    }

    return json({
      connected: true,
      message: 'Conexão com a API de Afiliados da Shopee validada.',
      sampleCount: nodes.length,
      sampleProduct: nodes[0]?.productName || null,
    })
  } catch (error) {
    console.error('shopee-api:', error)
    const message = error instanceof Error ? error.message : 'Falha ao testar a conexão com a Shopee.'
    return json({ connected: false, error: message }, 500)
  }
})

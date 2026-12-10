import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import { LayoutDashboard, Package, WandSparkles, CalendarDays, Workflow, ChartNoAxesCombined, Bot, Search, Bell, Plus, ArrowUpRight, MousePointer2, ShoppingBag, Wallet, Menu, X, Pencil, Trash2, Sparkles, Send, Copy, Check, Clock3, ChevronDown, Zap, CircleHelp, ListChecks, Instagram, Building2, UserRound, LogOut, Save } from 'lucide-react'

type Product = { id:string; name:string; category:string; price:string; commission:string; status:'Ativo'|'Rascunho'|'Pausado'; platform:string; affiliateUrl?:string }
const initialProducts:Product[] = []
const currentDate = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date()).toLocaleUpperCase('pt-BR')
const getGreeting = () => { const hour=new Date().getHours(); return hour>=5&&hour<12?'Bom dia':hour>=12&&hour<18?'Boa tarde':'Boa noite' }
const nav = [
  {label:'Visão geral',icon:LayoutDashboard},
  {label:'Produtos',icon:Package},
  {label:'Criador de conteúdo',icon:WandSparkles},
  {label:'Campanhas',icon:CalendarDays},
  {label:'Planejador',icon:ListChecks},
  {label:'Fila de ofertas',icon:Send},
  {label:'Radar de oportunidades',icon:Search},
  {label:'Automações',icon:Workflow},
  {label:'Shopee',icon:ShoppingBag},
  {label:'Instagram',icon:Instagram},
  {label:'Resultados',icon:ChartNoAxesCombined},
  {label:'Lyne IA',icon:Bot}
]
const money = (v:string) => v
const parseBrazilianNumber = (value:string) => { const normalized=value.trim().replace(/\./g,'').replace(',','.').replace(/[^0-9.]/g,''); const parsed=Number(normalized); return Number.isFinite(parsed)&&parsed>0?parsed:null }
const decodeBase64Url = (value:string) => {
  const cleaned = value.trim().replace(/^['\"]|['\"]$/g, '').replace(/\s/g, '')
  if (!/^[A-Za-z0-9_-]+$/.test(cleaned)) throw new Error('A chave pública VAPID contém caracteres inválidos. Confira VITE_WEB_PUSH_PUBLIC_KEY na Vercel.')
  const normalized = cleaned.replace(/-/g, '+').replace(/_/g, '/')
  const base64 = normalized + '='.repeat((4 - normalized.length % 4) % 4)
  const raw = window.atob(base64)
  const bytes = Uint8Array.from(raw, char => char.charCodeAt(0))
  if (bytes.length !== 65) throw new Error('A chave pública VAPID precisa ter 65 bytes; confira o valor de VITE_WEB_PUSH_PUBLIC_KEY na Vercel.')
  return bytes
}

export default function App(){
  const [active,setActive] = useState('Visão geral')
  const [serviceStatus,setServiceStatus] = useState<'checking'|'online'|'offline'|'unconfigured'>('checking')
  useEffect(()=>{
    let alive=true
    let checking=false
    const checkConnection=async()=>{
      if(checking)return
      if(typeof navigator!=='undefined'&&!navigator.onLine){setServiceStatus('offline');return}
      if(!supabase){setServiceStatus('unconfigured');return}
      checking=true
      setServiceStatus('checking')
      try{
        const {error}=await supabase.from('products').select('id',{head:true,count:'exact'}).limit(1)
        if(alive)setServiceStatus(error?'offline':'online')
      }catch{
        if(alive)setServiceStatus('offline')
      }finally{checking=false}
    }
    const handleOnline=()=>checkConnection()
    const handleOffline=()=>setServiceStatus('offline')
    checkConnection()
    const interval=window.setInterval(checkConnection,60000)
    window.addEventListener('online',handleOnline)
    window.addEventListener('offline',handleOffline)
    return ()=>{alive=false;window.clearInterval(interval);window.removeEventListener('online',handleOnline);window.removeEventListener('offline',handleOffline)}
  },[])
  type PlannerStatus = 'pending'|'created'|'published'
  const [plannerProgress,setPlannerProgress] = useState<Record<string,PlannerStatus>>(()=>{try{return JSON.parse(localStorage.getItem('lyne-planner-progress-v1')||'{}')}catch{return {}}})
  const setPlannerDayStatus=(key:string,status:PlannerStatus)=>setPlannerProgress(current=>{const next={...current,[key]:status};try{localStorage.setItem('lyne-planner-progress-v1',JSON.stringify(next))}catch{}return next})
  const [mobileOpen,setMobileOpen] = useState(false)
  const [workspaceMenuOpen,setWorkspaceMenuOpen] = useState(false)
  const [profileMenuOpen,setProfileMenuOpen] = useState(false)
  const [workspaceName,setWorkspaceName] = useState('Meu negócio')
  const [workspaceNameDraft,setWorkspaceNameDraft] = useState('Meu negócio')
  const [businessNiche,setBusinessNiche] = useState('Produtos variados')
  const [businessNicheDraft,setBusinessNicheDraft] = useState('Produtos variados')
  const [accountEmail,setAccountEmail] = useState('')
  const [accountName,setAccountName] = useState('')
  const [accountBusy,setAccountBusy] = useState(false)
  const [accountMessage,setAccountMessage] = useState('')
  useEffect(()=>{
    let alive=true
    if(!supabase)return
    supabase.auth.getUser().then(({data})=>{
      if(!alive||!data.user)return
      const name=String(data.user.user_metadata?.business_name||'Meu negócio')
      const niche=String(data.user.user_metadata?.business_niche||'Produtos variados')
      setWorkspaceName(name);setWorkspaceNameDraft(name)
      setBusinessNiche(niche);setBusinessNicheDraft(niche)
      setAccountEmail(data.user.email||'')
      setAccountName(String(data.user.user_metadata?.name||''))
    })
    return ()=>{alive=false}
  },[])
  const saveWorkspaceName=async()=>{
    const value=workspaceNameDraft.trim()
    const niche=businessNicheDraft.trim()||'Produtos variados'
    if(!value){setAccountMessage('Informe um nome para o negócio.');return}
    if(!supabase)return
    setAccountBusy(true);setAccountMessage('')
    const {error}=await supabase.auth.updateUser({data:{business_name:value,business_niche:niche}})
    if(error)setAccountMessage('Não foi possível salvar: '+error.message)
    else{setWorkspaceName(value);setWorkspaceNameDraft(value);setBusinessNiche(niche);setBusinessNicheDraft(niche);setAccountMessage('Dados do negócio atualizados com sucesso!')}
    setAccountBusy(false)
  }
  const signOut=async()=>{
    if(!supabase)return
    setAccountBusy(true);setAccountMessage('')
    const {error}=await supabase.auth.signOut()
    if(error){setAccountMessage('Não foi possível sair da conta: '+error.message);setAccountBusy(false)}
  }
  const [pushBusy,setPushBusy] = useState(false)
  const [instagramBusy,setInstagramBusy] = useState(false)
  const [shopeeBusy,setShopeeBusy] = useState(false)
  const [shopeeConnected,setShopeeConnected] = useState<boolean|null>(null)
  const [shopeeMessage,setShopeeMessage] = useState('')
  const [shopeeSampleProduct,setShopeeSampleProduct] = useState('')
  const [shopeeKeyword,setShopeeKeyword] = useState('')
  const [shopeeSort,setShopeeSort] = useState<'sales'|'commission'>('sales')
  const [shopeeOffers,setShopeeOffers] = useState<any[]>([])
  const [shopeeSearchBusy,setShopeeSearchBusy] = useState(false)
  const [shopeeSearchMessage,setShopeeSearchMessage] = useState('')
  const [instagramConnected,setInstagramConnected] = useState<boolean|null>(null)
  const [instagramAccount,setInstagramAccount] = useState('')
  const [instagramMessage,setInstagramMessage] = useState('')
  const [pushEnabled,setPushEnabled] = useState(typeof Notification !== 'undefined' && Notification.permission === 'granted')
  const [products,setProducts] = useState(initialProducts)
  const [productsLoading,setProductsLoading] = useState(true)
  const [affiliateUrl,setAffiliateUrl] = useState('')
  const [search,setSearch] = useState('')
  const [platformFilter,setPlatformFilter] = useState('todos')
  const [categoryFilter,setCategoryFilter] = useState('todas')
  const [statusFilter,setStatusFilter] = useState('todos')
  const [sortBy,setSortBy] = useState('recentes')
  const [showAdd,setShowAdd] = useState(false)
  const [editingProduct,setEditingProduct] = useState<Product|null>(null)
  const [editName,setEditName] = useState('')
  const [editPrice,setEditPrice] = useState('')
  const [editAffiliateUrl,setEditAffiliateUrl] = useState('')
  const [editPlatform,setEditPlatform] = useState('shopee')
  const [editCategory,setEditCategory] = useState('')
  const [editCommission,setEditCommission] = useState('')
  const [editStatus,setEditStatus] = useState('draft')
  const [newName,setNewName] = useState('')
  const [newPrice,setNewPrice] = useState('')
  const [newPlatform,setNewPlatform] = useState('shopee')
  const [newCategory,setNewCategory] = useState('')
  const [newCommission,setNewCommission] = useState('')
  const [prompt,setPrompt] = useState('')
  const [lyneMessages,setLyneMessages] = useState<{role:'user'|'assistant';text:string}[]>(()=>{try{return JSON.parse(localStorage.getItem('lyne-assistant-history-v1')||'[]')}catch{return []}})
  const [selectedCreatorProduct,setSelectedCreatorProduct] = useState('')
  const [generated,setGenerated] = useState('')
  const [generatedVersions,setGeneratedVersions] = useState<string[]>([])
  type SavedContent = {id:number; text:string; product:string; platform:string; format:string; savedAt:string}
  const [savedContents,setSavedContents] = useState<SavedContent[]>(()=>{try{return JSON.parse(localStorage.getItem('lyne-saved-contents-v1')||'[]')}catch{return []}})
  const [selectedPlannerSavedContent,setSelectedPlannerSavedContent] = useState<Record<string,string>>({})
  type PublishedRecord = {dateKey:string; product:string; channel:string; format:string; publishedAt:string; text:string}
  const [publishedHistory,setPublishedHistory] = useState<PublishedRecord[]>(()=>{try{return JSON.parse(localStorage.getItem('lyne-published-history-v1')||'[]')}catch{return []}})
  type OfferQueueItem = {id:string;productId:string;productName:string;channel:string;scheduledAt:string;message:string;status:'pending'|'shared'}
  const [offerQueue,setOfferQueue] = useState<OfferQueueItem[]>(()=>{try{return JSON.parse(localStorage.getItem('lyne-offer-queue-v1')||'[]')}catch{return []}})
  const [queueChannel,setQueueChannel] = useState('WhatsApp')
  const [queueStartTime,setQueueStartTime] = useState('09:00')
  const [copiedVersion,setCopiedVersion] = useState<number|null>(null)
  const [creatorPlatform,setCreatorPlatform] = useState('auto')
  const [creatorFormat,setCreatorFormat] = useState('auto')
  const [creatorTone,setCreatorTone] = useState('persuasivo')
  const [creatorCta,setCreatorCta] = useState('auto')
  const [generating,setGenerating] = useState(false)
  const [copied,setCopied] = useState(false)
  const [creatorImage,setCreatorImage] = useState('')
  const [generatedArt,setGeneratedArt] = useState('')
  const [artBusy,setArtBusy] = useState(false)
  const [aiArtBusy,setAiArtBusy] = useState(false)
  const [aiArtMessage,setAiArtMessage] = useState('')
  const [artFormat,setArtFormat] = useState<'feed'|'story'>('feed')
  const [artLayout,setArtLayout] = useState<'minimal'|'editorial'|'spotlight'|'showcase'|'collage'>('minimal')
  const [artImageFit,setArtImageFit] = useState<'cover'|'contain'>('cover')
  const [artImageZoom,setArtImageZoom] = useState(1)
  const [artTitle,setArtTitle] = useState('')
  type AffiliateSale = {id:string;product_id:string|null;product_name:string;platform:'Shopee'|'Infoproduto'|'Outro';sale_amount:number;commission_amount:number;commission_status:'pending'|'paid'|'cancelled';sale_date:string;notes:string|null}
  const [sales,setSales] = useState<AffiliateSale[]>([])
  const [salesLoading,setSalesLoading] = useState(false)
  const [salesPeriod,setSalesPeriod] = useState<'7'|'30'|'90'|'all'>('30')
  const [monthlyGoal,setMonthlyGoal] = useState(()=>{try{return localStorage.getItem('lyne-monthly-commission-goal')||'500'}catch{return '500'}})
  const [showSaleForm,setShowSaleForm] = useState(false)
  const [editingSale,setEditingSale] = useState<AffiliateSale|null>(null)
  const [saleProduct,setSaleProduct] = useState('')
  const [saleName,setSaleName] = useState('')
  const [salePlatform,setSalePlatform] = useState<'Shopee'|'Infoproduto'|'Outro'>('Shopee')
  const [saleAmount,setSaleAmount] = useState('')
  const [saleCommission,setSaleCommission] = useState('')
  const [saleStatus,setSaleStatus] = useState<'pending'|'paid'|'cancelled'>('pending')
  const [saleDate,setSaleDate] = useState(new Date().toISOString().slice(0,10))
  const [saleNotes,setSaleNotes] = useState('')
  type Campaign = {id:string;name:string;product_id:string|null;platform:string;start_date:string|null;end_date:string|null;status:'planned'|'active'|'completed';notes:string|null}
  const [campaigns,setCampaigns] = useState<Campaign[]>([])
  const [campaignImages,setCampaignImages] = useState<Record<string,string>>(()=>{try{return JSON.parse(localStorage.getItem('lyne_campaign_images')||'{}')}catch{return {}}})
  const [campaignsLoading,setCampaignsLoading] = useState(false)
  const [showCampaignForm,setShowCampaignForm] = useState(false)
  const [editingCampaign,setEditingCampaign] = useState<Campaign|null>(null)
  const [campaignName,setCampaignName] = useState('')
  const [campaignProduct,setCampaignProduct] = useState('')
  const [campaignPlatform,setCampaignPlatform] = useState('Shopee')
  const [campaignStart,setCampaignStart] = useState('')
  const [campaignEnd,setCampaignEnd] = useState('')
  const [campaignStatus,setCampaignStatus] = useState<'planned'|'active'|'completed'>('planned')
  const [campaignNotes,setCampaignNotes] = useState('')
  type Automation = {id:string;name:string;action_type:'prepare_post'|'send_reminder'|'share_link';product_id:string|null;platform:string;scheduled_for:string|null;status:'draft'|'active'|'paused';message:string|null;last_run_status?:string|null}
  type AutomationRun = {id:string;automation_id:string;scheduled_for:string|null;started_at:string;status:'processing'|'success'|'failed'|'needs_action';action_type:string;result_message:string|null;error_message:string|null;attempt:number}
  const [automationRuns,setAutomationRuns] = useState<AutomationRun[]>([])
  const [automationRunsLoading,setAutomationRunsLoading] = useState(false)
  const [automationRunFilter,setAutomationRunFilter] = useState<'all'|'success'|'failed'|'needs_action'|'processing'>('all')
  const [automations,setAutomations] = useState<Automation[]>([])
  const [automationsLoading,setAutomationsLoading] = useState(false)
  const [showAutomationForm,setShowAutomationForm] = useState(false)
  const [editingAutomation,setEditingAutomation] = useState<Automation|null>(null)
  const [automationName,setAutomationName] = useState('')
  const [automationAction,setAutomationAction] = useState<Automation['action_type']>('prepare_post')
  const [automationProduct,setAutomationProduct] = useState('')
  const [automationPlatform,setAutomationPlatform] = useState('Shopee')
  const [automationDate,setAutomationDate] = useState('')
  const [automationStatus,setAutomationStatus] = useState<Automation['status']>('draft')
  const [automationMessage,setAutomationMessage] = useState('')
  const normalizeAutomation=(row:any):Automation=>{const raw=typeof row.message==='string'?row.message:'';const match=raw.match(/^\[\[lyne_action:(prepare_post|send_reminder|share_link)\]\]\n?/);const storedAction=['prepare_post','send_reminder','share_link'].includes(row.action_type)?row.action_type:match?.[1]||'prepare_post';return {...row,action_type:storedAction,message:match?raw.slice(match[0].length)||null:row.message} as Automation}
  const encodeAutomationMessage=(action:Automation['action_type'],message:string)=>'[[lyne_action:'+action+']]\n'+message

  useEffect(()=>{
    let alive=true
    async function loadProducts(){
      if(!supabase){setProductsLoading(false);return}
      const {data,error}=await supabase.from('products').select('id,name,category,price,commission_estimate,status,platform,affiliate_url').order('created_at',{ascending:false})
      if(error) console.error('Erro ao carregar produtos:',error.message)
      if(alive&&data){setProducts(data.map((p:any)=>({id:p.id,name:p.name,category:p.category||'Sem categoria',price:p.price==null?'—':Number(p.price).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),commission:p.commission_estimate==null?'A definir':Number(p.commission_estimate).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),status:p.status==='active'?'Ativo':p.status==='paused'?'Pausado':'Rascunho',platform:p.platform==='infoproduto'?'Infoproduto':p.platform==='shopee'?'Shopee':'Outro',affiliateUrl:p.affiliate_url||''})))}
      if(alive)setProductsLoading(false)
    }
    loadProducts()
    return ()=>{alive=false}
  },[])
  useEffect(()=>{
    let alive=true
    async function loadSavedContents(){
      if(!supabase)return
      const {data:userData}=await supabase.auth.getUser()
      if(!userData.user)return
      const {data,error}=await supabase.from('affiliate_saved_contents').select('id,content,product,platform,format,saved_at').eq('user_id',userData.user.id).order('created_at',{ascending:false})
      if(error){console.error('Erro ao carregar biblioteca sincronizada:',error.message);return}
      if(!alive)return
      if(data&&data.length){
        const rows=data.map((row:any)=>({id:Number(row.id),text:row.content,product:row.product,platform:row.platform,format:row.format,savedAt:row.saved_at}))
        setSavedContents(rows)
        try{localStorage.setItem('lyne-saved-contents-v1',JSON.stringify(rows))}catch{}
      }else if(savedContents.length){
        const rows=savedContents.map(item=>({id:item.id,user_id:userData.user.id,content:item.text,product:item.product,platform:item.platform,format:item.format,saved_at:item.savedAt}))
        const {error:syncError}=await supabase.from('affiliate_saved_contents').upsert(rows,{onConflict:'id,user_id'})
        if(syncError)console.error('Erro ao migrar biblioteca local para a nuvem:',syncError.message)
      }
    }
    loadSavedContents()
    return ()=>{alive=false}
  },[])
  useEffect(()=>{
    let alive=true
    async function loadOfferQueue(){
      if(!supabase)return
      const {data:userData}=await supabase.auth.getUser()
      if(!userData.user)return
      const {data,error}=await supabase.from('affiliate_offer_queue').select('id,product_id,product_name,channel,scheduled_at,shared_at,message,status').eq('user_id',userData.user.id).order('scheduled_at',{ascending:true})
      if(error){console.error('Erro ao carregar fila sincronizada:',error.message);return}
      if(!alive)return
      if(data&&data.length){
        const rows=data.map((row:any)=>({id:row.id,productId:row.product_id,productName:row.product_name,channel:row.channel,scheduledAt:row.status==='shared'&&row.shared_at?row.shared_at:row.scheduled_at,message:row.message,status:row.status as 'pending'|'shared'}))
        setOfferQueue(rows)
        try{localStorage.setItem('lyne-offer-queue-v1',JSON.stringify(rows))}catch{}
      }else if(offerQueue.length){
        const rows=offerQueue.map(item=>({id:item.id,user_id:userData.user.id,product_id:item.productId,product_name:item.productName,channel:item.channel,scheduled_at:item.scheduledAt,shared_at:item.status==='shared'?item.scheduledAt:null,message:item.message,status:item.status}))
        const {error:syncError}=await supabase.from('affiliate_offer_queue').upsert(rows,{onConflict:'id'})
        if(syncError)console.error('Erro ao migrar fila local para a nuvem:',syncError.message)
      }
    }
    loadOfferQueue()
    return ()=>{alive=false}
  },[])
  useEffect(()=>{
    let alive=true
    async function loadCampaigns(){
      if(!supabase)return
      setCampaignsLoading(true)
      const {data,error}=await supabase.from('campaigns').select('id,name,product_id,platform,start_date,end_date,status,notes').order('created_at',{ascending:false})
      if(error) console.error('Erro ao carregar campanhas:',error.message)
      if(alive&&data)setCampaigns(data as Campaign[])
      if(alive)setCampaignsLoading(false)
    }
    loadCampaigns()
    return ()=>{alive=false}
  },[])
  useEffect(()=>{
    let alive=true
    async function loadAutomations(){
      if(!supabase)return
      setAutomationsLoading(true)
      const {data,error}=await supabase.from('automations').select('id,name,action_type,product_id,platform,scheduled_for,status,message,last_run_status').order('created_at',{ascending:false})
      if(error) console.error('Erro ao carregar automações:',error.message)
      if(alive&&data)setAutomations(data.map(normalizeAutomation))
      if(alive)setAutomationsLoading(false)
    }
    loadAutomations()
    return ()=>{alive=false}
  },[])
  useEffect(()=>{
    if(active!=='Automações'||!supabase)return
    let alive=true
    setAutomationRunsLoading(true)
    supabase.from('automation_runs').select('id,automation_id,scheduled_for,started_at,status,action_type,result_message,error_message,attempt').order('started_at',{ascending:false}).limit(20).then(({data,error})=>{
      if(!alive)return
      if(error){console.error('Erro ao carregar histórico de automações:',error.message);setAutomationRuns([])}
      else setAutomationRuns((data||[]) as AutomationRun[])
      setAutomationRunsLoading(false)
    })
    return ()=>{alive=false}
  },[active,automations])
  useEffect(()=>{
    let alive=true
    async function loadSales(){
      if(!supabase)return
      setSalesLoading(true)
      const {data,error}=await supabase.from('affiliate_sales').select('id,product_id,product_name,platform,sale_amount,commission_amount,commission_status,sale_date,notes').order('sale_date',{ascending:false}).order('created_at',{ascending:false})
      if(error) console.error('Erro ao carregar vendas:',error.message)
      if(alive&&data)setSales(data as AffiliateSale[])
      if(alive)setSalesLoading(false)
    }
    loadSales()
    return ()=>{alive=false}
  },[])
  useEffect(()=>{
    if(active!=='Instagram'||!supabase)return
    let alive=true
    supabase.functions.invoke('instagram-oauth',{body:{action:'status'}}).then(({data,error})=>{
      if(!alive)return
      if(error){setInstagramConnected(null);setInstagramMessage('Não foi possível consultar a conexão. Tente novamente.');return}
      setInstagramConnected(Boolean(data?.connected))
      setInstagramAccount(data?.instagram_user_id||'')
      setInstagramMessage(data?.connected?'Sua conta profissional está conectada à Lyne.':'Conecte sua conta profissional para habilitar as próximas etapas.')
    })
    return ()=>{alive=false}
  },[active])
  const testShopeeConnection=async()=>{
    if(!supabase){setShopeeConnected(false);setShopeeMessage('O Supabase não está configurado nesta versão.');return}
    setShopeeBusy(true);setShopeeMessage('');setShopeeSampleProduct('')
    try{
      const {data,error}=await supabase.functions.invoke('shopee-api-v2',{body:{}})
      if(error)throw error
      if(!data?.connected)throw new Error(data?.error||'A Shopee não confirmou a conexão.')
      setShopeeConnected(true)
      setShopeeMessage(data.message||'Conexão com a API de Afiliados da Shopee validada.')
      setShopeeSampleProduct(data.sampleProduct||'')
    }catch(error){
      setShopeeConnected(false)
      setShopeeMessage(error instanceof Error?error.message:'Não foi possível testar a conexão com a Shopee.')
    }finally{setShopeeBusy(false)}
  }
  const searchShopeeOffers=async()=>{
    if(!supabase){setShopeeSearchMessage('O Supabase não está configurado.');return}
    setShopeeSearchBusy(true);setShopeeSearchMessage('Buscando ofertas na Shopee...');setShopeeOffers([])
    try{
      const {data,error}=await supabase.functions.invoke('shopee-api-v2',{body:{action:'offers',keyword:shopeeKeyword,sort:shopeeSort}})
      if(error)throw error
      if(!data?.connected)throw new Error(data?.error||'A Shopee não retornou ofertas.')
      setShopeeOffers(Array.isArray(data.offers)?data.offers:[])
      setShopeeSearchMessage(data.offers?.length?data.offers.length+' ofertas encontradas.':data.sampleProductNames?.length?'A Shopee ignorou o termo pesquisado. Exemplos retornados: '+data.sampleProductNames.slice(0,3).join(' | '):'A Shopee não retornou ofertas para esta busca.')
    }catch(error){setShopeeSearchMessage(error instanceof Error?error.message:'Não foi possível buscar ofertas na Shopee.')}
    finally{setShopeeSearchBusy(false)}
  }
  const simplifyShopeeProductName=(value:string)=>{
    let name=String(value||'').replace(/\s+/g,' ').trim()
    name=name.replace(/\b(?:armazenamento de|saco de viagem|bolsa de viagem|organizador de|organizador|multifuncional|grande capacidade|uso diário|ideal para|perfeito para|promoção|oferta)\b.*$/i,'').trim()
    name=name.replace(/\s+[-|,;:]\s*.*$/,'').trim()
    if(name.length>68)name=name.slice(0,68).replace(/\s+\S*$/,'').trim()
    return name||String(value||'').trim().slice(0,68)
  }
  const parseShopeeDecimal=(value:any):number|null=>{
    if(value===null||value===undefined||value==='')return null
    const normalized=String(value).trim().replace(/[^0-9,.-]/g,'').replace(/,/g,'.')
    const parsed=Number(normalized)
    return Number.isFinite(parsed)&&parsed>0?parsed:null
  }
  const estimateShopeeCommission=(price:number|null,rateValue:any):number|null=>{
    if(price===null||rateValue===null||rateValue===undefined||rateValue==='')return null
    const raw=String(rateValue).trim()
    const rate=parseShopeeDecimal(raw)
    if(rate===null)return null
    const fraction=raw.includes('%')||rate>1?rate/100:rate
    if(fraction<=0||fraction>1)return null
    return Math.round(price*fraction*100)/100
  }
  const isShopeeOfferSaved=(offer:any)=>products.some(product=>product.platform==='Shopee'&&((!!offer.offerLink&&product.affiliateUrl===offer.offerLink)||product.name.trim().toLocaleLowerCase('pt-BR')===String(offer.productName||'').trim().toLocaleLowerCase('pt-BR')))
  const saveShopeeOffer=async(offer:any)=>{
    if(isShopeeOfferSaved(offer)){setShopeeSearchMessage('Este produto já está cadastrado no seu catálogo.');return}
    if(!supabase)return
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user){setShopeeSearchMessage('Entre novamente na Lyne para cadastrar produtos.');return}
    const price=parseShopeeDecimal(offer.priceMin)
    const commission=estimateShopeeCommission(price,offer.commissionRate)
    const {data,error}=await supabase.from('products').insert({user_id:userData.user.id,name:simplifyShopeeProductName(String(offer.productName)),affiliate_url:offer.offerLink||null,price,commission_estimate:commission,platform:'shopee',category:'Ofertas Shopee',status:'draft'}).select('id,name,category,price,commission_estimate,status,platform,affiliate_url').single()
    if(error){setShopeeSearchMessage('Não foi possível cadastrar: '+error.message);return}
    if(data)setProducts(current=>[{id:data.id,name:data.name,category:data.category||'Ofertas Shopee',price:data.price==null?'—':Number(data.price).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),commission:data.commission_estimate==null?'A definir':Number(data.commission_estimate).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),status:'Rascunho',platform:'Shopee',affiliateUrl:data.affiliate_url||''},...current])
    setShopeeSearchMessage(price!==null&&commission!==null?'Produto cadastrado com preço e comissão estimada.':'Produto cadastrado. A Shopee não informou preço ou comissão suficientes para estimar o valor.')
  }
  const connectInstagram=async()=>{
    if(!supabase){setInstagramMessage('O Supabase não está configurado nesta versão.');return}
    setInstagramBusy(true);setInstagramMessage('')
    try{
      const {data,error}=await supabase.functions.invoke('instagram-oauth',{body:{action:'connect'}})
      if(error)throw error
      if(!data?.authorization_url)throw new Error(data?.error||'A Meta não retornou o endereço de autorização.')
      window.location.assign(data.authorization_url)
    }catch(error){setInstagramMessage(error instanceof Error?error.message:'Não foi possível iniciar a conexão com o Instagram.');setInstagramBusy(false)}
  }
  const categories = useMemo(()=>Array.from(new Set(products.map(p=>p.category).filter(c=>c&&c!=='Sem categoria'))).sort((a,b)=>a.localeCompare(b,'pt-BR')),[products])
  const filtered = useMemo(()=>{
    const result=products.filter(p=>{
      const matchesSearch=p.name.toLowerCase().includes(search.toLowerCase())
      const matchesPlatform=platformFilter==='todos'||p.platform===(platformFilter==='shopee'?'Shopee':platformFilter==='infoproduto'?'Infoproduto':'Outro')
      const matchesCategory=categoryFilter==='todas'||p.category===categoryFilter
      const matchesStatus=statusFilter==='todos'||p.status===(statusFilter==='active'?'Ativo':statusFilter==='draft'?'Rascunho':'Pausado')
      return matchesSearch&&matchesPlatform&&matchesCategory&&matchesStatus
    })
    const amount=(value:string)=>parseBrazilianNumber(value)||0
    if(sortBy==='preco-menor')result.sort((a,b)=>amount(a.price)-amount(b.price))
    if(sortBy==='preco-maior')result.sort((a,b)=>amount(b.price)-amount(a.price))
    if(sortBy==='comissao-menor')result.sort((a,b)=>amount(a.commission)-amount(b.commission))
    if(sortBy==='comissao-maior')result.sort((a,b)=>amount(b.commission)-amount(a.commission))
    return result
  },[products,search,platformFilter,categoryFilter,statusFilter,sortBy])
  const dashboardStats = useMemo(()=>{
    const estimatedCommissions=products.reduce((total,p)=>total+(parseBrazilianNumber(p.commission)||0),0)
    return {
      total:products.length,
      active:products.filter(p=>p.status==='Ativo').length,
      paused:products.filter(p=>p.status==='Pausado').length,
      estimatedCommissions:new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(estimatedCommissions)
    }
  },[products])
  const dashboardWeek = useMemo(()=>{
    const today=new Date();today.setHours(0,0,0,0);
    const dateKey=(date:Date)=>[date.getFullYear(),date.getMonth(),date.getDate()].join('-');
    const buckets=Array.from({length:7},(_,index)=>{const date=new Date(today);date.setDate(today.getDate()-6+index);return {key:dateKey(date),label:date.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''),sales:0,commission:0}});
    let count=0;
    sales.filter(item=>item.commission_status!=='cancelled').forEach(item=>{
      const date=new Date(item.sale_date+'T00:00:00');
      if(Number.isNaN(date.getTime()))return;
      const bucket=buckets.find(entry=>entry.key===dateKey(date));
      if(bucket){bucket.sales+=Number(item.sale_amount||0);bucket.commission+=Number(item.commission_amount||0);count++}
    });
    return {buckets,maxValue:Math.max(1,...buckets.flatMap(item=>[item.sales,item.commission])),totalSales:buckets.reduce((sum,item)=>sum+item.sales,0),totalCommission:buckets.reduce((sum,item)=>sum+item.commission,0),count};
  },[sales]);
  const dashboardActivities = useMemo(()=>{
    const saleActivities=sales.map(item=>({id:'sale-'+item.id,title:item.product_name,subtitle:item.platform+' · Venda de '+new Date(item.sale_date+'T00:00:00').toLocaleDateString('pt-BR'),value:Number(item.commission_amount||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),kind:'sale' as const,at:new Date(item.sale_date+'T12:00:00').getTime()}));
    const queueActivities=offerQueue.filter(item=>item.status==='shared').map(item=>({id:'offer-'+item.id,title:item.productName,subtitle:item.channel+' · Oferta compartilhada',value:'Compartilhada',kind:'offer' as const,at:new Date(item.scheduledAt).getTime()}));
    const plannerActivities=publishedHistory.map(item=>({id:'planner-'+item.dateKey,title:item.product,subtitle:item.channel+' · Conteúdo publicado',value:'Publicado',kind:'published' as const,at:new Date(item.publishedAt).getTime()}));
    return [...saleActivities,...queueActivities,...plannerActivities].sort((a,b)=>b.at-a.at).slice(0,5);
  },[sales,offerQueue,publishedHistory]);
  const dailyActions = useMemo(()=>{
    const actions:{title:string;description:string;count:number;icon:any;run:()=>void}[]=[];
    const productsWithoutLink=products.filter(item=>item.status==='Ativo'&&!item.affiliateUrl?.trim()).length;
    const pendingOffers=offerQueue.filter(item=>item.status==='pending').length;
    const plannedCampaigns=campaigns.filter(item=>item.status==='planned').length;
    if(productsWithoutLink)actions.push({title:'Completar links de afiliada',description:'Há produtos ativos sem link para divulgação.',count:productsWithoutLink,icon:Package,run:()=>{setStatusFilter('todos');setSearch('');setActive('Produtos')}});
    if(pendingOffers)actions.push({title:'Compartilhar ofertas da fila',description:'Ofertas aguardando seu compartilhamento no WhatsApp.',count:pendingOffers,icon:Send,run:()=>setActive('Fila de ofertas')});
    if(plannedCampaigns)actions.push({title:'Revisar campanhas planejadas',description:'Confira as campanhas que ainda serão iniciadas.',count:plannedCampaigns,icon:CalendarDays,run:()=>setActive('Campanhas')});
    if(!sales.length)actions.push({title:'Registrar seus resultados',description:'Lance suas vendas para acompanhar comissões e desempenho.',count:0,icon:Wallet,run:()=>setActive('Resultados')});
    if(!actions.length)actions.push({title:'Seu negócio está organizado',description:'Continue divulgando ofertas e registrando suas vendas.',count:0,icon:Check,run:()=>setActive('Radar de oportunidades')});
    return actions.slice(0,3);
  },[products,offerQueue,campaigns,sales]);
  const salesAnalytics = useMemo(()=>{
    const today=new Date();today.setHours(0,0,0,0)
    const days=salesPeriod==='7'?7:salesPeriod==='30'?30:salesPeriod==='90'?90:0
    const cutoff=new Date(today);if(days)cutoff.setDate(cutoff.getDate()-days+1)
    const filteredSales=sales.filter(item=>!days||new Date(item.sale_date+'T00:00:00')>=cutoff)
    const buckets:{key:string;label:string;sale:number;commission:number}[]=[]
    if(salesPeriod==='all'){
      const dates=filteredSales.map(item=>new Date(item.sale_date+'T00:00:00')).filter(date=>!Number.isNaN(date.getTime()))
      const first=dates.length?new Date(Math.min(...dates.map(date=>date.getTime()))):new Date(today.getFullYear(),today.getMonth(),1)
      first.setDate(1);const cursor=new Date(first)
      while(cursor<=today&&buckets.length<24){buckets.push({key:cursor.getFullYear()+'-'+cursor.getMonth(),label:cursor.toLocaleDateString('pt-BR',{month:'short'}).replace('.',''),sale:0,commission:0});cursor.setMonth(cursor.getMonth()+1)}
    }else{
      for(let i=days-1;i>=0;i--){const date=new Date(today);date.setDate(today.getDate()-i);buckets.push({key:[date.getFullYear(),date.getMonth(),date.getDate()].join('-'),label:days===7?date.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''):date.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}),sale:0,commission:0})}
    }
    filteredSales.filter(item=>item.commission_status!=='cancelled').forEach(item=>{const date=new Date(item.sale_date+'T00:00:00');const key=salesPeriod==='all'?date.getFullYear()+'-'+date.getMonth():[date.getFullYear(),date.getMonth(),date.getDate()].join('-');const bucket=buckets.find(entry=>entry.key===key);if(bucket){bucket.sale+=Number(item.sale_amount||0);bucket.commission+=Number(item.commission_amount||0)}})
    return {filteredSales,buckets,maxValue:Math.max(1,...buckets.flatMap(item=>[item.sale,item.commission]))}
  },[sales,salesPeriod])
  const platformComparison = useMemo(()=>['Shopee','Infoproduto'].map(platform=>{const items=salesAnalytics.filteredSales.filter(item=>item.platform===platform&&item.commission_status!=='cancelled');return {platform,sales:items.length,saleAmount:items.reduce((sum,item)=>sum+Number(item.sale_amount||0),0),commission:items.reduce((sum,item)=>sum+Number(item.commission_amount||0),0),paid:items.filter(item=>item.commission_status==='paid').reduce((sum,item)=>sum+Number(item.commission_amount||0),0),pending:items.filter(item=>item.commission_status==='pending').reduce((sum,item)=>sum+Number(item.commission_amount||0),0)}}),[salesAnalytics.filteredSales]);
  const productSalesRanking = useMemo(()=>{const grouped=new Map<string,{name:string;platform:string;count:number;saleAmount:number;commission:number}>();salesAnalytics.filteredSales.filter(item=>item.commission_status!=='cancelled').forEach(item=>{const key=item.product_name+'::'+item.platform;const current=grouped.get(key)||{name:item.product_name,platform:item.platform,count:0,saleAmount:0,commission:0};current.count+=1;current.saleAmount+=Number(item.sale_amount||0);current.commission+=Number(item.commission_amount||0);grouped.set(key,current)});return Array.from(grouped.values()).sort((a,b)=>b.commission-a.commission||b.count-a.count).slice(0,5)},[salesAnalytics.filteredSales]);
  const monthSalesStats = useMemo(()=>{const now=new Date();const items=sales.filter(item=>{const date=new Date(item.sale_date+'T00:00:00');return date.getFullYear()===now.getFullYear()&&date.getMonth()===now.getMonth()&&item.commission_status!=='cancelled'});const commission=items.reduce((sum,item)=>sum+Number(item.commission_amount||0),0);return {commission,count:items.length,average:items.length?commission/items.length:0}},[sales]);
  const currentMonthCommission=monthSalesStats.commission;
  const monthlyGoalValue=Math.max(0,Number(monthlyGoal)||0);
  const additionalSalesNeeded=monthSalesStats.average>0&&monthlyGoalValue>currentMonthCommission?Math.ceil((monthlyGoalValue-currentMonthCommission)/monthSalesStats.average):0;
  const monthlyGoalProgress=monthlyGoalValue>0?Math.min(100,currentMonthCommission/monthlyGoalValue*100):0; 
  const monthlyPerformance = useMemo(()=>{
    const now=new Date();const current=sales.filter(item=>{const date=new Date(item.sale_date+'T00:00:00');return date.getFullYear()===now.getFullYear()&&date.getMonth()===now.getMonth()&&item.commission_status!=='cancelled'});
    const previousMonth=new Date(now.getFullYear(),now.getMonth()-1,1);
    const previous=sales.filter(item=>{const date=new Date(item.sale_date+'T00:00:00');return date.getFullYear()===previousMonth.getFullYear()&&date.getMonth()===previousMonth.getMonth()&&item.commission_status!=='cancelled'});
    const commission=current.reduce((sum,item)=>sum+Number(item.commission_amount||0),0);
    const previousCommission=previous.reduce((sum,item)=>sum+Number(item.commission_amount||0),0);
    const platformTotals=['Shopee','Infoproduto'].map(platform=>({platform,commission:current.filter(item=>item.platform===platform).reduce((sum,item)=>sum+Number(item.commission_amount||0),0),count:current.filter(item=>item.platform===platform).length})).sort((a,b)=>b.commission-a.commission);
    const productTotals=new Map<string,{name:string;commission:number;count:number}>();
    current.forEach(item=>{const entry=productTotals.get(item.product_name)||{name:item.product_name,commission:0,count:0};entry.commission+=Number(item.commission_amount||0);entry.count+=1;productTotals.set(item.product_name,entry)});
    const topProduct=Array.from(productTotals.values()).sort((a,b)=>b.commission-a.commission)[0]||null;
    return {count:current.length,commission,change:previousCommission>0?(commission-previousCommission)/previousCommission*100:null,bestPlatform:platformTotals[0].commission>0?platformTotals[0]:null,topProduct};
  },[sales]);

  const reportData = useMemo(()=>{
    const platforms=['Shopee','Infoproduto','Outro'].map(platform=>{
      const items=products.filter(p=>p.platform===platform);
      return {platform,count:items.length,commission:items.reduce((sum,p)=>sum+(parseBrazilianNumber(p.commission)||0),0)};
    });
    const categories=Array.from(new Set(products.map(p=>p.category).filter(c=>c&&c!=='Sem categoria')))
      .map(category=>({category,count:products.filter(p=>p.category===category).length}))
      .sort((a,b)=>b.count-a.count).slice(0,5);
    return {platforms,categories,drafts:products.filter(p=>p.status==='Rascunho').length};
  },[products]);
  const plannerDays = useMemo(()=>{
    const activeProducts=products.filter(product=>product.status==='Ativo')
    const formats=[
      {channel:'WhatsApp',format:'Mensagem para grupo',creatorFormat:'whatsapp',tip:'Compartilhe uma mensagem curta e convide as pessoas a conferir os detalhes'},
      {channel:'Instagram',format:'Stories',creatorFormat:'stories',tip:'Apresente o produto em uma sequência de stories e direcione para o link'},
      {channel:'WhatsApp',format:'Mensagem individual',creatorFormat:'whatsapp',tip:'Retome a divulgação com um texto diferente, sem repetir a chamada anterior'},
      {channel:'Instagram',format:'Legenda para publicação',creatorFormat:'instagram',tip:'Mostre os detalhes do produto e explique por que ele chamou sua atenção'},
      {channel:'WhatsApp',format:'Dica do dia',creatorFormat:'whatsapp',tip:'Compartilhe uma dica útil relacionada ao produto'},
      {channel:'Instagram',format:'Stories',creatorFormat:'stories',tip:'Use fotos e informações reais do anúncio para apresentar a opção'},
      {channel:'Instagram',format:'Legenda para publicação',creatorFormat:'instagram',tip:'Finalize a semana com uma nova abordagem e um convite para conhecer o produto'}
    ]
    const recentCutoff=Date.now()-7*24*60*60*1000
    const recentCounts=publishedHistory.filter(record=>new Date(record.publishedAt).getTime()>=recentCutoff).reduce((acc,record)=>({...acc,[record.product]:(acc[record.product]||0)+1}),{} as Record<string,number>)
    const lastPublished=publishedHistory.reduce((acc,record)=>{const time=new Date(record.publishedAt).getTime();if(!acc[record.product]||time>acc[record.product])acc[record.product]=time;return acc},{} as Record<string,number>)
    const salesPerformance=new Map<string,{count:number;commission:number}>()
    sales.filter(item=>item.commission_status!=='cancelled').forEach(item=>{const current=salesPerformance.get(item.product_name)||{count:0,commission:0};current.count+=1;current.commission+=Number(item.commission_amount||0);salesPerformance.set(item.product_name,current)})
    const scheduledCounts:Record<string,number>={}
    let previousProduct=''
    const today=new Date()
    return formats.map((item,index)=>{
      const date=new Date(today)
      date.setDate(today.getDate()+index)
      const candidates=activeProducts.filter(product=>product.name!==previousProduct).sort((a,b)=>{
        const aSales=salesPerformance.get(a.name)||{count:0,commission:0};const bSales=salesPerformance.get(b.name)||{count:0,commission:0}
        const aExposure=(recentCounts[a.name]||0)+(scheduledCounts[a.id]||0);const bExposure=(recentCounts[b.name]||0)+(scheduledCounts[b.id]||0)
        const aScore=aSales.commission+aSales.count*5-aExposure*20;const bScore=bSales.commission+bSales.count*5-bExposure*20
        return bScore-aScore||(lastPublished[a.name]||0)-(lastPublished[b.name]||0)
      })
      const chosen=candidates[0]||activeProducts.find(product=>product.name===previousProduct)||null
      if(chosen){scheduledCounts[chosen.id]=(scheduledCounts[chosen.id]||0)+1;previousProduct=chosen.name}
      const performance=salesPerformance.get(chosen?.name||'')
      const performanceNote=performance?.count?`Este produto já gerou ${performance.count} ${performance.count===1?'venda':'vendas'} e ${performance.commission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})} em comissões registradas.`:''
      return {...item,date,dateKey:[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-'),label:index===0?'Hoje':index===1?'Amanhã':date.toLocaleDateString('pt-BR',{weekday:'long'}),dateText:date.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}),product:chosen,performanceNote}
    })
  },[products,publishedHistory,sales])
  const publishedLast7Days=publishedHistory.filter(item=>Date.now()-new Date(item.publishedAt).getTime()<=7*24*60*60*1000&&Date.now()-new Date(item.publishedAt).getTime()>=0)
  const publishedThisMonth=publishedHistory.filter(item=>{const date=new Date(item.publishedAt);const now=new Date();return date.getFullYear()===now.getFullYear()&&date.getMonth()===now.getMonth()})
  const publicationChannels=Object.entries(publishedHistory.reduce((acc,item)=>({...acc,[item.channel]:(acc[item.channel]||0)+1}),{} as Record<string,number>)).sort((a,b)=>b[1]-a[1])
  const publicationProducts=Object.entries(publishedHistory.reduce((acc,item)=>({...acc,[item.product]:(acc[item.product]||0)+1}),{} as Record<string,number>)).sort((a,b)=>b[1]-a[1]).slice(0,5)
  const persistOfferQueue=(next:OfferQueueItem[])=>{
    setOfferQueue(next)
    try{localStorage.setItem('lyne-offer-queue-v1',JSON.stringify(next))}catch{}
    void (async()=>{
      if(!supabase)return
      const {data:userData}=await supabase.auth.getUser()
      if(!userData.user)return
      const rows=next.map(item=>({id:item.id,user_id:userData.user.id,product_id:item.productId,product_name:item.productName,channel:item.channel,scheduled_at:item.scheduledAt,shared_at:item.status==='shared'?item.scheduledAt:null,message:item.message,status:item.status}))
      if(rows.length){
        const {error}=await supabase.from('affiliate_offer_queue').upsert(rows,{onConflict:'id'})
        if(error)console.error('Erro ao sincronizar fila de ofertas:',error.message)
      }
    })()
  }
  const radarProducts=useMemo(()=>products.filter(product=>product.status==='Ativo').map(product=>{
    const historyDates=publishedHistory.filter(item=>item.product===product.name).map(item=>new Date(item.publishedAt).getTime()).filter(Number.isFinite)
    const sharedDates=offerQueue.filter(item=>item.productId===product.id&&item.status==='shared').map(item=>new Date(item.scheduledAt).getTime()).filter(Number.isFinite)
    const dates=[...historyDates,...sharedDates].sort((a,b)=>b-a)
    const pending=offerQueue.some(item=>item.productId===product.id&&item.status==='pending')
    const productSales=sales.filter(item=>item.product_name===product.name&&item.commission_status!=='cancelled')
    const earnedCommission=productSales.reduce((sum,item)=>sum+Number(item.commission_amount||0),0)
    return {...product,lastPromotedAt:dates[0]||null,promotionCount:historyDates.length+sharedDates.length,pending,salesCount:productSales.length,earnedCommission}
  }).sort((a,b)=>Number(a.pending)-Number(b.pending)||(b.earnedCommission-a.earnedCommission)||(a.lastPromotedAt||0)-(b.lastPromotedAt||0)),[products,publishedHistory,offerQueue,sales])
  const addRadarProductToQueue=(product:Product)=>{
    if(!product.affiliateUrl){alert('Adicione o link de afiliado deste produto no cadastro antes de colocá-lo na fila.');setActive('Produtos');return}
    if(offerQueue.some(item=>item.productId===product.id&&item.status==='pending')){alert('Este produto já está aguardando compartilhamento na fila.');setActive('Fila de ofertas');return}
    const now=new Date()
    const future=offerQueue.filter(item=>item.status==='pending').map(item=>new Date(item.scheduledAt)).filter(date=>date>now).sort((a,b)=>b.getTime()-a.getTime())[0]
    const scheduledAt=future?new Date(future.getTime()+2*60*60*1000):new Date(now.getTime()+30*60*1000)
    const item:OfferQueueItem={id:product.id+'-'+Date.now(),productId:product.id,productName:product.name,channel:queueChannel,scheduledAt:scheduledAt.toISOString(),message:buildOfferMessage(product),status:'pending'}
    persistOfferQueue([...offerQueue,item])
    setActive('Fila de ofertas')
  }
  const buildOfferMessage=(product:Product)=>['✨ OLHA ESSE ACHADINHO! ✨','',''+product.name,...(product.price!=='—'?['💰 '+product.price]:[]),'','🛍️ Confira os detalhes e aproveite: '+(product.affiliateUrl||'Adicione o link de afiliado no cadastro do produto.'),'','💜 Promos da Lyne','','*Preço e disponibilidade podem mudar. Confira no anúncio.*'].join('\n')
  const generateOfferQueue=()=>{
    const now=new Date()
    const cooldown=24*60*60*1000
    const eligible=products.filter(product=>{
      if(product.status!=='Ativo'||!product.affiliateUrl)return false
      if(offerQueue.some(item=>item.productId===product.id&&item.status==='pending'))return false
      const historyTimes=publishedHistory.filter(item=>item.product===product.name).map(item=>new Date(item.publishedAt).getTime())
      const sharedTimes=offerQueue.filter(item=>item.productId===product.id&&item.status==='shared').map(item=>new Date(item.scheduledAt).getTime())
      const lastPromotion=Math.max(0,...historyTimes,...sharedTimes)
      return now.getTime()-lastPromotion>=cooldown
    }).sort((a,b)=>{
      const lastA=Math.max(0,...publishedHistory.filter(item=>item.product===a.name).map(item=>new Date(item.publishedAt).getTime()),...offerQueue.filter(item=>item.productId===a.id&&item.status==='shared').map(item=>new Date(item.scheduledAt).getTime()))
      const lastB=Math.max(0,...publishedHistory.filter(item=>item.product===b.name).map(item=>new Date(item.publishedAt).getTime()),...offerQueue.filter(item=>item.productId===b.id&&item.status==='shared').map(item=>new Date(item.scheduledAt).getTime()))
      return lastA-lastB
    })
    if(!eligible.length){alert('Todos os produtos ativos já estão na fila ou foram divulgados nas últimas 24 horas. A Lyne evitará repetir essas ofertas.');return}
    const [hours,minutes]=queueStartTime.split(':').map(Number)
    const next=eligible.map((product,index)=>{
      const date=new Date()
      date.setDate(now.getDate()+Math.floor(index/3))
      date.setHours(hours,minutes+((index%3)*120),0,0)
      if(date<now)date.setDate(date.getDate()+1)
      return {id:product.id+'-'+Date.now()+'-'+index,productId:product.id,productName:product.name,channel:queueChannel,scheduledAt:date.toISOString(),message:buildOfferMessage(product),status:'pending' as const}
    })
    persistOfferQueue([...offerQueue,...next])
    alert(next.length+' ofertas adicionadas à fila! A Lyne priorizou produtos menos divulgados e evitou repetições nas últimas 24 horas.')
  }
  const markQueueShared=(item:OfferQueueItem)=>persistOfferQueue(offerQueue.map(entry=>entry.id===item.id?{...entry,status:'shared',scheduledAt:new Date().toISOString()}:entry))
  const removeQueueItem=(id:string)=>{
    persistOfferQueue(offerQueue.filter(item=>item.id!==id))
    void (async()=>{
      if(!supabase)return
      const {data:userData}=await supabase.auth.getUser()
      if(!userData.user)return
      const {error}=await supabase.from('affiliate_offer_queue').delete().eq('id',id).eq('user_id',userData.user.id)
      if(error)console.error('Erro ao remover oferta sincronizada:',error.message)
    })()
  }
  const markPlannerPublished=(key:string)=>{const day=plannerDays.find(item=>item.dateKey===key);if(!day?.product)return;const saved=savedContents.find(item=>String(item.id)===selectedPlannerSavedContent[key]);const record:PublishedRecord={dateKey:key,product:day.product.name,channel:day.channel,format:day.format,publishedAt:new Date().toISOString(),text:saved?.text||''};setPublishedHistory(current=>{const next=[record,...current.filter(item=>item.dateKey!==key)];try{localStorage.setItem('lyne-published-history-v1',JSON.stringify(next))}catch{}return next});setPlannerDayStatus(key,'published')}
  const openPlannerCreator=(product:Product,format:string)=>{
    setSelectedCreatorProduct(product.id)
    setPrompt('Crie um conteúdo para divulgar '+product.name+'. Categoria: '+product.category+'. Preço cadastrado: '+product.price+'. Comissão estimada: '+product.commission+'. Link de afiliado: '+(product.affiliateUrl||'não informado')+'.')
    setCreatorPlatform(product.platform==='Shopee'?'shopee':product.platform==='Infoproduto'?'infoproduto':'outro')
    setCreatorFormat(format)
    setActive('Criador de conteúdo')
  }
  const addProduct=async()=>{
    if(!newName.trim()||!supabase)return
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user)return
    const parsedPrice=parseBrazilianNumber(newPrice)
    const parsedCommission=parseBrazilianNumber(newCommission)
    const {data,error}=await supabase.from('products').insert({user_id:userData.user.id,name:newName.trim(),affiliate_url:affiliateUrl.trim()||null,price:parsedPrice,commission_estimate:parsedCommission,platform:newPlatform,category:newCategory.trim()||null,status:'draft'}).select('id,name,category,price,commission_estimate,status,platform,affiliate_url').single()
    if(error){alert('Não foi possível salvar o produto: '+error.message);return}
    if(data)setProducts(current=>[{id:data.id,name:data.name,category:data.category||'Sem categoria',price:data.price==null?'—':Number(data.price).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),commission:data.commission_estimate==null?'A definir':Number(data.commission_estimate).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),status:'Rascunho',platform:data.platform==='infoproduto'?'Infoproduto':data.platform==='shopee'?'Shopee':'Outro',affiliateUrl:data.affiliate_url||''},...current])
    setNewName('');setNewPrice('');setNewCommission('');setNewCategory('');setNewPlatform('shopee');setAffiliateUrl('');setShowAdd(false)
  }
  const startEdit=(p:Product)=>{setEditingProduct(p);setEditName(p.name);setEditPrice(p.price==='—'?'':p.price);setEditAffiliateUrl(p.affiliateUrl||'');setEditPlatform(p.platform==='Infoproduto'?'infoproduto':p.platform==='Shopee'?'shopee':'outro');setEditCategory(p.category==='Sem categoria'?'':p.category);setEditCommission(p.commission==='A definir'?'':p.commission);setEditStatus(p.status==='Ativo'?'active':p.status==='Pausado'?'paused':'draft')}
  const saveEdit=async()=>{
    if(!editingProduct||!editName.trim()||!supabase)return
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user)return
    const parsedPrice=parseBrazilianNumber(editPrice)
    const parsedCommission=parseBrazilianNumber(editCommission)
    const platformValue=editPlatform
    const categoryValue=editCategory.trim()||null
    const {error}=await supabase.from('products').update({name:editName.trim(),price:parsedPrice,commission_estimate:parsedCommission,platform:platformValue,category:categoryValue,affiliate_url:editAffiliateUrl.trim()||null,status:editStatus}).eq('id',editingProduct.id).eq('user_id',userData.user.id)
    if(error){alert('Não foi possível atualizar o produto: '+error.message);return}
    setProducts(current=>current.map(p=>p.id===editingProduct.id?{...p,name:editName.trim(),category:categoryValue||'Sem categoria',price:parsedPrice==null?'—':parsedPrice.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),commission:parsedCommission==null?'A definir':parsedCommission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),platform:platformValue==='infoproduto'?'Infoproduto':platformValue==='shopee'?'Shopee':'Outro',affiliateUrl:editAffiliateUrl.trim(),status:editStatus==='active'?'Ativo':editStatus==='paused'?'Pausado':'Rascunho'}:p))
    setEditingProduct(null)
  }
  const deleteProduct=async(p:Product)=>{
    if(!window.confirm('Tem certeza que deseja excluir "'+p.name+'"? Essa ação não poderá ser desfeita.'))return
    if(!supabase)return
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user)return
    const {error}=await supabase.from('products').delete().eq('id',p.id).eq('user_id',userData.user.id)
    if(error){alert('Não foi possível excluir o produto: '+error.message);return}
    setProducts(current=>current.filter(item=>item.id!==p.id))
  }
  const resetCampaignForm=()=>{
    setCampaignName('');setCampaignProduct('');setCampaignPlatform('Shopee');setCampaignStart('');setCampaignEnd('');setCampaignStatus('planned');setCampaignNotes('');setEditingCampaign(null);setShowCampaignForm(false)
  }
  const openCampaignEdit=(campaign:Campaign)=>{
    setEditingCampaign(campaign);setCampaignName(campaign.name);setCampaignProduct(campaign.product_id||'');setCampaignPlatform(campaign.platform);setCampaignStart(campaign.start_date||'');setCampaignEnd(campaign.end_date||'');setCampaignStatus(campaign.status);setCampaignNotes(campaign.notes||'');setShowCampaignForm(true)
  }
  const saveCampaign=async()=>{
    if(!campaignName.trim()||!supabase)return
    if(campaignStart&&campaignEnd&&campaignEnd<campaignStart){alert('A data final não pode ser anterior à data inicial.');return}
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user)return
    const payload={user_id:userData.user.id,name:campaignName.trim(),product_id:campaignProduct||null,platform:campaignPlatform,start_date:campaignStart||null,end_date:campaignEnd||null,status:campaignStatus,notes:campaignNotes.trim()||null}
    if(editingCampaign){
      const {data,error}=await supabase.from('campaigns').update(payload).eq('id',editingCampaign.id).eq('user_id',userData.user.id).select('id,name,product_id,platform,start_date,end_date,status,notes').single()
      if(error){alert('Não foi possível atualizar a campanha: '+error.message);return}
      if(data)setCampaigns(current=>current.map(item=>item.id===editingCampaign.id?data as Campaign:item))
    }else{
      const {data,error}=await supabase.from('campaigns').insert(payload).select('id,name,product_id,platform,start_date,end_date,status,notes').single()
      if(error){alert('Não foi possível salvar a campanha: '+error.message);return}
      if(data)setCampaigns(current=>[data as Campaign,...current])
    }
    resetCampaignForm()
  }
  const buildCampaignMessage=(campaign:Campaign)=>{
    const product=products.find(item=>item.id===campaign.product_id)
    const dateLine=campaign.start_date?'📅 Válida de '+new Date(campaign.start_date+'T00:00:00').toLocaleDateString('pt-BR')+(campaign.end_date?' até '+new Date(campaign.end_date+'T00:00:00').toLocaleDateString('pt-BR'):''):''
    return [
      '✨ *'+campaign.name+'*',
      product?'🛍️ '+product.name:'',
      product?.price&&product.price!=='—'?'💰 '+product.price:'',
      product?.affiliateUrl?'👇 Confira a oferta: '+product.affiliateUrl:'',
      dateLine,
      '',
      '💜 Promos da Lyne'
    ].filter(Boolean).join('\n')
  }
  const shareCampaignWhatsApp=(campaign:Campaign)=>{
    const message=buildCampaignMessage(campaign)
    window.open('https://wa.me/?text='+encodeURIComponent(message),'_blank','noopener,noreferrer')
  }
  const saveCampaignImage=(campaign:Campaign,file?:File)=>{
    if(!file)return
    if(!file.type.startsWith('image/')){alert('Escolha um arquivo de imagem.');return}
    const reader=new FileReader()
    reader.onload=()=>{
      const source=String(reader.result||'')
      const image=new Image()
      image.onload=()=>{
        const maxWidth=1440
        const scale=Math.min(1,maxWidth/image.width)
        const canvas=document.createElement('canvas')
        canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale)
        const context=canvas.getContext('2d')
        if(!context){alert('Não foi possível preparar esta imagem.');return}
        context.drawImage(image,0,0,canvas.width,canvas.height)
        const compressed=canvas.toDataURL('image/jpeg',0.82)
        try{
          const next={...campaignImages,[campaign.id]:compressed}
          localStorage.setItem('lyne_campaign_images',JSON.stringify(next))
          setCampaignImages(next)
          alert('Imagem adicionada à campanha! Agora você pode compartilhar no Status.')
        }catch{alert('A imagem ficou grande demais para salvar neste aparelho. Escolha uma imagem menor.')}
      }
      image.onerror=()=>alert('Não foi possível abrir esta imagem.')
      image.src=source
    }
    reader.onerror=()=>alert('Não foi possível ler a imagem selecionada.')
    reader.readAsDataURL(file)
  }
  const prepareCampaignStatus=async(campaign:Campaign)=>{
    const product=products.find(item=>item.id===campaign.product_id)
    const message=[
      '✨ '+campaign.name.toLocaleUpperCase('pt-BR'),
      product?'🛍️ '+product.name:'',
      product?.price&&product.price!=='—'?'💰 '+product.price:'',
      product?.affiliateUrl?'👇 Confira a oferta aqui':'Confira essa oportunidade! 💜',
      product?.affiliateUrl||'',
      '💜 Promos da Lyne'
    ].filter(Boolean).join('\n')
    const imageData=campaignImages[campaign.id]
    if(imageData){
      try{
        const response=await fetch(imageData)
        const blob=await response.blob()
        const file=new File([blob],'lyne-campanha.jpg',{type:'image/jpeg'})
        if(navigator.canShare?.({files:[file]})&&navigator.share){
          await navigator.share({files:[file],text:message,title:campaign.name})
          return
        }
        alert('Este navegador não permite compartilhar a imagem diretamente. A imagem está salva nesta campanha; use o botão de imagem para abri-la e compartilhe pelo menu do celular.')
        window.open(imageData,'_blank','noopener,noreferrer')
        return
      }catch(error){
        if(error instanceof Error&&error.name==='AbortError')return
        alert('Não foi possível abrir o compartilhamento da imagem neste aparelho. Tente novamente ou compartilhe a imagem pela galeria.')
      }
    }
    try{
      if(!navigator.clipboard?.writeText)throw new Error('clipboard')
      await navigator.clipboard.writeText(message)
      alert('Legenda copiada! Adicione uma imagem à campanha para compartilhar a arte junto com o texto.')
    }catch{window.prompt('Copie a legenda para o Status do WhatsApp:',message)}
  }
  const deleteCampaign=async(campaign:Campaign)=>{
    if(!window.confirm('Deseja excluir a campanha "'+campaign.name+'"?'))return
    if(!supabase)return
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user)return
    const {error}=await supabase.from('campaigns').delete().eq('id',campaign.id).eq('user_id',userData.user.id)
    if(error){alert('Não foi possível excluir a campanha: '+error.message);return}
    setCampaigns(current=>current.filter(item=>item.id!==campaign.id))
  }
// Handlers de automações definidos no escopo do componente App.
  const resetAutomationForm=()=>{setAutomationName('');setAutomationAction('prepare_post');setAutomationProduct('');setAutomationPlatform('Shopee');setAutomationDate('');setAutomationStatus('draft');setAutomationMessage('');setEditingAutomation(null);setShowAutomationForm(false)}
  const openAutomationEdit=(item:Automation)=>{setEditingAutomation(item);setAutomationName(item.name);setAutomationAction(item.action_type);setAutomationProduct(item.product_id||'');setAutomationPlatform(item.platform);setAutomationDate(item.scheduled_for?new Date(item.scheduled_for).toISOString().slice(0,16):'');setAutomationStatus(item.status);setAutomationMessage(item.message||'');setShowAutomationForm(true)}
  const saveAutomation=async()=>{
    if(!automationName.trim()||!supabase)return
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user)return
    const payload={user_id:userData.user.id,name:automationName.trim(),action_type:automationAction,product_id:automationProduct||null,platform:automationPlatform,scheduled_for:automationDate?new Date(automationDate).toISOString():null,status:automationStatus,message:encodeAutomationMessage(automationAction,automationMessage.trim())}
    if(editingAutomation){
      const {data,error}=await supabase.from('automations').update(payload).eq('id',editingAutomation.id).eq('user_id',userData.user.id).select('id,name,action_type,product_id,platform,scheduled_for,status,message').single()
      if(error){alert('Não foi possível atualizar a automação: '+error.message);return}
      if(data)setAutomations(current=>current.map(item=>item.id===editingAutomation.id?normalizeAutomation(data):item))
    }else{
      const {data,error}=await supabase.from('automations').insert(payload).select('id,name,action_type,product_id,platform,scheduled_for,status,message').single()
      if(error){alert('Não foi possível salvar a automação: '+error.message);return}
      if(data)setAutomations(current=>[normalizeAutomation(data),...current])
    }
    resetAutomationForm()
  }
  const deleteAutomation=async(item:Automation)=>{
    if(!window.confirm('Deseja excluir a automação "'+item.name+'"?'))return
    if(!supabase)return
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user)return
    const {error}=await supabase.from('automations').delete().eq('id',item.id).eq('user_id',userData.user.id)
    if(error){alert('Não foi possível excluir a automação: '+error.message);return}
    setAutomations(current=>current.filter(a=>a.id!==item.id))
  }
  const retryAutomationRun=async(run:AutomationRun)=>{
    if(!supabase)return
    const automation=automations.find(item=>item.id===run.automation_id)
    if(!automation||automation.last_run_status!=='failed'||!run.scheduled_for||!automation.scheduled_for||new Date(automation.scheduled_for).getTime()!==new Date(run.scheduled_for).getTime()){
      alert('Esta falha não é mais a execução atual da automação. Atualize o histórico antes de tentar novamente.')
      return
    }
    if(!window.confirm('Deseja agendar uma nova tentativa para daqui a 1 minuto?'))return
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user){alert('Entre novamente na Lyne para tentar outra vez.');return}
    const nextSchedule=new Date(Date.now()+60*1000).toISOString()
    const {data,error}=await supabase.from('automations').update({status:'active',scheduled_for:nextSchedule,notification_sent_at:null,retry_count:0,last_run_status:null,last_run_message:'Nova tentativa agendada manualmente.'}).eq('id',run.automation_id).eq('user_id',userData.user.id).select('id').single()
    if(error||!data){alert('Não foi possível agendar a nova tentativa: '+(error?.message||'automação não encontrada.'));return}
    setAutomations(current=>current.map(item=>item.id===run.automation_id?{...item,status:'active',scheduled_for:nextSchedule,last_run_status:null}:item))
    const {data:runs,error:runError}=await supabase.from('automation_runs').select('id,automation_id,scheduled_for,started_at,status,action_type,result_message,error_message,attempt').order('started_at',{ascending:false}).limit(50)
    if(!runError)setAutomationRuns((runs||[]) as AutomationRun[])
    alert('Nova tentativa agendada para daqui a 1 minuto. Acompanhe o resultado no histórico.')
  }
  const toggleAutomation=async(item:Automation)=>{
    if(!supabase)return
    const nextStatus=item.status==='active'?'paused':'active'
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user)return
    const {error}=await supabase.from('automations').update({status:nextStatus}).eq('id',item.id).eq('user_id',userData.user.id)
    if(error){alert('Não foi possível alterar o status: '+error.message);return}
    setAutomations(current=>current.map(a=>a.id===item.id?{...a,status:nextStatus}:a))
  }

  const resetSaleForm=()=>{setEditingSale(null);setSaleProduct('');setSaleName('');setSalePlatform('Shopee');setSaleAmount('');setSaleCommission('');setSaleStatus('pending');setSaleDate(new Date().toISOString().slice(0,10));setSaleNotes('');setShowSaleForm(false)}
  const openSaleEdit=(item:AffiliateSale)=>{setEditingSale(item);setSaleProduct(item.product_id||'');setSaleName(item.product_name);setSalePlatform(item.platform);setSaleAmount(String(item.sale_amount).replace('.',','));setSaleCommission(String(item.commission_amount).replace('.',','));setSaleStatus(item.commission_status);setSaleDate(item.sale_date);setSaleNotes(item.notes||'');setShowSaleForm(true)}
  const saveSale=async()=>{
    if(!supabase)return
    const product=products.find(item=>item.id===saleProduct)
    const productName=(product?.name||saleName).trim()
    const amount=Number(saleAmount.trim().replace(/\./g,'').replace(',','.'))
    const commission=Number(saleCommission.trim().replace(/\./g,'').replace(',','.'))
    if(!productName){alert('Informe o nome do produto ou selecione um produto do catálogo.');return}
    if(!saleAmount.trim()||!Number.isFinite(amount)||amount<0){alert('Informe um valor de venda válido.');return}
    if(!saleCommission.trim()||!Number.isFinite(commission)||commission<0){alert('Informe uma comissão válida.');return}
    if(!saleDate){alert('Informe a data da venda.');return}
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user){alert('Entre novamente na Lyne para registrar vendas.');return}
    const payload={user_id:userData.user.id,product_id:product?.id||null,product_name:productName,platform:product?(product.platform==='Infoproduto'?'Infoproduto':product.platform==='Shopee'?'Shopee':'Outro'):salePlatform,sale_amount:amount,commission_amount:commission,commission_status:saleStatus,sale_date:saleDate,notes:saleNotes.trim()||null}
    const query=editingSale
      ?supabase.from('affiliate_sales').update(payload).eq('id',editingSale.id).eq('user_id',userData.user.id)
      :supabase.from('affiliate_sales').insert(payload)
    const {data,error}=await query.select('id,product_id,product_name,platform,sale_amount,commission_amount,commission_status,sale_date,notes').single()
    if(error){alert('Não foi possível '+(editingSale?'atualizar':'registrar')+' a venda: '+error.message);return}
    if(data)setSales(current=>editingSale?current.map(item=>item.id===editingSale.id?data as AffiliateSale:item):[data as AffiliateSale,...current])
    resetSaleForm()
  }
  const deleteSale=async(item:AffiliateSale)=>{
    if(!window.confirm('Deseja excluir o lançamento de "'+item.product_name+'"? Esta ação não pode ser desfeita.'))return
    if(!supabase)return
    const {data:userData}=await supabase.auth.getUser()
    if(!userData.user){alert('Entre novamente na Lyne para excluir lançamentos.');return}
    const {error}=await supabase.from('affiliate_sales').delete().eq('id',item.id).eq('user_id',userData.user.id)
    if(error){alert('Não foi possível excluir a venda: '+error.message);return}
    setSales(current=>current.filter(sale=>sale.id!==item.id))
  }
  const enablePushNotifications=async()=>{
    if(!supabase){alert('A conexão com o Supabase não está disponível.');return}
    if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
      alert('Este navegador não oferece suporte a notificações push. Abra a Lyne pelo Chrome no Android.')
      return
    }
    const publicKey=import.meta.env.VITE_WEB_PUSH_PUBLIC_KEY
    if(!publicKey){alert('A configuração das notificações ainda está sendo concluída. Tente novamente depois da publicação da próxima atualização.');return}
    setPushBusy(true)
    try{
      const permission=await Notification.requestPermission()
      if(permission!=='granted'){alert('A permissão de notificações não foi concedida. Você pode ativá-la nas configurações do navegador.');return}
      const registration=await navigator.serviceWorker.ready
      const applicationServerKey=decodeBase64Url(publicKey)
      let subscription=await registration.pushManager.getSubscription()
      if(subscription){
        const currentKey=subscription.options.applicationServerKey
        const currentBytes=currentKey?new Uint8Array(currentKey):null
        const keyMatches=!!currentBytes&&currentBytes.length===applicationServerKey.length&&currentBytes.every((byte,index)=>byte===applicationServerKey[index])
        if(!keyMatches){
          await subscription.unsubscribe()
          subscription=null
        }
      }
      if(!subscription){
        subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey})
      }
      const {error}=await supabase.functions.invoke('save-push-subscription',{body:{subscription:subscription.toJSON()}})
      if(error)throw error
      setPushEnabled(true)
      alert('Notificações da Lyne ativadas neste celular! 💜')
    }catch(error){
      console.error('Erro ao ativar notificações:',error)
      const detail = error instanceof Error ? error.message : String(error)
      alert('Falha ao ativar notificações: ' + detail)
    }finally{setPushBusy(false)}
  }

  const loadCreatorImage=(file?:File)=>{
    if(!file)return
    if(!file.type.startsWith('image/')){alert('Selecione um arquivo de imagem.');return}
    if(file.size>8*1024*1024){alert('A imagem deve ter até 8 MB.');return}
    const reader=new FileReader()
    reader.onload=()=>{setCreatorImage(String(reader.result||''));setGeneratedArt('')}
    reader.onerror=()=>alert('Não foi possível carregar esta imagem.')
    reader.readAsDataURL(file)
  }
  const createPromotionalArt=async()=>{
    const product=products.find(item=>item.id===selectedCreatorProduct)
    const productName=(product?.name||artTitle.trim()).trim()
    if(!productName){alert('Digite o nome do produto ou escolha um produto do catálogo.');return}
    setArtBusy(true)
    try{
      const canvas=document.createElement('canvas')
      const story=artFormat==='story'
      canvas.width=1080
      canvas.height=story?1920:1350
      const ctx=canvas.getContext('2d')
      if(!ctx)throw new Error('Seu navegador não conseguiu preparar a imagem.')
      const w=canvas.width,h=canvas.height,margin=76
      const editorial=artLayout==='editorial',spotlight=artLayout==='spotlight',showcase=artLayout==='showcase',collage=artLayout==='collage'
      const category=(product?.category||'').toLocaleLowerCase('pt-BR')
      const theme=/(beleza|maqui|cosm|skin|cabelo|perfum)/.test(category)
        ?{start:'#28101f',middle:'#71334f',end:'#180d1c',accent:'#f0a6c5',label:'BELEZA & CUIDADO'}
        :/(moda|acess|roupa|calçado|bolsa)/.test(category)
        ?{start:'#241b20',middle:'#76515c',end:'#171017',accent:'#e8bd9a',label:'MODA & ESTILO'}
        :/(casa|cozinha|decora|organiza|utilidade)/.test(category)
        ?{start:'#102526',middle:'#27645f',end:'#0b1719',accent:'#8ed2bd',label:'CASA & ROTINA'}
        :/(fitness|saúde|esport|bem-estar|nutri)/.test(category)
        ?{start:'#14271f',middle:'#35664b',end:'#0b1714',accent:'#b6dc8b',label:'BEM-ESTAR & ROTINA'}
        :/(infoproduto|digital|curso|e-book|ebook)/.test(category)
        ?{start:'#171b32',middle:'#3d4d79',end:'#101326',accent:'#a9c5ff',label:'CONTEÚDO DIGITAL'}
        :{start:'#10091f',middle:'#281044',end:'#0b0812',accent:'#b78aff',label:category?category.toLocaleUpperCase('pt-BR').slice(0,28):'ACHADINHO EM DESTAQUE'}
      const bg=ctx.createLinearGradient(0,0,w,h)
      if(editorial){bg.addColorStop(0,'#f6f0e8');bg.addColorStop(1,'#e9ddcf')}else if(showcase){bg.addColorStop(0,theme.start);bg.addColorStop(.58,theme.middle);bg.addColorStop(1,theme.end)}
      else if(spotlight){bg.addColorStop(0,'#171020');bg.addColorStop(.55,theme.middle);bg.addColorStop(1,'#170d24')}
      else if(collage){bg.addColorStop(0,'#24143a');bg.addColorStop(.55,theme.middle);bg.addColorStop(1,'#11101d')}
      else{bg.addColorStop(0,theme.start);bg.addColorStop(.55,theme.middle);bg.addColorStop(1,theme.end)}
      ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
      // Ilustrações específicas por nicho para variar a composição além das cores.
      const visualCategory=(category+' '+productName).toLocaleLowerCase('pt-BR')
      const motif=editorial?'rgba(88,65,52,.20)':showcase?theme.accent+'55':'rgba(255,255,255,.19)'
      const mx=w-205,my=story?285:225
      ctx.save();ctx.strokeStyle=motif;ctx.fillStyle=motif;ctx.lineWidth=9;ctx.lineCap='round';ctx.lineJoin='round'
      if(/beleza|maqui|cosm|skin|cabelo|perfum|facial|massageador/.test(visualCategory)){
        ctx.beginPath();ctx.roundRect(mx-65,my,78,145,17);ctx.fill();ctx.fillRect(mx-47,my-28,42,28)
        ctx.beginPath();ctx.roundRect(mx+38,my+35,72,110,16);ctx.stroke()
        ctx.beginPath();ctx.moveTo(mx+75,my-38);ctx.bezierCurveTo(mx+20,my+20,mx+40,my+62,mx+75,my+62);ctx.bezierCurveTo(mx+110,my+62,mx+130,my+20,mx+75,my-38);ctx.fill()
      }else if(/moda|acess|roupa|calç|bolsa|vestido|sapato/.test(visualCategory)){
        ctx.beginPath();ctx.arc(mx,my-25,22,Math.PI,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(mx,my-3);ctx.lineTo(mx-105,my+62);ctx.lineTo(mx+105,my+62);ctx.closePath();ctx.stroke()
        ctx.beginPath();ctx.roundRect(mx+125,my+80,90,82,15);ctx.stroke();ctx.beginPath();ctx.arc(mx+170,my+80,23,Math.PI,Math.PI*2);ctx.stroke()
      }else if(/casa|cozinha|decora|organiza|utilidade|lar/.test(visualCategory)){
        ctx.beginPath();ctx.moveTo(mx-45,my+125);ctx.lineTo(mx+25,my-5);ctx.lineTo(mx+95,my+125);ctx.closePath();ctx.stroke();ctx.beginPath();ctx.moveTo(mx+25,my-5);ctx.lineTo(mx+25,my+145);ctx.stroke()
        ctx.beginPath();ctx.moveTo(mx+135,my+145);ctx.lineTo(mx+135,my+45);ctx.quadraticCurveTo(mx+75,my+12,mx+98,my-5);ctx.quadraticCurveTo(mx+150,my+8,mx+135,my+75);ctx.quadraticCurveTo(mx+190,my+30,mx+205,my+58);ctx.quadraticCurveTo(mx+190,my+105,mx+135,my+95);ctx.stroke()
      }else if(/fitness|saúde|esport|bem-estar|nutri|academia/.test(visualCategory)){
        ctx.beginPath();ctx.roundRect(mx-75,my+40,150,25,12);ctx.fill();ctx.beginPath();ctx.roundRect(mx-108,my+8,28,90,9);ctx.fill();ctx.beginPath();ctx.roundRect(mx+80,my+8,28,90,9);ctx.fill()
        ctx.beginPath();ctx.arc(mx+10,my+155,48,Math.PI*1.12,Math.PI*1.88);ctx.stroke()
      }else if(/infoproduto|digital|curso|e-book|ebook|educa/.test(visualCategory)){
        ctx.beginPath();ctx.roundRect(mx-100,my,210,145,16);ctx.stroke();ctx.beginPath();ctx.moveTo(mx-100,my+32);ctx.lineTo(mx+110,my+32);ctx.stroke()
        ctx.beginPath();ctx.roundRect(mx-70,my+55,65,65,8);ctx.stroke();ctx.beginPath();ctx.moveTo(mx+18,my+62);ctx.lineTo(mx+82,my+62);ctx.moveTo(mx+18,my+87);ctx.lineTo(mx+82,my+87);ctx.moveTo(mx+18,my+112);ctx.lineTo(mx+65,my+112);ctx.stroke()
      }else{
        ctx.beginPath();ctx.arc(mx,my+35,65,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(mx+125,my-35);ctx.lineTo(mx+140,my+5);ctx.lineTo(mx+180,my+20);ctx.lineTo(mx+140,my+35);ctx.lineTo(mx+125,my+75);ctx.lineTo(mx+110,my+35);ctx.lineTo(mx+70,my+20);ctx.lineTo(mx+110,my+5);ctx.closePath();ctx.fill()
      }
      ctx.restore()
      if(collage){ctx.save();ctx.globalAlpha=.2;ctx.fillStyle=theme.accent;ctx.beginPath();ctx.arc(w*.86,h*.24,190,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.14;ctx.beginPath();ctx.arc(w*.12,h*.72,145,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.55;ctx.strokeStyle=theme.accent;ctx.lineWidth=5;ctx.beginPath();ctx.arc(w*.84,h*.25,245,Math.PI*.15,Math.PI*1.35);ctx.stroke();ctx.restore()}
      if(!editorial&&!showcase){
        const glow=ctx.createRadialGradient(w*.78,h*.18,8,w*.78,h*.18,w*.72)
        glow.addColorStop(0,spotlight?'rgba(255,255,255,.17)':'rgba(255,255,255,.16)');glow.addColorStop(1,'rgba(255,255,255,0)')
        ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
        ctx.save();ctx.globalAlpha=.18;ctx.strokeStyle=theme.accent;ctx.lineWidth=3
        ctx.beginPath();ctx.arc(w-70,story?430:330,170,Math.PI*.15,Math.PI*1.35);ctx.stroke()
        ctx.beginPath();ctx.arc(80,h-180,110,Math.PI*1.1,Math.PI*1.9);ctx.stroke()
        ctx.restore()
      }
      const ink=editorial?'#30251f':'#ffffff'
      const muted=editorial?'#76675d':'rgba(255,255,255,.7)'
      const accent=editorial?'#9b6746':spotlight?'#ff9868':theme.accent
      const brand=(workspaceName||'LYNE').toLocaleUpperCase('pt-BR').trim()
      ctx.fillStyle=editorial?'#76533e':theme.accent;ctx.font='bold 25px Arial'
      ctx.fillText(brand.slice(0,38),margin,story?105:88)
      ctx.fillStyle=accent;ctx.fillRect(margin,story?132:112,92,7)
      const tagY=story?190:164
      ctx.font='bold 20px Arial'
      const tagWidth=ctx.measureText(theme.label).width+38
      ctx.fillStyle=editorial?'rgba(155,103,70,.13)':'rgba(255,255,255,.12)'
      ctx.beginPath();ctx.roundRect(margin,tagY,tagWidth,42,18);ctx.fill()
      ctx.fillStyle=editorial?'#76533e':theme.accent
      ctx.fillText(theme.label,margin+19,tagY+28)
      ctx.fillStyle=ink;ctx.font=editorial?'bold 52px Georgia':'bold 58px Arial'
      const headline=editorial?'UMA ESCOLHA PARA CONHECER':showcase?'DESTAQUE DA CATEGORIA':spotlight?'OFERTA QUE MERECE ATENÇÃO':collage?'SEU PRÓXIMO ACHADO':'UM ACHADO PARA CONHECER'
      ctx.fillText(headline,margin,story?300:260)
      // Composição e proporção da foto variam conforme o nicho do produto.
      const categoryKind=/(beleza|maqui|cosm|skin|cabelo|perfum|facial|massageador)/.test(visualCategory)?'beauty'
        :/(moda|acess|roupa|calç|bolsa|vestido|sapato|tênis)/.test(visualCategory)?'fashion'
        :/(casa|cozinha|decora|organiza|utilidade|lar|vaso|planta)/.test(visualCategory)?'home'
        :/(fitness|saúde|esport|bem-estar|nutri|academia)/.test(visualCategory)?'fitness'
        :/(infoproduto|digital|curso|e-book|ebook|educa)/.test(visualCategory)?'digital':'general'
      const photoWidth=categoryKind==='beauty'?w-margin*2-260:categoryKind==='home'?w-margin*2-150:categoryKind==='digital'?w-margin*2-190:w-margin*2
      const photoHeight=categoryKind==='beauty'?(story?690:570):categoryKind==='home'?(story?620:520):categoryKind==='fitness'?(story?540:400):categoryKind==='digital'?(story?600:490):(story?700:500)
      const photoX=(w-photoWidth)/2
      const photoTop=categoryKind==='beauty'?(story?390:335):categoryKind==='home'?(story?390:335):categoryKind==='digital'?(story?410:355):categoryKind==='fitness'?(story?365:305):(story?380:325)
      ctx.save();ctx.shadowColor='rgba(0,0,0,.22)';ctx.shadowBlur=28;ctx.shadowOffsetY=12
      ctx.fillStyle='#ffffff';ctx.beginPath();ctx.roundRect(photoX,photoTop,photoWidth,photoHeight,categoryKind==='fashion'?12:categoryKind==='home'?48:30);ctx.fill();ctx.restore()
      if(creatorImage){
        const img=new Image()
        await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('Não foi possível abrir a foto selecionada.'));img.src=creatorImage})
        const pad=26,maxW=photoWidth-pad*2,maxH=photoHeight-pad*2
        if(artImageFit==='cover'){
          const scale=Math.max(maxW/img.width,maxH/img.height)*artImageZoom
          const dw=img.width*scale,dh=img.height*scale
          ctx.save();ctx.beginPath();ctx.roundRect(photoX+pad,photoTop+pad,maxW,maxH,18);ctx.clip()
          ctx.drawImage(img,photoX+pad+(maxW-dw)/2,photoTop+pad+(maxH-dh)/2,dw,dh)
          ctx.restore()
        }else{
          const scale=Math.min(maxW/img.width,maxH/img.height)
          const dw=img.width*scale,dh=img.height*scale
          ctx.drawImage(img,photoX+(photoWidth-dw)/2,photoTop+(photoHeight-dh)/2,dw,dh)
        }
      }else{
        ctx.fillStyle=theme.middle;ctx.font='bold 90px Arial';ctx.textAlign='center'
        ctx.fillText('✦',photoX+photoWidth/2,photoTop+photoHeight/2)
        ctx.textAlign='left'
      }
      const titleY=photoTop+photoHeight+(story?105:85)
      ctx.fillStyle=ink;ctx.font=editorial?'bold 62px Georgia':'bold 58px Arial'
      const words=productName.split(/\s+/);let line='',lines:string[]=[]
      for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>photoWidth&&line){lines.push(line);line=word}else line=test}
      if(line)lines.push(line)
      lines.slice(0,2).forEach((item,index)=>ctx.fillText(item,photoX,titleY+index*68))
      let detailY=titleY+Math.min(lines.length,2)*68+20
      if(product?.price&&product.price!=='—'&&product.price!=='A definir'){
        ctx.fillStyle=accent;ctx.font='bold 52px Arial';ctx.fillText(product.price,photoX,detailY+45);detailY+=82
      }
      const ctaY=Math.min(detailY+24,h-(story?300:220))
      if(spotlight){
        ctx.fillStyle=accent;ctx.beginPath();ctx.roundRect(photoX,ctaY,photoWidth,102,18);ctx.fill()
      }else{
        ctx.fillStyle=editorial?'#30251f':accent;ctx.beginPath();ctx.roundRect(photoX,ctaY,photoWidth,92,editorial?8:22);ctx.fill()
      }
      ctx.fillStyle='#ffffff';ctx.font='bold 34px Arial';ctx.textAlign='center'
      ctx.fillText(spotlight?'VEJA OS DETALHES':'CONFIRA NO LINK',photoX+photoWidth/2,ctaY+(spotlight?63:58))
      ctx.textAlign='left';ctx.fillStyle=muted;ctx.font='22px Arial'
      ctx.fillText('Consulte preço e condições atualizados no anúncio',margin,h-72)
      setGeneratedArt(canvas.toDataURL('image/png'))
    }catch(error){console.error('Erro ao criar arte:',error);alert(error instanceof Error?error.message:'Não foi possível criar a arte.')}
    finally{setArtBusy(false)}
  }
  const createAiPromotionalArt=async()=>{
    const product=products.find(item=>item.id===selectedCreatorProduct)
    const productName=(product?.name||artTitle.trim()).trim()
    if(!productName){alert('Digite o nome do produto ou escolha um produto do catálogo.');return}
    if(!supabase){setAiArtMessage('O Supabase não está configurado nesta versão.');return}
    setAiArtBusy(true);setAiArtMessage('Preparando um cenário exclusivo com IA...')
    try{
      const {data,error}=await supabase.functions.invoke('generate-image',{body:{
        productName,
        category:product?.category||'',
        brand:workspaceName,
        format:artFormat
      }})
      if(error)throw error
      if(!data?.image)throw new Error(data?.error||'O serviço não retornou uma imagem.')
      setGeneratedArt(data.image)
      setAiArtMessage('Imagem criada com IA. Confira os detalhes antes de publicar.')
    }catch(error){
      setAiArtMessage(error instanceof Error?error.message:'Não foi possível gerar a imagem.')
    }finally{setAiArtBusy(false)}
  }
  const downloadPromotionalArt=()=>{
    if(!generatedArt)return
    const link=document.createElement('a')
    link.href=generatedArt;link.download='lyne-arte-divulgacao.png';document.body.appendChild(link);link.click();link.remove()
  }
  const createContent=async(requestOverride?:string,options?:{platform?:string;format?:string;tone?:string})=>{
    const request=(requestOverride??prompt).trim()
    const platformSetting=options?.platform??creatorPlatform
    const formatSetting=options?.format??creatorFormat
    const toneSetting=options?.tone??creatorTone
    if(!request||generating)return
    setGenerating(true)
    setGenerated('')
    setGeneratedVersions([])
    try{
      const normalized=request.toLocaleLowerCase('pt-BR')
      const selectedProduct=products.find(item=>item.id===selectedCreatorProduct)
      const isInfo=platformSetting==='infoproduto'||(platformSetting==='auto'&&(normalized.includes('infoproduto')||normalized.includes('curso')||normalized.includes('ebook')||normalized.includes('e-book')))
      const product=selectedProduct?.name||request.replace(/^(por favor[,! ]*)?(crie|criar|faça|faca|escreva|gere|monte|mont(e|ar))\\s+(uma?\\s+)?(legenda|texto|post|publicação|publicacao|roteiro|mensagem|conteúdo|conteudo)?\\s*(para|sobre|de|do|da)?\\s*/i,'').replace(/^(divulgar|promover)\\s+/i,'').replace(/[.!?]+$/,'').trim()||'este produto'
      const price=selectedProduct&&selectedProduct.price!=='—'&&selectedProduct.price!=='A definir'?selectedProduct.price:''
      const format=formatSetting==='auto'?(normalized.includes('whatsapp')||normalized.includes('grupo')?'whatsapp':normalized.includes('reels')||normalized.includes('vídeo')||normalized.includes('video')?'reels':normalized.includes('story')?'stories':'instagram'):formatSetting
      const storyAngles=isInfo?[
        {opening:'👀 Tem curiosidade sobre '+product+'?',body:'Passe para conhecer a proposta e descobrir o que esse conteúdo oferece.'},
        {opening:'🔎 O que vale observar antes de escolher?',body:'Confira o conteúdo, o que está incluído e as condições de acesso na página.'},
        {opening:'✨ Talvez seja o próximo passo que você procura!',body:'Conheça os detalhes de '+product+' e avalie se combina com seu momento.'}
      ]:[
        {opening:'👀 Posso te mostrar um achadinho?',body:'Olha só: '+product+'. Abra o anúncio e descubra todos os detalhes.'},
        {opening:'🔎 O que observar antes de comprar?',body:'Compare as fotos, leia a descrição e confira as avaliações de quem já comprou.'},
        {opening:'✨ Gostou da ideia? Então vale conferir!',body:'Veja as informações de '+product+' no anúncio e decida se é uma boa escolha para você.'}
      ]
      const toneOpenings={
        urgente:['⏰ Achou interessante? Confira a oferta enquanto estiver disponível.','Antes de decidir, confira as condições e a disponibilidade no anúncio.','Não deixe de verificar os detalhes desta oferta!'],
        criativo:['👀 Um achadinho chamou minha atenção!','🔎 Vamos descobrir os detalhes desta opção?','✨ Mais uma ideia para sua lista de desejos!'],
        profissional:['Conheça esta opção: '+product+'.','Veja os detalhes e as informações disponíveis antes de escolher.','Uma sugestão para analisar com tranquilidade.'],
        persuasivo:storyAngles.map(item=>item.opening)
      }
      const toneBodies={
        urgente:['Abra o anúncio para consultar preço, condições e disponibilidade.','Confira as informações atualizadas diretamente na página do produto.','Veja os detalhes agora e avalie se vale aproveitar.'],
        criativo:['Dê uma espiadinha nas fotos e descubra todos os detalhes.','Explore o anúncio e veja se essa opção combina com você.','Quem sabe esse não era o achadinho que faltava na sua lista?'],
        profissional:['Consulte fotos, descrição e avaliações para tomar sua decisão.','Analise as características e as condições apresentadas no anúncio.','Confira as informações do produto diretamente na página.'],
        persuasivo:storyAngles.map(item=>item.body)
      }
      const ctas=format==='whatsapp'
        ? ['Quer ver? Me peça o link por aqui! 💬','Ficou com vontade de conferir? Me chama!','Posso te enviar o link. É só me chamar!']
        : isInfo
          ? ['Acesse o link e conheça a proposta! 🔗','Confira o conteúdo completo na página!','Clique para saber mais e avaliar se é para você!']
          : ['Toque no link e veja as fotos! 🛍️','Abra o anúncio, confira as avaliações e os detalhes!','Gostou? Acesse a oferta e confira!']
      const nicheHashtags:Record<string,string>={
        'Beleza e cuidados pessoais':'#Beleza #Autocuidado #DicasDeBeleza',
        'Casa e decoração':'#CasaEDecoracao #Lar #DicasParaCasa',
        'Moda e acessórios':'#Moda #Acessorios #Estilo #InspoDeLook #TendenciasDeModa',
        'Maternidade e bebê':'#Maternidade #MundoDoBebe #DicasParaMamas',
        'Eletrônicos e tecnologia':'#Tecnologia #Eletronicos #DicasTech',
        'Educação e infoprodutos':'#Aprendizado #Conhecimento #Desenvolvimento',
        'Fitness e saúde':'#BemEstar #VidaSaudavel #Fitness',
        'Produtos variados':'#Achadinhos #DicaDeCompra #Ofertas',
        'Outro':'#Dicas #Novidades #Recomendacoes'
      }
      const productContext=(selectedProduct?.category+' '+selectedProduct?.name+' '+request).toLocaleLowerCase('pt-BR')
      const productHashtags =
        /beleza|facial|massageador|skincare|maquiagem|cabelo|pele|serum|sérum|creme|cosmet/.test(productContext) ? '#Beleza #CuidadosComAPele #Autocuidado #Skincare' :
        /moda|roupa|vestido|blusa|calca|calça|sapato|bolsa|acessorio|acessório|look/.test(productContext) ? '#Moda #Acessorios #Estilo #InspoDeLook' :
        /casa|cozinha|decor|organiz|limpeza|utensilio|utensílio/.test(productContext) ? '#Casa #CasaOrganizada #Decoracao #DicasParaCasa' :
        /bebe|bebê|infantil|maternidade|fralda|brinquedo/.test(productContext) ? '#Maternidade #MundoDoBebe #DicasParaMamas' :
        /eletron|eletrôn|tecnolog|fone|celular|smartwatch|computador/.test(productContext) ? '#Tecnologia #Eletronicos #AchadinhosTech' :
        /fitness|academia|treino|esporte|exercicio|exercício|yoga/.test(productContext) ? '#Fitness #VidaAtiva #Treino' :
        /papelaria|caderno|caneta|escolar|material escolar/.test(productContext) ? '#Papelaria #VoltaAsAulas #Organizacao' : ''
      const hashtags=(productHashtags||nicheHashtags[businessNiche]||'#Achadinhos #DicaDeCompra #Ofertas')+(isInfo?' #Infoproduto':'')+(platformSetting==='shopee'?' #Shopee':'')
      const versions=storyAngles.map((angle,index)=>{
        const opening=(toneOpenings[toneSetting as keyof typeof toneOpenings]||toneOpenings.persuasivo)[index]
        const description=(toneBodies[toneSetting as keyof typeof toneBodies]||toneBodies.persuasivo)[index]
        const body=format==='stories'?description:angle.body
        const cta=creatorCta!=='auto'?creatorCta:ctas[index]
        const priceLine=price?'\n💰 '+price:''
        const contentBody=body+priceLine
        if(format==='stories')return ['STORY 1\n'+opening,'STORY 2\n'+contentBody,'STORY 3\n'+cta].join(String.fromCharCode(10)+String.fromCharCode(10))+'\n\n'+hashtags
        if(format==='reels')return ['ABERTURA\n'+opening,'APRESENTAÇÃO\n'+contentBody,'CHAMADA\n'+cta].join(String.fromCharCode(10)+String.fromCharCode(10))+'\n\n'+hashtags
        if(format==='whatsapp')return [opening,angle.body+priceLine,cta].join(String.fromCharCode(10)+String.fromCharCode(10))
        return [opening,angle.body+priceLine,cta,hashtags].join(String.fromCharCode(10)+String.fromCharCode(10))
      })
      await Promise.resolve()
      setGeneratedVersions(versions)
      setGenerated(versions.join(String.fromCharCode(10)+String.fromCharCode(10)+'------------------------------'+String.fromCharCode(10)+String.fromCharCode(10)))
    }catch(error){
      console.error('Erro ao montar conteúdo:',error)
      alert('Não foi possível montar o conteúdo. Tente novamente.')
    }finally{setGenerating(false)}
  }
  const saveContent=(value:string)=>{
    const item:SavedContent={id:Date.now(),text:value,product:products.find(p=>p.id===selectedCreatorProduct)?.name||prompt.trim().slice(0,70)||'Conteúdo sem título',platform:creatorPlatform==='shopee'?'Shopee':creatorPlatform==='infoproduto'?'Infoproduto':creatorPlatform==='outro'?'Outro':'Automático',format:creatorFormat==='auto'?'Formato automático':creatorFormat,savedAt:new Date().toLocaleString('pt-BR')}
    setSavedContents(current=>{const next=[item,...current];try{localStorage.setItem('lyne-saved-contents-v1',JSON.stringify(next))}catch{}return next})
    void (async()=>{if(!supabase)return;const {data:userData}=await supabase.auth.getUser();if(!userData.user)return;const {error}=await supabase.from('affiliate_saved_contents').upsert({id:item.id,user_id:userData.user.id,content:item.text,product:item.product,platform:item.platform,format:item.format,saved_at:item.savedAt},{onConflict:'id,user_id'});if(error)console.error('Erro ao sincronizar conteúdo salvo:',error.message)})()
  }
  const reuseSavedContent=(item:SavedContent)=>{
    const product=products.find(product=>product.name===item.product)
    const platform=item.platform==='Shopee'?'shopee':item.platform==='Infoproduto'?'infoproduto':item.platform==='Outro'?'outro':'auto'
    const format=['instagram','reels','stories','whatsapp'].includes(item.format)?item.format:'auto'
    const nextTone=creatorTone==='persuasivo'?'criativo':creatorTone==='criativo'?'profissional':creatorTone==='profissional'?'urgente':'persuasivo'
    const productName=product?.name||item.product
    setSelectedCreatorProduct(product?.id||'')
    setPrompt(productName)
    setCreatorPlatform(platform)
    setCreatorFormat(format)
    setCreatorTone(nextTone)
    setActive('Criador de conteúdo')
    createContent(productName,{platform,format,tone:nextTone})
  }
  const removeSavedContent=(id:number)=>{
    setSavedContents(current=>{const next=current.filter(item=>item.id!==id);try{localStorage.setItem('lyne-saved-contents-v1',JSON.stringify(next))}catch{}return next})
    void (async()=>{if(!supabase)return;const {data:userData}=await supabase.auth.getUser();if(!userData.user)return;const {error}=await supabase.from('affiliate_saved_contents').delete().eq('id',id).eq('user_id',userData.user.id);if(error)console.error('Erro ao excluir conteúdo sincronizado:',error.message)})()
  }
  const copySavedContent=async(value:string)=>{await navigator.clipboard?.writeText(value);alert('Conteúdo copiado!')}
  const copyVersion=async(value:string,index:number)=>{
    await navigator.clipboard?.writeText(value)
    setCopiedVersion(index)
    setTimeout(()=>setCopiedVersion(null),1600)
  }
  const copy=async()=>{await navigator.clipboard?.writeText(generated);setCopied(true);setTimeout(()=>setCopied(false),1600)}
  useEffect(()=>{try{localStorage.setItem('lyne-assistant-history-v1',JSON.stringify(lyneMessages))}catch{}},[lyneMessages])
  const handleLyneAssistantMessage=()=>{
    const request=prompt.trim()
    if(!request)return
    const normalized=request.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    const activeProducts=products.filter(item=>item.status==='Ativo')
    const pendingOffers=offerQueue.filter(item=>item.status==='pending').length
    const productsWithoutLink=activeProducts.filter(item=>!item.affiliateUrl?.trim()).length
    const validSales=sales.filter(item=>item.commission_status!=='cancelled')
    const recordedCommission=validSales.reduce((sum,item)=>sum+Number(item.commission_amount||0),0)
    const recordedSales=validSales.length
    const findProduct=(items:Product[])=>items.find(item=>normalized.includes(item.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()))
    const mentionedProduct=findProduct(products)
    const previousRecommendation=[...lyneMessages].reverse().find(message=>message.role==='assistant'&&message.text.includes('Minha sugestão é começar por'))
    const recommendationMatch=previousRecommendation?.text.match(/Minha sugestão é começar por (.+?) \(/)
    const savedRecommendation=(()=>{try{return localStorage.getItem('lyne-last-recommendation-v1')||''}catch{return ''}})()
    const previousProductName=recommendationMatch?.[1]||savedRecommendation
    const previousProduct=mentionedProduct||(previousProductName?products.find(item=>item.name.toLowerCase()===previousProductName.toLowerCase()):undefined)
    const productSales=previousProduct?validSales.filter(item=>item.product_id===previousProduct.id||item.product_name.toLowerCase()===previousProduct.name.toLowerCase()):[]
    const isRecommendationQuestion=/por que|porque|qual o motivo|motivo da indicacao|motivo da recomendacao|por qual razao/.test(normalized)&&(/indic|recomend|suger|food plan/.test(normalized)||!!previousRecommendation||!!savedRecommendation)
    const asksClicks=/clique|cliques|acesso|acessos|visita|visitas/.test(normalized)
    const asksConversion=/conversao|taxa de conversao/.test(normalized)
    const asksPerformance=/bom resultado|bons resultados|esta dando certo|esta funcionando|vale a pena|desempenho/.test(normalized)
    const asksContentStrategy=/(estrategia|plano de divulgacao|plano pratico|plano de conteudo|ideias de posts|ideias de conteudo|chamadas para acao|transformar os cliques em vendas|conteudo e divulgacao)/.test(normalized)&&/(crie|mont|sugir|recomend|qual|como|plano|ideias)/.test(normalized)
    const asksContentProduction=/(roteiro|legenda|conteudos completos|conteudo completo|prontos para publicar|sequencia de stories|posts completos)/.test(normalized)&&/(prepare|crie|gere|monte|produza|quero)/.test(normalized)
    const asksPlatformAdaptation=/(adapt|adapte|adapta|formato de cada rede|cada plataforma|redes sociais|instagram.*whatsapp|whatsapp.*instagram)/.test(normalized)&&/(instagram|whatsapp|rede|plataforma|canal)/.test(normalized)
    const asksClicksWithoutSales=asksClicks&&/(nenhuma venda|sem venda|sem vendas|nao vendeu|nao gerou venda|zero vendas|muitos cliques|varios cliques)/.test(normalized)&&/(recomend|o que fazer|como agir|qual estrategia|qual acao|devo fazer)/.test(normalized)
    let answer=''
    if(asksPlatformAdaptation){
      const name=previousProduct?.name||'o produto'
      const priceReference=previousProduct?.price&&previousProduct.price!=='—'?`${previousProduct.price} (preço cadastrado como referência; confirme o valor e as condições atuais na página oficial)`:'consulte o preço e as condições atuais na página oficial'
      const productDataNote=previousProduct?`\n\nCONTEXTO DISPONÍVEL NO CATÁLOGO\n- Produto: ${previousProduct.name}\n- Categoria cadastrada: ${previousProduct.category||'não informada'}\n- Plataforma: ${previousProduct.platform}\n- Preço cadastrado: ${previousProduct.price&&previousProduct.price!=='—'?previousProduct.price:'não informado'}\n- Comissão estimada (dado interno; não incluir no conteúdo para compradores): ${previousProduct.commission&&previousProduct.commission!=='A definir'?previousProduct.commission:'não informada'}\n- Link de afiliada cadastrado: ${previousProduct.affiliateUrl?.trim()||'não cadastrado'}\nSe houver link cadastrado, inclua o endereço completo diretamente nos CTAs e nas mensagens de Status/grupo. O preço cadastrado é apenas referência; oriente a conferir valor e condições atuais na página oficial.\nUse a categoria apenas como contexto amplo. Ela não comprova benefícios, ingredientes, resultados, público indicado ou características específicas. Para afirmar esses detalhes, consulte a página oficial.`:'\n\nNenhum produto específico foi identificado no catálogo. Selecione ou mencione o produto para personalizar o conteúdo.'
      answer=`Vou montar uma sequência de três dias com formatos, ganchos e CTAs diferentes: descoberta, informação útil e decisão consciente. Também vou evitar repetir a mesma estrutura entre Instagram e WhatsApp e não vou inventar características da oferta.${productDataNote}

INSTAGRAM — DIA 1 | DESCOBERTA
Reel (15–20 s)
Gancho falado: “Você já abriu a página de um produto e ficou sem saber o que olhar primeiro?”
Cena 1: apareça em vídeo ou use imagens neutras relacionadas ao produto, sem sugerir benefícios não verificados.
Cena 2: texto na tela: “O que é o ${name}?”
Cena 3: “Estou reunindo as informações para você consultar com calma. Veja o que a página oficial apresenta.”
Legenda: “Nem sempre a primeira chamada mostra tudo. Se você está conhecendo o ${name}, abra a apresentação, leia os detalhes e anote suas dúvidas antes de decidir.”
Stories: enquete “O que você olha primeiro: conteúdo ou preço?”; em seguida, mostre uma tela com “Hoje vamos conhecer o ${name} sem pressa”; finalize com o adesivo de link.
CTA: “Abra a apresentação e veja se a proposta faz sentido para você.”

WHATSAPP — DIA 1 | CONVERSA LEVE
Status: “Estou conhecendo uma opção nova: ${name}.” / “Minha dica é olhar os detalhes antes de decidir.” / “Quer conferir também? A apresentação está aqui: [seu link de afiliada]”.
Mensagem para o grupo: “💜 Pessoal, trouxe uma opção para quem está conhecendo o ${name}. Não vou resumir o que ainda não confirmei; deixo aqui a apresentação para vocês conferirem conteúdo e condições: [seu link de afiliada].”

INSTAGRAM — DIA 2 | CONTEÚDO QUE AJUDA
Carrossel de 5 slides — checklist prático:
1. “Antes de escolher, confira estes 4 pontos”
2. “Conteúdo: o que está incluído na oferta?”
3. “Indicação: para quem o produtor apresenta a oferta?”
4. “Preço: ${priceReference}”
5. “Condições: leia as regras e tire suas dúvidas na página oficial.”
Legenda: “Use este carrossel como checklist ao avaliar o ${name}. As respostas precisam estar na página oficial — assim você compara as informações sem depender apenas da chamada.”
Stories: transforme cada ponto do carrossel em uma pergunta rápida; no último Story, convide a pessoa a abrir a página oficial pelo link.
CTA: “Salve o checklist e consulte a oferta com estes pontos em mente.”

WHATSAPP — DIA 2 | RESPOSTA OBJETIVA
Status: “Está em dúvida sobre o que conferir numa oferta?” / “Olhe conteúdo, indicação, preço e condições — sempre na página oficial.” / “Preço cadastrado: ${priceReference}. Apresentação do ${name}: [seu link de afiliada]”.
Mensagem para o grupo: “💜 Deixo um checklist para quem está avaliando o ${name}: confira o que está incluído, para quem é indicado e as condições atuais. Preço cadastrado: ${priceReference}. As informações completas estão na página oficial: [seu link de afiliada].”

INSTAGRAM — DIA 3 | DECISÃO SEM PRESSÃO
Stories interativos + publicação estática
Tela 1: “Ainda está avaliando o ${name}?”
Tela 2: “Você já conferiu o conteúdo, o preço e as condições?”
Tela 3: enquete “Já conferi tudo” / “Ainda preciso olhar”
Publicação estática: “Decidir com calma também é uma escolha inteligente.” Na legenda, convide a pessoa a revisar a apresentação oficial, comparar com o que procura e só então decidir.
Caixa de perguntas nos Stories: “Qual informação ainda falta para você decidir?” Responda apenas com dados confirmados pelo produtor.
CTA: “Confira o que falta e decida no seu tempo.”

WHATSAPP — DIA 3 | LEMBRETE PESSOAL
Status: “Passando para deixar o link para quem queria consultar com calma.” / “Confira conteúdo, preço e condições atualizadas do ${name}.” / “Apresentação oficial: [seu link de afiliada]”.
Mensagem para o grupo: “💜 Para quem pediu o link do ${name}, está aqui novamente: [seu link de afiliada]. Confiram os detalhes e as condições diretamente na página. Se não for o que procuram agora, tudo bem.”

PERSONALIZAÇÃO E PUBLICAÇÃO
- No Instagram, priorize gancho visual, texto curto na tela, interação nos Stories e conteúdo que possa ser salvo.
- No WhatsApp, use frases mais próximas e diretas; no grupo, compartilhe como indicação informativa, sem pressão e sem repetir mensagens em excesso.
- Antes de publicar, confira os detalhes específicos diretamente na página oficial. Não acrescente benefícios ou indicações que não estejam confirmados.
- Use links identificáveis por canal quando possível. Compartilhe manualmente no Status e no grupo; a Lyne ainda não publica automaticamente nem importa cliques.
- Depois dos três dias, compare os cliques de cada canal no painel de afiliados e as vendas do mesmo período registradas em Resultados. ${previousProduct?'O produto selecionado está cadastrado como '+previousProduct.platform+(previousProduct.category?' na categoria '+previousProduct.category:'')+'.':''}`
    } else if(asksContentProduction){
      const name=previousProduct?.name||'o produto'
      const productDataNote=previousProduct?'\n\nCONTEXTO DO CATÁLOGO: '+previousProduct.name+' · Categoria: '+(previousProduct.category||'não informada')+' · Plataforma: '+previousProduct.platform+' · Preço cadastrado: '+(previousProduct.price&&previousProduct.price!=='—'?previousProduct.price:'não informado')+'. Comissão estimada: '+(previousProduct.commission&&previousProduct.commission!=='A definir'?previousProduct.commission:'não informada')+' (dado interno; nunca incluir no texto para compradores). Link de afiliada: '+(previousProduct.affiliateUrl?.trim()||'não cadastrado')+'. Se houver link cadastrado, inclua o endereço completo diretamente nos CTAs e nas mensagens. O preço cadastrado é apenas referência; confirme valor e condições na página oficial. Use a categoria apenas como contexto amplo; não deduza benefícios, resultados ou características específicas. Confirme esses detalhes na página oficial.':'\n\nNenhum produto específico foi identificado no catálogo. Mencione ou selecione um produto para personalizar os conteúdos.'
      answer='Aqui estão os 3 conteúdos para '+name+'. Vou aproveitar os dados disponíveis no catálogo, mas eles não substituem a página oficial; quando um detalhe não está confirmado, usei chamadas para consultar a página oficial em vez de inventar informações.'+productDataNote+'\n\nDIA 1 — REEL: DESPERTAR INTERESSE\nRoteiro: Cena 1: “Está conhecendo o ${name}? Veja algumas informações antes de decidir.” Cena 2: “Conheci o '+name+' e estou conferindo os detalhes para entender se ele combina com essa necessidade.” Cena 3: “Antes de decidir, veja o que está incluído e as condições.”\nTexto na tela: “Conheça os detalhes antes de decidir”.\nLegenda: “Se você está conhecendo o '+name+', vale consultar a apresentação oficial e conferir os detalhes. Consulte a apresentação oficial, confira o conteúdo e veja se faz sentido para você.”\nStories: 1) “Você costuma pesquisar bem antes de escolher um produto?” 2) “Estou conhecendo o '+name+'.” 3) “Veja os detalhes e as condições no link.”\nCTA: “Acesse o link e confira a apresentação oficial.”\n\nDIA 2 — CARROSSEL: ESCLARECER DÚVIDAS\nSlides: 1) “O que saber antes de conhecer o '+name+'” 2) “O que está incluído? Consulte a descrição completa na página oficial.” 3) “Para quem é indicado? Confira a indicação feita pelo produtor.” 4) “Preço e condições: consulte os valores atualizados na página oficial.” 5) “Leia todos os detalhes na página oficial.”\nLegenda: “Separei os principais pontos para você avaliar com calma. As informações sobre conteúdo, indicação e condições devem ser conferidas diretamente na página oficial.”\nStories: mostre os slides em sequência e finalize com o link.\nCTA: “Confira o conteúdo completo e as condições no link.”\n\nDIA 3 — VÍDEO CURTO: AJUDAR NA DECISÃO\nRoteiro: “Ainda tem dúvidas sobre o '+name+'? Antes de comprar, confira o que está incluído, para quem é indicado, o preço e as condições na página oficial. Compare com o que você procura e decida sem pressa.”\nLegenda: “A melhor escolha é aquela feita com informação. Consulte a página oficial do '+name+', leia as condições e avalie se atende ao que você procura.”\nStories: 1) “Ficou com alguma dúvida?” 2) “Confira as informações oficiais e as condições.” 3) “O link está aqui para você consultar.”\nCTA: “Se fizer sentido para você, veja a oferta pelo link.”\n\nAntes de publicar, confira os detalhes específicos diretamente na página oficial. Não acrescente benefícios, indicações ou resultados que não estejam comprovados. Não use depoimentos, resultados, promessas ou benefícios que não estejam comprovados. Depois acompanhe os cliques no painel de afiliados e registre as vendas reais em Resultados; a Lyne ainda não importa cliques automaticamente.'
    } else if(asksContentStrategy){
      const name=previousProduct?.name||'o produto'
      answer='Para '+name+', eu montaria um teste de divulgação de 3 dias, sem prometer vendas e sem inventar benefícios que ainda não foram confirmados. Antes de publicar, confira a página oficial, preço, condições, avaliações e quais benefícios o produtor realmente apresenta. Dia 1 — apresente o problema e desperte interesse: faça um Reel ou story com uma situação que o público reconheça, explique de forma honesta como o produto se relaciona com ela e termine com “Quer conhecer os detalhes? Acesse o link e veja se faz sentido para você”. Dia 2 — esclareça dúvidas: publique um carrossel ou sequência de stories com informações verificadas da oferta, para quem ela é indicada segundo a página oficial, o que está incluído e as condições de compra. CTA: “Confira o conteúdo completo e as condições no link”. Dia 3 — reforce a decisão sem pressão: faça um vídeo curto respondendo às dúvidas mais comuns e mostre novamente onde consultar os detalhes. CTA: “Se fizer sentido para seu momento, veja a oferta pelo link”. Durante os 3 dias, use um link identificável por canal quando a plataforma permitir, anote os cliques no painel de afiliados e compare com as vendas do mesmo período. Depois avalie qual conteúdo gerou mais cliques e ajuste uma variável por vez: gancho, formato ou CTA. Na Lyne, registre as vendas reais em Resultados; ela ainda não importa cliques automaticamente. '+(previousProduct?'O produto está cadastrado como '+previousProduct.platform+(previousProduct.category?' na categoria '+previousProduct.category:'')+'.':'')
    } else if(asksClicksWithoutSales){
      answer='Se o '+(previousProduct?.name||'produto')+' recebe muitos cliques, mas não gera vendas, isso pode indicar uma dificuldade de conversão — mas ainda não revela sozinho a causa. Eu recomendo: 1) confirme se cliques e vendas são do mesmo link e período; 2) revise preço, frete, prazo, avaliações e disponibilidade da oferta; 3) confira se a página de destino abre corretamente e se o processo de compra está simples; 4) avalie se o público atraído tem interesse real no produto; 5) teste uma nova abordagem de conteúdo e chamada para ação, mudando uma variável por vez. Não aumente o investimento antes de entender o problema. A Lyne ainda não importa cliques automaticamente, então use os números do painel de afiliados e as vendas registradas em Resultados. '+(previousProduct?'Para '+previousProduct.name+', há '+productSales.length+' venda(s) registrada(s) na Lyne.':'')
    } else if(asksClicks){
      answer='Para acompanhar os cliques, consulte o painel de afiliados da plataforma em que o link foi gerado: na Shopee, veja os relatórios de desempenho de afiliados; em uma plataforma de infoprodutos, procure os relatórios de divulgação ou links. Selecione sempre o mesmo período e, quando possível, filtre pelo produto ou link. Importante: a Lyne ainda não captura nem armazena automaticamente a quantidade de cliques, então não vou inventar esse número. Por enquanto, anote os cliques informados pela plataforma e compare com as vendas registradas em Resultados.'
      if(previousProduct)answer='Para acompanhar os cliques do '+previousProduct.name+', consulte o painel de afiliados da plataforma em que esse link foi gerado e filtre pelo mesmo período da sua divulgação. A Lyne confirma que o produto está '+(previousProduct.status==='Ativo'?'ativo':'cadastrado')+' e '+(previousProduct.affiliateUrl?.trim()?'tem link cadastrado':'ainda precisa de link')+', mas ainda não captura automaticamente os cliques. Confira esse número no painel da plataforma; depois compare o mesmo período com as vendas lançadas em Resultados. Não vou tratar link cadastrado como se fosse clique recebido.'
    } else if(asksConversion){
      answer='A taxa de conversão é calculada assim: (vendas ÷ cliques) × 100. Exemplo: 2 vendas a partir de 100 cliques = 2% de conversão. Para calcular a sua taxa real, precisamos dos cliques informados pelo painel da plataforma e das vendas do mesmo produto no mesmo período. A Lyne ainda não importa cliques automaticamente, então não consigo calcular essa taxa apenas com o link cadastrado.'
      if(previousProduct)answer='Para calcular a conversão do '+previousProduct.name+', use: (vendas ÷ cliques) × 100. Precisamos comparar cliques e vendas do mesmo período. A Lyne tem '+productSales.length+' venda(s) registrada(s) para esse produto, mas ainda não recebe automaticamente a quantidade de cliques; consulte esse dado no painel da plataforma antes de calcular a taxa.'
    } else if(asksPerformance){
      answer=previousProduct?'Para avaliar se '+previousProduct.name+' está dando resultado, acompanhe quatro indicadores no mesmo período: cliques no painel da plataforma, vendas, taxa de conversão e comissão. Na Lyne, '+productSales.length+' venda(s) estão registradas para esse produto'+(productSales.length?' e somam '+productSales.reduce((sum,item)=>sum+Number(item.commission_amount||0),0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+' em comissões.':'; ainda não há venda registrada para ele')+' A Lyne ainda não coleta cliques automaticamente. Se houver cliques e nenhuma venda, teste outro conteúdo, público ou chamada; se quase não houver cliques, trabalhe a apresentação e a distribuição do link.':'Para avaliar um produto, compare cliques, vendas, taxa de conversão e comissão no mesmo período. A Lyne acompanha as vendas e comissões que você registra, mas ainda não coleta cliques automaticamente. Sem os dois números — cliques e vendas — não é possível calcular a conversão.'
    } else if(isRecommendationQuestion){
      answer=previousProduct
        ?'Indiquei '+previousProduct.name+' porque ele está ativo no seu catálogo e já tem link de afiliada cadastrado. Isso significa que está pronto para você preparar uma divulgação, não que já seja o produto com maior potencial de vendas. Para descobrir se vale priorizá-lo, acompanhe cliques no painel da plataforma e registre vendas e comissões na Lyne.'
        :'Minha indicação anterior foi baseada nos dados disponíveis no seu catálogo, principalmente no status ativo e na existência de um link de afiliada. Isso indica que o produto está pronto para divulgação, mas não prova que ele venda mais. Precisamos acompanhar cliques, vendas e comissões.'
    } else if(/produto|divulgar|prioridade|comecar|primeiro/.test(normalized)){
      if(!activeProducts.length)answer='Ainda não encontrei produtos ativos no seu catálogo. Ative ou cadastre um produto em Produtos para que eu possa sugerir o que divulgar.'
      else{
        const candidate=activeProducts.find(item=>item.affiliateUrl?.trim())||activeProducts[0]
        try{localStorage.setItem('lyne-last-recommendation-v1',candidate.name)}catch{}
        answer='Minha sugestão é começar por '+candidate.name+' ('+candidate.platform+(candidate.category?' · '+candidate.category:'')+'). '+(candidate.affiliateUrl?'Ele já tem link de afiliada cadastrado, então está pronto para preparar uma divulgação.':'Antes de divulgar, complete o link de afiliada desse produto.')+' Depois, confira os cliques no painel da plataforma e registre as vendas e comissões na Lyne. Só com esses dados poderemos comparar o desempenho real.'
      }
    } else if(/venda|comissao|resultado|desempenho|relatorio/.test(normalized)){
      answer=recordedSales?'Você registrou '+recordedSales+' venda(s), com '+recordedCommission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+' em comissões não canceladas. Esses números refletem apenas os lançamentos feitos na Lyne; os cliques ainda precisam ser consultados no painel da plataforma.':'Ainda não há vendas registradas. Por isso, não consigo apontar um produto campeão nem calcular desempenho real. Registre suas vendas em Resultados e consulte os cliques no painel da Shopee ou da plataforma do infoproduto para comparar os mesmos períodos.'
    } else if(/campanha|promocao/.test(normalized)){
      answer='Posso ajudar a estruturar uma campanha. Você tem '+activeProducts.length+' produto(s) ativo(s) no catálogo e '+campaigns.length+' campanha(s) cadastrada(s). Escolha produto, canal e datas em Campanhas; revise preços, disponibilidade e links antes de publicar. Depois, acompanhe cliques no painel da plataforma e registre as vendas na Lyne.'
    } else if(/oferta|fila|whatsapp|compartilhar/.test(normalized)){
      answer='Sua fila tem '+pendingOffers+' oferta(s) aguardando compartilhamento. '+(pendingOffers?'Abra Fila de ofertas para revisar as mensagens e compartilhar manualmente.':'Você pode montar uma fila com seus produtos ativos que já tenham link de afiliada.')+' A Lyne prepara e organiza as ofertas; o compartilhamento ainda é feito por você.'
    } else if(/link/.test(normalized)){
      answer=productsWithoutLink?'Encontrei '+productsWithoutLink+' produto(s) ativo(s) sem link de afiliada. Complete esses links em Produtos antes de preparar as divulgações.':'Todos os seus produtos ativos têm link de afiliada cadastrado. Isso confirma que os links estão preenchidos, mas não informa quantos cliques receberam. Para ver acessos, consulte os relatórios da plataforma de afiliados.'
    } else if(/ajuda|pode fazer|o que voce faz|como pode ajudar/.test(normalized)){
      answer='Posso analisar seu catálogo, sugerir prioridades, orientar campanhas, organizar a fila de ofertas e interpretar vendas e comissões registradas. Também explico como acompanhar cliques e conversão nos painéis das plataformas. Ainda não busco métricas externas nem registro cliques automaticamente; quando um dado não estiver disponível, vou avisar em vez de inventar.'
    } else{
      answer='Posso ajudar com catálogo, prioridades de divulgação, campanhas, fila de ofertas, cliques e resultados. No momento vejo '+activeProducts.length+' produto(s) ativo(s), '+campaigns.length+' campanha(s) cadastrada(s) e '+recordedSales+' venda(s) registrada(s). Faça uma pergunta específica e vou orientar com os dados disponíveis, deixando claro o que ainda precisa ser consultado fora da Lyne.'
    }
    if(previousProduct){
      const registeredLink=previousProduct.affiliateUrl?.trim()
      if(registeredLink)answer=answer.split('[seu link de afiliada]').join(registeredLink)
      const registeredPrice=previousProduct.price?.trim()
      if(registeredPrice&&registeredPrice!=='—'){
        const priceReference=registeredPrice+' (preço cadastrado como referência; confirme o valor e as condições atuais na página oficial)'
        answer=answer.split('[preço e condições atuais]').join(priceReference).split('[dados atuais]').join(priceReference)
      }
    }
    setLyneMessages(current=>[...current,{role:'user',text:request},{role:'assistant',text:answer}])
    setPrompt('')
  }
  const Sidebar=()=> <aside className={'sidebar '+(mobileOpen?'open':'')}><div className="brand"><img className="brand-image" src="/brand.svg" alt="Lyne Automação"/><button className="mobile-close" onClick={()=>setMobileOpen(false)}><X size={19}/></button></div><div className="workspace-wrap"><button type="button" className="workspace workspace-trigger" aria-expanded={workspaceMenuOpen} onClick={()=>{setWorkspaceMenuOpen(open=>!open);setProfileMenuOpen(false)}}><div className="workspace-avatar">L</div><div><b>{workspaceName}</b><small>Plano inicial</small></div><ChevronDown size={15} className={workspaceMenuOpen?"menu-chevron expanded": "menu-chevron"}/></button>{workspaceMenuOpen&&<div className="sidebar-popover workspace-popover"><b>{workspaceName}</b><span>Gerencie as informações do seu espaço de trabalho.</span><button type="button" onClick={()=>{setActive("Meu negócio");setWorkspaceMenuOpen(false);setMobileOpen(false)}}><Building2 size={14}/> Configurações do negócio</button></div>}</div><p className="nav-caption">MENU PRINCIPAL</p><nav>{nav.map(item=><button key={item.label} className={'nav-item '+(active===item.label?'selected':'')} onClick={()=>{setActive(item.label);setMobileOpen(false)}}><item.icon size={18}/><span>{item.label}</span>{item.label==='Lyne IA'&&<span className="new-tag">IA</span>}</button>)}</nav><div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><b>Precisa de ajuda?</b><p>Estamos aqui para facilitar suas vendas.</p><button onClick={()=>setActive('Lyne IA')}>Falar com a Lyne <ArrowUpRight size={14}/></button></div><div className="profile-wrap"><button type="button" className="profile profile-trigger" aria-expanded={profileMenuOpen} onClick={()=>{setProfileMenuOpen(open=>!open);setWorkspaceMenuOpen(false)}}><div className="profile-avatar">A</div><div><b>Minha conta</b><small>Afiliada</small></div><ChevronDown size={15} className={profileMenuOpen?"menu-chevron expanded": "menu-chevron"}/></button>{profileMenuOpen&&<div className="sidebar-popover profile-popover"><b>Minha conta</b><span>{accountEmail||"Conta conectada"}</span><button type="button" onClick={()=>{setActive("Minha conta");setProfileMenuOpen(false);setMobileOpen(false)}}><UserRound size={14}/> Dados da conta</button></div>}</div></div></aside>
  return <div className="app-shell"><Sidebar/>{mobileOpen&&<div className="scrim" onClick={()=>setMobileOpen(false)}/>}<main className="main"><header className="topbar"><button className="menu-btn" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><div className={"status status-"+serviceStatus} title={serviceStatus==="online"?"Conexão com o banco de dados confirmada":serviceStatus==="checking"?"Verificando conexão":serviceStatus==="offline"?"Sem conexão com o serviço de dados":"Serviço de dados não configurado"}><i/> {serviceStatus==="online"?"Lyne conectada":serviceStatus==="checking"?"Verificando conexão":serviceStatus==="offline"?"Conexão instável":"Modo limitado"}</div><button className="icon-btn" onClick={enablePushNotifications} disabled={pushBusy} title={pushEnabled?"Notificações ativadas":"Ativar notificações no celular"} aria-label="Ativar notificações no celular"><Bell size={18}/>{!pushEnabled&&<i/>}</button><div className="top-profile-wrap"><button type="button" className="top-avatar" aria-label="Abrir menu da minha conta" aria-expanded={profileMenuOpen} onClick={()=>{setProfileMenuOpen(open=>!open);setWorkspaceMenuOpen(false)}}>{(accountName||accountEmail||"A").trim().charAt(0).toUpperCase()}</button>{profileMenuOpen&&<div className="sidebar-popover top-profile-popover"><b>Minha conta</b><span>{accountName||accountEmail||"Conta conectada"}</span><button type="button" onClick={()=>{setActive("Minha conta");setProfileMenuOpen(false);setMobileOpen(false)}}><UserRound size={14}/> Dados da conta</button><button type="button" onClick={()=>{setProfileMenuOpen(false);signOut()}}><LogOut size={14}/> Sair da conta</button></div>}</div></div></header><div className="page">
    {active==='Meu negócio'&&<><div className="welcome-row"><div><div className="eyebrow">CONFIGURAÇÕES DO WORKSPACE</div><h1>Meu negócio <span>✦</span></h1><p className="subheading">Personalize o espaço onde você organiza suas divulgações.</p></div></div><section className="panel account-panel"><div className="panel-head"><div><h3>Identidade do negócio</h3><p>O nome exibido no menu da sua Lyne</p></div><Building2 size={19} className="muted"/></div><label className="account-field-label">Nome do negócio</label><input className="field" value={workspaceNameDraft} onChange={e=>setWorkspaceNameDraft(e.target.value)} maxLength={60} placeholder="Ex.: Promos da Lyne"/><label className="account-field-label" style={{display:'block',marginTop:18}}>Nicho de atuação</label><select className="field" value={businessNicheDraft} onChange={e=>setBusinessNicheDraft(e.target.value)}><option>Produtos variados</option><option>Beleza e cuidados pessoais</option><option>Casa e decoração</option><option>Moda e acessórios</option><option>Maternidade e bebê</option><option>Eletrônicos e tecnologia</option><option>Educação e infoprodutos</option><option>Fitness e saúde</option><option>Outro</option></select><p className="creator-product-hint">Essa preferência ficará salva no seu negócio e poderá orientar futuras sugestões da Lyne.</p><div className="account-info-row"><span>Plano atual</span><b>Inicial</b></div><div className="account-info-row"><span>Plataformas do seu negócio</span><b>Shopee e Infoprodutos</b></div>{accountMessage&&<p className="account-message">{accountMessage}</p>}<div className="modal-actions"><button className="primary-btn" onClick={saveWorkspaceName} disabled={accountBusy}><Save size={15}/>{accountBusy?'Salvando...':'Salvar alterações'}</button></div></section></>}
    {active==='Minha conta'&&<><div className="welcome-row"><div><div className="eyebrow">PERFIL E ACESSO</div><h1>Minha conta <span>✦</span></h1><p className="subheading">Consulte seus dados de acesso e gerencie sua sessão.</p></div></div><section className="panel account-panel"><div className="panel-head"><div><h3>Dados da conta</h3><p>Informações vinculadas ao seu acesso na Lyne</p></div><UserRound size={19} className="muted"/></div><div className="account-info-row"><span>Nome</span><b>{accountName||'Não informado'}</b></div><div className="account-info-row"><span>E-mail de acesso</span><b>{accountEmail||'Carregando...'}</b></div><div className="account-info-row"><span>Perfil</span><b>Afiliada</b></div>{accountMessage&&<p className="account-message">{accountMessage}</p>}<div className="modal-actions"><button className="secondary-btn account-logout" onClick={signOut} disabled={accountBusy}><LogOut size={15}/>{accountBusy?'Aguarde...':'Sair da conta'}</button></div></section></>}
    {active==='Visão geral'&&<><div className="welcome-row"><div><div className="eyebrow"><span/> {currentDate}</div><h1>{getGreeting()}! Vamos vender mais? <span>✦</span></h1><p className="subheading">Aqui está um resumo do seu negócio. Prepare-se para um dia produtivo.</p></div><button className="primary-btn" onClick={()=>{setActive('Produtos');setShowAdd(true)}}><Plus size={17}/> Novo produto</button></div>
    <div className="notice"><div className="notice-icon"><Sparkles size={18}/></div><div><b>Seu espaço de vendas está pronto para crescer!</b><p>Cadastre seus produtos e organize suas campanhas para começar.</p></div><button onClick={()=>setActive('Lyne IA')}>Conhecer a Lyne IA <ArrowUpRight size={15}/></button></div>
    <div className="section-head"><div><h2>Visão geral</h2><p>Indicadores do seu negócio</p></div><button className="period-btn">Últimos 7 dias <ChevronDown size={15}/></button></div>
    <div className="metrics"><Metric icon={<Package/>} label="Produtos cadastrados" value={String(dashboardStats.total)} note="Total no seu catálogo" tone="orange" onClick={()=>{setStatusFilter('todos');setSearch('');setActive('Produtos')}}/><Metric icon={<Check/>} label="Produtos ativos" value={String(dashboardStats.active)} note="Prontos para divulgação" tone="violet" onClick={()=>{setStatusFilter('active');setSearch('');setActive('Produtos')}}/><Metric icon={<Clock3/>} label="Produtos pausados" value={String(dashboardStats.paused)} note="Temporariamente pausados" tone="blue" onClick={()=>{setStatusFilter('paused');setSearch('');setActive('Produtos')}}/><Metric icon={<Wallet/>} label="Comissões estimadas" value={dashboardStats.estimatedCommissions} note="Soma das estimativas cadastradas" tone="pink" onClick={()=>{setStatusFilter('todos');setSortBy('comissao-maior');setSearch('');setActive('Produtos')}}/></div>
    <div className="content-grid"><section className="panel chart-panel"><div className="panel-head"><div><h3>Desempenho dos últimos 7 dias</h3><p>Vendas e comissões lançadas na Lyne</p></div><span className="demo-pill">{dashboardWeek.count} VENDAS</span></div>{dashboardWeek.count===0?<div className="empty-chart"><div className="chart-art"><ChartNoAxesCombined size={34}/></div><b>Seu gráfico está pronto para receber dados</b><p>Registre suas vendas em Resultados para acompanhar a evolução semanal aqui.</p></div>:<><div className="dashboard-week-summary"><div><small>Valor vendido</small><b>{dashboardWeek.totalSales.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</b></div><div><small>Comissões</small><b>{dashboardWeek.totalCommission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</b></div></div><div className="sales-chart">{dashboardWeek.buckets.map(bucket=><div className="sales-chart-column" key={bucket.key}><div className="sales-bars"><div className="sales-bar sale-bar" style={{height:(bucket.sales/dashboardWeek.maxValue*100)+'%'}}/><div className="sales-bar commission-bar" style={{height:(bucket.commission/dashboardWeek.maxValue*100)+'%'}}/></div><small>{bucket.label}</small></div>)}</div><div className="sales-chart-legend"><span><i className="sale-legend"/> Valor vendido</span><span><i className="commission-legend"/> Comissão</span></div></>}</section><section className="panel"><div className="panel-head"><div><h3>Atividade recente</h3><p>Vendas e divulgações mais recentes</p></div><Clock3 size={17} className="muted"/></div>{dashboardActivities.length===0?<div className="activity-empty"><div className="activity-icon"><Zap size={18}/></div><b>Tudo tranquilo por aqui</b><p>Suas vendas e divulgações aparecerão neste espaço conforme você usar a Lyne.</p></div>:<div className="campaign-list dashboard-activity-list">{dashboardActivities.map(item=><div className="campaign-row" key={item.id}><div className="campaign-main"><div className="campaign-icon">{item.kind==='sale'?<Wallet size={17}/>:item.kind==='offer'?<Send size={17}/>:<CalendarDays size={17}/>}</div><div><b>{item.title}</b><small>{item.subtitle}</small></div></div><strong>{item.value}</strong></div>)}</div>}</section></div>
    <section className="panel daily-actions-panel"><div className="panel-head"><div><h3>Central de ações do dia</h3><p>Pendências identificadas automaticamente pela Lyne</p></div><span className="demo-pill">{dailyActions.filter(item=>item.count>0).length} PENDÊNCIAS</span></div><div className="daily-actions-list">{dailyActions.map((action,index)=><button className="daily-action-row" key={action.title} onClick={action.run}><span className="daily-action-icon"><action.icon size={18}/></span><span className="daily-action-copy"><b>{action.title}</b><small>{action.description}</small></span>{action.count>0?<strong>{action.count}</strong>:<ArrowUpRight size={17} className="daily-action-arrow"/>}</button>)}</div></section>
    <section className="ai-banner"><div className="ai-orb"><Sparkles size={25}/></div><div><span>CONHEÇA SUA ASSISTENTE</span><h2>Uma ideia pode virar sua próxima venda.</h2><p>Conte para a Lyne o que você quer divulgar. Ela ajuda a criar conteúdos e planejar campanhas.</p></div><button onClick={()=>setActive('Lyne IA')}>Conversar com a Lyne <ArrowUpRight size={16}/></button></section></>}
    {active==='Produtos'&&<><div className="welcome-row"><div><div className="eyebrow">CATÁLOGO</div><h1>Seus produtos</h1><p className="subheading">Organize seus links de afiliada e acompanhe suas ofertas.</p></div><button className="primary-btn" onClick={()=>setShowAdd(true)}><Plus size={17}/> Adicionar produto</button></div><div className="panel product-panel"><div className="toolbar"><div className="searchbox"><Search size={17}/><input placeholder="Buscar produto..." value={search} onChange={e=>setSearch(e.target.value)}/></div><select className="field" value={platformFilter} onChange={e=>setPlatformFilter(e.target.value)}><option value="todos">Todas as plataformas</option><option value="shopee">Shopee</option><option value="infoproduto">Infoprodutos</option><option value="outro">Outros</option></select><select className="field" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="todas">Todas as categorias</option>{categories.map(category=><option key={category} value={category}>{category}</option>)}</select><select className="field" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="todos">Todos os status</option><option value="active">Ativos</option><option value="draft">Rascunhos</option><option value="paused">Pausados</option></select><select className="field" value={sortBy} onChange={e=>setSortBy(e.target.value)}><option value="recentes">Mais recentes</option><option value="preco-menor">Menor preço</option><option value="preco-maior">Maior preço</option><option value="comissao-menor">Menor comissão</option><option value="comissao-maior">Maior comissão</option></select><span className="muted small">{productsLoading?'Carregando...':filtered.length+' produtos'}</span></div><div className="table-wrap"><table><thead><tr><th>PRODUTO</th><th>PLATAFORMA</th><th>PREÇO</th><th>COMISSÃO</th><th>STATUS</th><th>AÇÕES</th></tr></thead><tbody>{filtered.map(p=><tr key={p.id}><td><b>{p.name}</b><small>{p.category}</small></td><td><span className="platform">{p.platform}</span></td><td>{money(p.price)}</td><td>{p.commission}</td><td><span className={'pill '+(p.status==='Ativo'?'active':'draft')}>{p.status}</span></td><td><div className="action-buttons"><button className="secondary-btn" onClick={()=>startEdit(p)}><Pencil size={14}/> Editar</button><button className="secondary-btn" onClick={()=>deleteProduct(p)} title="Excluir produto" aria-label={'Excluir '+p.name}><Trash2 size={14}/> Excluir</button></div></td></tr>)}</tbody></table>{filtered.length===0&&<div className="no-results">Nenhum produto encontrado.</div>}</div></div>{showAdd&&<div className="modal-backdrop"><div className="modal"><div className="modal-head"><div><h3>Novo produto</h3><p>Adicione um item ao seu catálogo</p></div><button className="icon-btn" onClick={()=>setShowAdd(false)}><X/></button></div><label>Nome do produto</label><input className="field" value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Ex.: Massageador facial"/><label>Plataforma</label><select className="field" value={newPlatform} onChange={e=>setNewPlatform(e.target.value)}><option value="shopee">Shopee</option><option value="infoproduto">Infoproduto</option><option value="outro">Outro</option></select><label>Categoria (opcional)</label><input className="field" value={newCategory} onChange={e=>setNewCategory(e.target.value)} placeholder="Ex.: Beleza, Casa, Educação..."/><label>Preço (opcional)</label><input className="field" inputMode="decimal" value={newPrice} onChange={e=>setNewPrice(e.target.value)} placeholder="Ex.: 39,90"/><label>Comissão estimada em R$ (opcional)</label><input className="field" inputMode="decimal" value={newCommission} onChange={e=>setNewCommission(e.target.value)} placeholder="Ex.: 8,50"/><label>Link de afiliada (opcional)</label><input className="field" value={affiliateUrl} onChange={e=>setAffiliateUrl(e.target.value)} placeholder="Cole seu link de afiliada"/><div className="modal-actions"><button className="secondary-btn" onClick={()=>setShowAdd(false)}>Cancelar</button><button className="primary-btn" onClick={addProduct}>Salvar produto</button></div></div></div>}{editingProduct&&<div className="modal-backdrop"><div className="modal"><div className="modal-head"><div><h3>Editar produto</h3><p>Atualize as informações do seu catálogo</p></div><button className="icon-btn" onClick={()=>setEditingProduct(null)}><X/></button></div><label>Nome do produto</label><input className="field" value={editName} onChange={e=>setEditName(e.target.value)} placeholder="Nome do produto"/><label>Plataforma</label><select className="field" value={editPlatform} onChange={e=>setEditPlatform(e.target.value)}><option value="shopee">Shopee</option><option value="infoproduto">Infoproduto</option><option value="outro">Outro</option></select><label>Categoria (opcional)</label><input className="field" value={editCategory} onChange={e=>setEditCategory(e.target.value)} placeholder="Ex.: Beleza, Casa, Educação..."/><label>Preço (opcional)</label><input className="field" inputMode="decimal" value={editPrice} onChange={e=>setEditPrice(e.target.value)} placeholder="Ex.: 39,90"/><label>Comissão estimada em R$ (opcional)</label><input className="field" inputMode="decimal" value={editCommission} onChange={e=>setEditCommission(e.target.value)} placeholder="Ex.: 8,50"/><label>Status do produto</label><select className="field" value={editStatus} onChange={e=>setEditStatus(e.target.value)}><option value="draft">Rascunho</option><option value="active">Ativo</option><option value="paused">Pausado</option></select><label>Link de afiliada (opcional)</label><input className="field" value={editAffiliateUrl} onChange={e=>setEditAffiliateUrl(e.target.value)} placeholder="Cole seu link de afiliada"/><div className="modal-actions"><button className="secondary-btn" onClick={()=>setEditingProduct(null)}>Cancelar</button><button className="primary-btn" onClick={saveEdit}>Salvar alterações</button></div></div></div>}</>}
    {active==='Criador de conteúdo'&&<><div className="welcome-row"><div><div className="eyebrow">ESTÚDIO CRIATIVO</div><h1>Criador de conteúdo</h1><p className="subheading">Transforme ideias em textos prontos para divulgar.</p></div></div><div className="panel creator"><div className="creator-title"><div className="ai-orb small-orb"><WandSparkles/></div><div><h3>O que vamos criar hoje?</h3><p>Descreva o produto ou a campanha que deseja divulgar.</p></div></div><div className="creator-product-picker"><label htmlFor="creator-product">Usar produto já cadastrado</label><select id="creator-product" className="field" value={selectedCreatorProduct} onChange={e=>{const id=e.target.value;setSelectedCreatorProduct(id);const product=products.find(item=>item.id===id);if(product){setPrompt([product.name,product.category&&product.category!=='Sem categoria'?'Categoria: '+product.category:'',product.price&&product.price!=='—'?'Preço cadastrado: '+product.price:'',product.commission&&product.commission!=='A definir'?'Comissão estimada: '+product.commission:''].filter(Boolean).join('. '));setCreatorPlatform(product.platform==='Shopee'?'shopee':product.platform==='Infoproduto'?'infoproduto':'outro');setGenerated('');setGeneratedVersions([])}}}><option value="">Escolher um produto cadastrado...</option>{products.map(product=><option key={product.id} value={product.id}>{product.name} · {product.platform}</option>)}</select><p className="creator-product-hint">Ao escolher, a Lyne preenche o texto com os dados disponíveis do cadastro. Você pode editar antes de gerar. As hashtags também consideram o nicho definido em Meu negócio.</p></div><div className="creator-options"><div><label>Plataforma</label><select className="field" value={creatorPlatform} onChange={e=>setCreatorPlatform(e.target.value)}><option value="auto">Detectar automaticamente</option><option value="shopee">Shopee</option><option value="infoproduto">Infoprodutos</option><option value="outro">Outro produto/serviço</option></select></div><div><label>Formato</label><select className="field" value={creatorFormat} onChange={e=>setCreatorFormat(e.target.value)}><option value="auto">Detectar automaticamente</option><option value="instagram">Legenda Instagram</option><option value="reels">Roteiro para Reels</option><option value="stories">Sequência de Stories</option><option value="whatsapp">Mensagem WhatsApp</option></select></div><div><label>Estilo do texto</label><select className="field" value={creatorTone} onChange={e=>setCreatorTone(e.target.value)}><option value="persuasivo">Persuasivo</option><option value="criativo">Criativo</option><option value="urgente">Urgente (sem falsa escassez)</option><option value="profissional">Profissional</option></select></div><div><label>Chamada para ação</label><select className="field" value={creatorCta} onChange={e=>setCreatorCta(e.target.value)}><option value="auto">Automática</option><option value="Clique no link e confira agora! 🔗">Clique no link e confira agora</option><option value="Comente EU QUERO para receber o link! 💬">Comente EU QUERO</option><option value="Me chame no Direct para receber o link! ✉️">Chame no Direct</option><option value="Responda esta mensagem que eu envio o link! 💬">Responder para receber o link</option></select></div></div><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Ex.: Divulgue um massageador facial portátil destacando praticidade e benefícios..."/><button className="primary-btn" onClick={()=>createContent()} disabled={generating||!prompt.trim()}><Sparkles size={16}/> {generating?'Criando conteúdo...':'Criar conteúdo'}</button><div className="panel campaign-panel" style={{marginTop:18}}>
<div className="panel-head"><div><h3><Sparkles size={16}/> Criar arte de divulgação</h3><p>Monte uma imagem pronta para Instagram ou WhatsApp, sem API paga.</p></div></div>
<label className="account-field-label">Estilo do layout</label>
<select className="field" value={artLayout} onChange={e=>{setArtLayout(e.target.value as 'minimal'|'editorial'|'spotlight'|'showcase'|'collage');setGeneratedArt('')}}><option value="minimal">Minimalista · clean e elegante</option><option value="editorial">Editorial · sofisticado</option><option value="spotlight">Destaque · oferta em evidência</option><option value="showcase">Vitrine · tons suaves e formas orgânicas</option><option value="collage">Composição · camadas e elementos gráficos</option></select>
<label className="account-field-label">Formato da imagem</label>
<select className="field" value={artFormat} onChange={e=>{setArtFormat(e.target.value as 'feed'|'story');setGeneratedArt('')}}><option value="feed">Feed do Instagram (1080 × 1350)</option><option value="story">Story / Status (1080 × 1920)</option></select>
<label className="account-field-label">Nome do produto</label>
<input className="field" value={artTitle} onChange={e=>setArtTitle(e.target.value)} placeholder="Digite o nome ou selecione no catálogo" />
<label className="account-field-label">Foto do produto (opcional)</label>
<input className="field" type="file" accept="image/*" onChange={e=>{loadCreatorImage(e.target.files?.[0]);setArtImageZoom(1)}}/>
{creatorImage&&<><label className="account-field-label">Enquadramento da foto</label>
<select className="field" value={artImageFit} onChange={e=>{setArtImageFit(e.target.value as 'cover'|'contain');setGeneratedArt('')}}><option value="cover">Destacar produto · preencher quadro e recortar bordas</option><option value="contain">Mostrar imagem inteira · sem recorte</option></select>
{artImageFit==='cover'&&<><label className="account-field-label">Zoom da foto: {artImageZoom.toFixed(1)}×</label>
<input className="field" type="range" min="1" max="2.5" step="0.1" value={artImageZoom} onChange={e=>{setArtImageZoom(Number(e.target.value));setGeneratedArt('')}}/><div style={{margin:"10px 0 16px",padding:10,borderRadius:14,background:"rgba(255,255,255,.06)",border:"1px solid rgba(190,140,255,.22)"}}><small style={{display:"block",marginBottom:8,color:"inherit"}}>Prévia do enquadramento · atualiza ao mover o zoom</small><div style={{width:"100%",aspectRatio:artFormat==="story"?"1.47 / 1":"2.19 / 1",overflow:"hidden",borderRadius:10,background:"#fff",display:"flex",alignItems:"center",justifyContent:"center"}}><img src={creatorImage} alt="Prévia do recorte da foto" style={{width:"100%",height:"100%",objectFit:"cover",transform:"scale("+artImageZoom+")",transformOrigin:"center",transition:"transform .08s linear"}}/></div></div></>}</>}
<p className="creator-product-hint">Dica: para prints de sites, use “Destacar produto”. Para fotos já recortadas, escolha “Mostrar imagem inteira”. A imagem fica no seu dispositivo e não é enviada ao servidor.</p>
<p className="creator-product-hint">Se não enviar uma foto, a Lyne cria uma arte tipográfica com o nome e o preço cadastrados. O modo “Gerar cenário com IA” pode consumir créditos da API.</p><p className="creator-product-hint">O modo “Gerar cenário com IA” cria uma imagem nova e pode consumir créditos da API. A cobrança só acontece quando você toca nesse botão; a chave fica protegida no servidor.</p>{aiArtMessage&&<p className="creator-product-hint" role="status">{aiArtMessage}</p>}
{creatorImage&&<div style={{display:'flex',alignItems:'center',gap:12,marginBottom:14}}><img src={creatorImage} alt="Foto selecionada para a arte" style={{width:76,height:76,objectFit:'cover',borderRadius:12}}/><button className="secondary-btn" onClick={()=>{setCreatorImage('');setGeneratedArt('')}}>Remover foto</button></div>}
<div style={{display:'flex',gap:10,flexWrap:'wrap'}}><button className="primary-btn" onClick={createPromotionalArt} disabled={artBusy}><WandSparkles size={16}/>{artBusy?'Criando arte...':'Criar imagem'}</button><button className="secondary-btn" onClick={createAiPromotionalArt} disabled={aiArtBusy||artBusy}><Sparkles size={15}/>{aiArtBusy?'Gerando com IA...':'Gerar cenário com IA'}</button>{generatedArt&&<button className="secondary-btn" onClick={downloadPromotionalArt}><Save size={15}/> Baixar PNG</button>}</div>
{generatedArt&&<div style={{marginTop:16}}><img src={generatedArt} alt="Prévia da arte de divulgação criada pela Lyne" style={{display:'block',width:'100%',maxWidth:440,height:'auto',margin:'0 auto',borderRadius:16,border:'1px solid rgba(190,140,255,.25)'}}/><p className="creator-product-hint">Prévia da arte. Revise o nome, o preço e a foto antes de publicar.</p></div>}
</div>{generatedVersions.length>0&&<div className="generated"><div className="panel-head"><div><b>3 versões prontas para você escolher</b><p className="muted small">Ângulos diferentes para variar suas divulgações.</p></div><button className="secondary-btn" onClick={copy}>{copied?<Check size={15}/>:<Copy size={15}/>} {copied?'Tudo copiado':'Copiar todas'}</button></div><div className="creator-versions">{generatedVersions.map((version,index)=><div className="creator-version" key={index}><div className="version-head"><b>Versão {index+1}</b><div className="version-actions"><button className="secondary-btn" onClick={()=>saveContent(version)}><Plus size={14}/> Salvar</button><button className="secondary-btn" onClick={()=>copyVersion(version,index)}>{copiedVersion===index?<Check size={14}/>:<Copy size={14}/>} {copiedVersion===index?'Copiada':'Copiar'}</button></div></div><div className="creator-copy-lines">{version.split(String.fromCharCode(10)).map((line,lineIndex)=><p className="creator-copy-line" key={lineIndex}>{line||' '}</p>)}</div></div>)}</div></div>}<div className="saved-library"><div className="panel-head"><div><b>Biblioteca de conteúdos</b><p className="muted small">Seus textos favoritos ficam guardados na sua conta.</p></div><span className="saved-count">{savedContents.length} salvos</span></div>{savedContents.length===0?<p className="muted small">Sua biblioteca está vazia. Toque em “Salvar” em uma versão para guardá-la aqui.</p>:<div className="saved-list">{savedContents.map(item=><div className="saved-item" key={item.id}><div className="saved-item-head"><div><b>{item.product}</b><p className="muted small">{item.platform} · {item.format} · {item.savedAt}</p></div><div className="version-actions"><button className="secondary-btn" onClick={()=>reuseSavedContent(item)}><Sparkles size={14}/> Criar novas versões</button><button className="secondary-btn" onClick={()=>copySavedContent(item.text)}><Copy size={14}/> Copiar</button><button className="icon-btn" aria-label="Excluir conteúdo salvo" onClick={()=>removeSavedContent(item.id)}><Trash2 size={15}/></button></div></div><pre>{item.text}</pre></div>)}</div>}</div><p className="disclaimer">Conteúdo criado gratuitamente com modelos da Lyne. Revise as informações da oferta antes de publicar.</p></div></>}
    {active==='Shopee'&&<><div className="welcome-row"><div><div className="eyebrow">INTEGRAÇÃO DE AFILIADOS</div><h1>Shopee <span>✦</span></h1><p className="subheading">Teste a comunicação segura entre a Lyne e a API Aberta de Afiliados da Shopee.</p></div></div><div className="panel campaign-panel"><div className="panel-head"><div><h3>Conexão com Shopee</h3><p>API de Afiliados · GraphQL</p></div><ShoppingBag size={20} className="muted"/></div><div className="report-note"><Sparkles size={17}/><span><b>Credenciais protegidas.</b> O AppID e o segredo da Shopee ficam armazenados no Supabase. A Lyne envia a solicitação pelo servidor e não exibe essas credenciais.</span></div><div className="report-empty"><div className="chart-art"><ShoppingBag size={26}/></div><b>{shopeeConnected===true?'Shopee conectada':shopeeConnected===false?'Não foi possível confirmar a conexão':'Pronta para testar a conexão'}</b><p>{shopeeMessage||'Toque no botão abaixo para a Lyne testar a API usando sua sessão autenticada.'}</p>{shopeeSampleProduct&&<small>Produto recebido no teste: {shopeeSampleProduct}</small>}<div style={{marginTop:20,display:'flex',justifyContent:'center',gap:12,flexWrap:'wrap'}}><button className="primary-btn" onClick={testShopeeConnection} disabled={shopeeBusy}>{shopeeBusy?'Testando conexão...':shopeeConnected?'Testar novamente':'Testar conexão com a Shopee'}</button></div></div></div><div className="panel campaign-panel"><div className="panel-head"><div><h3>Buscar ofertas da Shopee</h3><p>Pesquise produtos disponíveis na API de Afiliados</p></div><Search size={19} className="muted"/></div><div style={{display:'flex',gap:10,flexWrap:'wrap',marginBottom:16}}><input value={shopeeKeyword} onChange={e=>setShopeeKeyword(e.target.value)} placeholder="Ex.: organizador, beleza, cozinha..." style={{flex:'1 1 230px',minWidth:0}}/><select value={shopeeSort} onChange={e=>setShopeeSort(e.target.value as 'sales'|'commission')} style={{flex:'1 1 190px',minWidth:0}}><option value="sales">Mais vendidos</option><option value="commission">Maior comissão</option></select><button className="primary-btn" onClick={searchShopeeOffers} disabled={shopeeSearchBusy}>{shopeeSearchBusy?'Buscando...':'Buscar ofertas'}</button></div>{shopeeSearchMessage&&<p className="muted">{shopeeSearchMessage}</p>}{shopeeOffers.length>0&&<div style={{display:'grid',gap:12}}>{shopeeOffers.map((offer:any)=><div key={offer.itemId} className="report-note" style={{alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}}><span style={{flex:'1 1 220px',display:'flex',alignItems:'center',gap:12}}>{offer.imageUrl&&<img src={offer.imageUrl} alt="" loading="lazy" style={{width:64,height:64,objectFit:'contain',borderRadius:10,background:'#fff'}}/>}<span><b>{offer.productName}</b><small style={{display:'block'}}>Preço: {offer.priceMin&&offer.priceMax&&offer.priceMin!==offer.priceMax?'R$ '+offer.priceMin+' – R$ '+offer.priceMax:offer.priceMin?'R$ '+offer.priceMin:'Não informado'} · Comissão: {offer.commissionRate||'Não informada'} · Vendas: {Number.isFinite(offer.sales)?offer.sales.toLocaleString('pt-BR'):'—'}</small><small style={{display:'block'}}>Loja: {offer.shopName||'Shopee'} · ID: {offer.itemId}</small></span></span><div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{offer.offerLink&&<a className="secondary-btn" href={offer.offerLink} target="_blank" rel="noreferrer">Ver oferta</a>}<button className="primary-btn" onClick={()=>saveShopeeOffer(offer)} disabled={isShopeeOfferSaved(offer)}>{isShopeeOfferSaved(offer)?'Já cadastrado':'Cadastrar no catálogo'}</button></div></div>)}</div>}</div><div className="report-note"><Clock3 size={17}/><span><b>Importante:</b> os produtos entram como rascunho no catálogo. A Lyne não publica ofertas automaticamente nem gera vendas nesta etapa.</span></div></>}
    {active==='Instagram'&&<><div className="welcome-row"><div><div className="eyebrow">CONECTE SEU CANAL DE DIVULGAÇÃO</div><h1>Instagram <span>✦</span></h1><p className="subheading">Autorize a Lyne a acessar sua conta profissional para preparar a integração de publicações.</p></div></div><div className="panel campaign-panel"><div className="panel-head"><div><h3>Conexão com Instagram</h3><p>Autorização oficial pela Meta</p></div><Instagram size={20} className="muted"/></div><div className="report-note"><Sparkles size={17}/><span><b>Privacidade e segurança.</b> A autorização é feita na página oficial do Instagram. A Lyne não solicita sua senha. O token de acesso fica armazenado no Supabase, sem ser exibido nesta tela.</span></div><div className="report-empty"><div className="chart-art"><Instagram size={26}/></div><b>{instagramConnected===true?'Instagram conectado':instagramConnected===false?'Sua conta ainda não está conectada':'Verificando conexão...'}</b><p>{instagramMessage||'Aguarde enquanto verificamos o status da sua conta.'}</p>{instagramConnected===true&&instagramAccount&&<small>Identificador da conta: {instagramAccount}</small>}<div style={{marginTop:20,display:'flex',justifyContent:'center',gap:12,flexWrap:'wrap'}}><button className="primary-btn" onClick={connectInstagram} disabled={instagramBusy}>{instagramBusy?'Abrindo Instagram...':instagramConnected?'Reconectar Instagram':'Conectar Instagram'}</button><button className="secondary-btn" onClick={()=>{setInstagramConnected(null);setInstagramMessage('');setActive('Visão geral');setTimeout(()=>setActive('Instagram'),0)}}>Atualizar status</button></div></div></div><div className="report-note"><Clock3 size={17}/><span><b>Importante:</b> esta etapa conecta e autoriza a conta. A publicação automática ainda será implementada e testada separadamente.</span></div></>}
    {active==='Lyne IA'&&<><div className="welcome-row"><div><div className="eyebrow">SUA ASSISTENTE INTELIGENTE</div><h1>Olá! Eu sou a Lyne <span>✦</span></h1><p className="subheading">Sua parceira para planejar, criar e vender mais.</p></div></div><section className="panel campaign-panel"><div className="panel-head"><div><h3>Leitura inteligente do seu negócio</h3><p>Orientações baseadas nos produtos, divulgações e vendas registrados na Lyne.</p></div><Sparkles size={18} className="muted"/></div><div className="campaign-list">{productSalesRanking[0]?<div className="campaign-row"><div className="campaign-main"><div className="campaign-icon"><ChartNoAxesCombined size={18}/></div><div><b>Produto com maior comissão registrada</b><small>{productSalesRanking[0].name} · {productSalesRanking[0].platform}</small><small>{productSalesRanking[0].count} {productSalesRanking[0].count===1?'venda':'vendas'} · {productSalesRanking[0].commission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})} em comissão</small></div></div><button className="secondary-btn" onClick={()=>setActive('Resultados')}>Ver resultados</button></div>:<div className="campaign-row"><div className="campaign-main"><div className="campaign-icon"><Wallet size={18}/></div><div><b>Vamos descobrir o que traz resultado?</b><small>Registre suas vendas e comissões para a Lyne identificar quais produtos têm melhor desempenho.</small></div></div><button className="secondary-btn" onClick={()=>setActive('Resultados')}>Registrar venda</button></div>}{offerQueue.filter(item=>item.status==='pending').length>0?<div className="campaign-row"><div className="campaign-main"><div className="campaign-icon"><Send size={18}/></div><div><b>Você tem ofertas aguardando divulgação</b><small>{offerQueue.filter(item=>item.status==='pending').length} {offerQueue.filter(item=>item.status==='pending').length===1?'oferta pendente':'ofertas pendentes'} na sua fila.</small></div></div><button className="secondary-btn" onClick={()=>setActive('Fila de ofertas')}>Abrir fila</button></div>:products.filter(item=>item.status==='Ativo'&&!item.affiliateUrl?.trim()).length>0?<div className="campaign-row"><div className="campaign-main"><div className="campaign-icon"><Package size={18}/></div><div><b>Complete os links dos seus produtos</b><small>{products.filter(item=>item.status==='Ativo'&&!item.affiliateUrl?.trim()).length} produtos ativos estão sem link de afiliada.</small></div></div><button className="secondary-btn" onClick={()=>setActive('Produtos')}>Revisar produtos</button></div>:<div className="campaign-row"><div className="campaign-main"><div className="campaign-icon"><Check size={18}/></div><div><b>Sua organização está em dia</b><small>Continue registrando divulgações e resultados para receber orientações mais precisas.</small></div></div></div>}</div><p className="disclaimer">As recomendações usam apenas os dados registrados na sua conta. A Lyne não consulta vendas externas nem presume resultados que ainda não foram informados.</p></section><div className="panel chat-panel"><div className="panel-head"><div><h3>Histórico da conversa</h3><p>Suas perguntas e respostas para a Lyne.</p></div>{lyneMessages.length>0&&<button className="secondary-btn" onClick={()=>{if(window.confirm('Apagar todas as perguntas e respostas da conversa com a Lyne? Esta ação não altera seus produtos, campanhas ou vendas.'))setLyneMessages([])}}><Trash2 size={14}/> Limpar conversa</button>}</div><div className="chat-intro"><div className="ai-orb"><Sparkles/></div><h2>Como posso ajudar hoje?</h2><p>Converse comigo sobre seus produtos, campanhas, divulgações e resultados. Vou responder aqui usando os dados registrados na sua Lyne.</p><div className="suggestions"><button onClick={()=>setPrompt('Qual produto devo divulgar primeiro?')}>✍️ O que divulgar primeiro?</button><button onClick={()=>setPrompt('Como posso planejar uma campanha?')}>📅 Planejar campanha</button><button onClick={()=>setPrompt('Como estão meus resultados?')}>📊 Analisar resultados</button></div></div>{lyneMessages.length>0&&<div className="lyne-chat-history" aria-live="polite">{lyneMessages.map((message,index)=><div className={'lyne-chat-message '+message.role} key={index}><b>{message.role==='user'?'Você':'Lyne IA'}</b><p>{message.text}</p></div>)}</div>}<div className="chat-input"><input value={prompt} onChange={e=>setPrompt(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')handleLyneAssistantMessage()}} placeholder="Escreva sua pergunta..."/><button onClick={handleLyneAssistantMessage} disabled={!prompt.trim()} aria-label="Enviar mensagem"><Send size={17}/></button></div><p className="disclaimer">As respostas usam os dados cadastrados na sua conta e regras internas da Lyne. Ainda não é uma conexão com um modelo externo de IA; confirme os dados antes de tomar decisões.</p></div></>}
    {active==='Radar de oportunidades'&&<><div className="welcome-row"><div><div className="eyebrow">INTELIGÊNCIA DO SEU CATÁLOGO</div><h1>Radar de oportunidades <span>✦</span></h1><p className="subheading">Descubra quais produtos merecem voltar para sua próxima divulgação.</p></div><button className="secondary-btn" onClick={()=>setActive('Produtos')}><Package size={15}/> Ver produtos</button></div><div className="report-note"><Sparkles size={17}/><span><b>Prioridade inteligente.</b> O radar cruza o histórico de divulgação com as vendas e comissões que você registrou. Assim, você vê quais produtos já geraram comissão e pode priorizar os que merecem uma nova divulgação. Os dados dependem dos seus registros na Lyne.</span></div><div className="report-kpis"><div className="report-kpi"><small>Produtos ativos</small><strong>{radarProducts.length}</strong><span>No seu catálogo</span></div><div className="report-kpi"><small>Nunca divulgados</small><strong>{radarProducts.filter(item=>!item.lastPromotedAt).length}</strong><span>Sem registro de divulgação</span></div><div className="report-kpi"><small>Já na fila</small><strong>{radarProducts.filter(item=>item.pending).length}</strong><span>Aguardando compartilhamento</span></div></div><section className="panel campaign-panel"><div className="panel-head"><div><h3>Oportunidades para divulgar</h3><p>Os primeiros itens são os que precisam de atenção antes.</p></div><Search size={17} className="muted"/></div>{radarProducts.length===0?<div className="report-empty"><b>Nenhum produto ativo por enquanto</b><p>Ative produtos no catálogo para o radar encontrar novas oportunidades.</p><button className="primary-btn" onClick={()=>setActive('Produtos')}>Abrir produtos</button></div>:<div className="radar-list">{radarProducts.map(product=>{const days=product.lastPromotedAt===null?null:Math.max(0,Math.floor((Date.now()-product.lastPromotedAt)/86400000));const label=product.pending?'Já está na fila':days===null?'Nunca divulgado':days===0?'Divulgado hoje':days===1?'Última divulgação: ontem':'Sem divulgação há '+days+' dias';return <div className="radar-item" key={product.id}><div className="radar-item-main"><div className="campaign-icon"><Package size={18}/></div><div className="radar-item-info"><b>{product.name}</b><small>{product.platform}{product.category?' · '+product.category:''}</small><small>{label} · {product.promotionCount} {product.promotionCount===1?'registro':'registros'}</small><small>{product.salesCount} {product.salesCount===1?'venda':'vendas'} registradas · {product.earnedCommission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})} em comissão</small></div></div><span className={'campaign-status '+(product.pending?'completed':days===null||days>=7?'planned':'active')}>{product.pending?'Na fila':days===null?'Nova oportunidade':days>=7?'Prioridade':'Em dia'}</span><div className="action-buttons">{product.pending?<button className="secondary-btn" onClick={()=>setActive('Fila de ofertas')}>Ver na fila</button>:product.affiliateUrl?<button className="primary-btn" onClick={()=>addRadarProductToQueue(product)}><Plus size={14}/> Adicionar à fila</button>:<button className="secondary-btn" onClick={()=>setActive('Produtos')}>Adicionar link</button>}</div></div>})}</div>}</section><p className="disclaimer">O radar não consulta vendas ou cliques externos. Ele organiza o histórico registrado na Lyne e sugere prioridades de divulgação.</p></>}
    {active==='Fila de ofertas'&&<><div className="welcome-row"><div><div className="eyebrow">DIVULGAÇÃO ORGANIZADA</div><h1>Fila de ofertas <span>✦</span></h1><p className="subheading">Prepare várias ofertas de uma vez e mantenha suas divulgações organizadas.</p></div><button className="secondary-btn" onClick={()=>setActive('Produtos')}><Package size={15}/> Ver produtos</button></div><div className="report-note"><Zap size={17}/><span><b>Preparação em lote.</b> A Lyne monta mensagens com os dados e links dos seus produtos ativos. No horário, você abre o compartilhamento e escolhe seu grupo no WhatsApp. O envio automático direto para grupos comuns não é disponibilizado pela API oficial.</span></div><section className="panel campaign-panel"><div className="panel-head"><div><h3>Montar fila automaticamente</h3><p>Use os produtos ativos que já têm link de afiliado cadastrado.</p></div><Send size={17} className="muted"/></div><div className="campaign-date-grid"><div><label>Canal de divulgação</label><select className="field" value={queueChannel} onChange={e=>setQueueChannel(e.target.value)}><option>WhatsApp</option><option>Instagram</option></select></div><div><label>Primeiro horário</label><input className="field" type="time" value={queueStartTime} onChange={e=>setQueueStartTime(e.target.value)}/></div></div><p className="subheading">A Lyne distribuirá até 3 ofertas por dia, com intervalos de 2 horas, começando no horário escolhido.</p><button className="primary-btn" onClick={generateOfferQueue}><Sparkles size={16}/> Gerar fila com produtos ativos</button></section><section className="panel campaign-panel"><div className="panel-head"><div><h3>Ofertas programadas</h3><p>{offerQueue.filter(item=>item.status==='pending').length} aguardando compartilhamento · {offerQueue.filter(item=>item.status==='shared').length} compartilhadas</p></div><Clock3 size={17} className="muted"/></div>{offerQueue.length===0?<div className="report-empty"><b>Sua fila está vazia</b><p>Gere uma fila para preparar várias ofertas de uma só vez.</p></div>:<div className="campaign-list">{offerQueue.slice().sort((a,b)=>a.scheduledAt.localeCompare(b.scheduledAt)).map(item=><div className="campaign-row" key={item.id}><div className="campaign-main"><div className="campaign-icon"><Package size={18}/></div><div><b>{item.productName}</b><small>{item.channel} · {new Date(item.scheduledAt).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</small><small>{item.status==='shared'?'Compartilhamento marcado':'Aguardando compartilhamento'}</small></div></div><span className={'campaign-status '+(item.status==='shared'?'completed':'planned')}>{item.status==='shared'?'Compartilhada':'Pendente'}</span><div className="action-buttons"><button className="secondary-btn" onClick={()=>navigator.clipboard?.writeText(item.message)}><Copy size={14}/> Copiar texto</button><button className="primary-btn" onClick={()=>window.open('https://wa.me/?text='+encodeURIComponent(item.message),'_blank')}><Send size={14}/> Abrir no WhatsApp</button><button className="secondary-btn" onClick={()=>markQueueShared(item)}><Check size={14}/> Marcar como compartilhada</button><button className="secondary-btn" onClick={()=>removeQueueItem(item.id)}><Trash2 size={14}/> Remover</button></div><div className="offer-message-block"><b className="offer-message-label">Prévia da mensagem</b><pre className="offer-message-preview">{item.message}</pre></div></div>)}</div>}</section><p className="disclaimer">A fila fica salva neste navegador. O botão Compartilhar abre o WhatsApp com a mensagem preenchida; você escolhe o grupo e confirma o envio. A Lyne não envia mensagens em segundo plano.</p></>}
    {active==='Planejador'&&<><div className="welcome-row"><div><div className="eyebrow">SEU ROTEIRO DE DIVULGAÇÃO</div><h1>Planejador da semana <span>✦</span></h1><p className="subheading">Sugestões organizadas com base nos produtos ativos do seu catálogo.</p></div><button className="secondary-btn" onClick={()=>setActive('Produtos')}><Package size={15}/> Ver produtos</button></div>
    <div className="report-note"><Sparkles size={17}/><span><b>Plano gratuito e automático.</b> A Lyne distribui seus produtos ativos ao longo de 7 dias e sugere formatos para WhatsApp e Instagram. Você pode ajustar tudo antes de publicar.</span></div>
    {productsLoading?<div className="panel report-empty">Carregando seus produtos...</div>:products.filter(product=>product.status==='Ativo').length===0?<div className="panel report-empty"><div className="chart-art"><Package size={25}/></div><b>Vamos preparar seu primeiro roteiro?</b><p>Ative pelo menos um produto no catálogo para a Lyne montar suas sugestões de divulgação.</p><button className="primary-btn" onClick={()=>setActive('Produtos')}>Ir para meus produtos</button></div>:<><div className="planner-content"><div className="planner-progress-summary"><div><b>{plannerDays.filter(day=>plannerProgress[day.dateKey]==='published').length} de 7</b><span>publicações concluídas</span></div><div><b>{plannerDays.filter(day=>plannerProgress[day.dateKey]==='created'||plannerProgress[day.dateKey]==='published').length}</b><span>conteúdos criados</span></div><div><b>{plannerDays.filter(day=>!plannerProgress[day.dateKey]||plannerProgress[day.dateKey]==='pending').length}</b><span>pendentes</span></div></div><div className="planner-list">{plannerDays.map((day,index)=>{const status=plannerProgress[day.dateKey]||'pending';return <section className={'panel planner-day planner-day-'+status} key={day.dateKey}><div className="planner-day-head"><div><span className="planner-date">{day.label} · {day.dateText}</span><h3>{day.product?.name||'Produto não disponível'}</h3><p>{day.product?.platform||''}{day.product?.category?' · '+day.product.category:''}</p></div><div className="planner-day-status"><span className="planner-number">DIA {index+1}</span><span className={'planner-status '+status}>{status==='published'?'Publicado':status==='created'?'Conteúdo criado':'Pendente'}</span></div></div><div className="planner-details"><div><small>CANAL</small><b>{day.channel}</b></div><div><small>FORMATO</small><b>{day.format}</b></div></div><p className="planner-tip">{day.tip}{day.performanceNote&&<> · <b>{day.performanceNote}</b></>}</p>{day.product&&<div className="planner-actions"><button className="primary-btn" onClick={()=>openPlannerCreator(day.product!,day.creatorFormat)}><WandSparkles size={15}/> Criar conteúdo</button>{savedContents.length>0&&<><select className="field" aria-label="Escolher conteúdo salvo" value={selectedPlannerSavedContent[day.dateKey]||""} onChange={e=>setSelectedPlannerSavedContent(current=>({...current,[day.dateKey]:e.target.value}))}><option value="">Escolher conteúdo salvo...</option>{savedContents.map(item=><option key={item.id} value={String(item.id)}>{item.product} · {item.savedAt}</option>)}</select><button className="secondary-btn" disabled={!selectedPlannerSavedContent[day.dateKey]} onClick={()=>{const item=savedContents.find(saved=>String(saved.id)===selectedPlannerSavedContent[day.dateKey]);if(item){setSelectedCreatorProduct(day.product!.id);setPrompt('Conteúdo reaproveitado para '+day.product!.name+'. Revise o texto e as informações antes de publicar.');setCreatorPlatform(item.platform==='Shopee'?'shopee':item.platform==='Infoproduto'?'infoproduto':'outro');setCreatorFormat(day.creatorFormat);setGeneratedVersions([item.text]);setGenerated(item.text);setActive('Criador de conteúdo')}}}><WandSparkles size={14}/> Usar conteúdo salvo</button></>}{day.product.affiliateUrl&&<button className="secondary-btn" onClick={()=>navigator.clipboard?.writeText(day.product!.affiliateUrl||'')}><Copy size={14}/> Copiar link</button>}<button className="secondary-btn" onClick={()=>setPlannerDayStatus(day.dateKey,status==='created'?'pending':'created')}>{status==='created'?'Voltar para pendente':'Marcar conteúdo criado'}</button><button className="secondary-btn" disabled={status==='published'} onClick={()=>markPlannerPublished(day.dateKey)}><Check size={14}/> Marcar como publicado</button></div>}</section>})}</div></div>
    <section className="report-kpis"><div className="report-kpi"><small>Últimos 7 dias</small><strong>{publishedLast7Days.length}</strong><span>Publicações registradas</span></div><div className="report-kpi"><small>Neste mês</small><strong>{publishedThisMonth.length}</strong><span>Publicações registradas</span></div><div className="report-kpi"><small>Canais utilizados</small><strong>{publicationChannels.length}</strong><span>{publicationChannels[0]?publicationChannels[0][0]+' é o mais usado':'Aguardando registros'}</span></div></section>
    <div className="content-grid"><section className="panel"><div className="panel-head"><div><h3>Publicações por canal</h3><p>Distribuição de todas as publicações registradas</p></div><ChartNoAxesCombined size={17} className="muted"/></div>{publicationChannels.length===0?<div className="report-empty"><p>Os canais aparecerão aqui após suas primeiras publicações.</p></div>:<div className="campaign-list">{publicationChannels.map(([channel,count])=><div className="campaign-row" key={channel}><div className="campaign-main"><div className="campaign-icon"><Send size={16}/></div><div><b>{channel}</b><small>{count} {count===1?'publicação':'publicações'}</small></div></div><span className="saved-count">{count}</span></div>)}</div>}</section><section className="panel"><div className="panel-head"><div><h3>Produtos mais divulgados</h3><p>Até 5 produtos com mais registros</p></div><Package size={17} className="muted"/></div>{publicationProducts.length===0?<div className="report-empty"><p>Os produtos aparecerão aqui após suas primeiras publicações.</p></div>:<div className="campaign-list">{publicationProducts.map(([product,count])=><div className="campaign-row" key={product}><div className="campaign-main"><div className="campaign-icon"><Package size={16}/></div><div><b>{product}</b><small>{count} {count===1?'publicação':'publicações'}</small></div></div><span className="saved-count">{count}</span></div>)}</div>}</section></div>
    <section className="panel campaign-panel"><div className="panel-head"><div><h3>Histórico de publicações</h3><p>Registros que você marcou como publicados neste dispositivo</p></div><Clock3 size={17} className="muted"/></div>{publishedHistory.length===0?<div className="report-empty"><b>Nenhuma publicação registrada ainda</b><p>Quando você marcar um dia como publicado, ele aparecerá aqui com o produto, canal e formato.</p></div>:<div className="campaign-list">{publishedHistory.map((item,index)=><div className="campaign-row" key={item.dateKey+'-'+index}><div className="campaign-main"><div className="campaign-icon"><Check size={18}/></div><div><b>{item.product}</b><small>{item.channel} · {item.format}</small><small>Dia planejado: {new Date(item.dateKey+'T00:00:00').toLocaleDateString('pt-BR')} · Registrado em: {new Date(item.publishedAt).toLocaleString('pt-BR')}</small></div></div><span className="campaign-status completed">Registrado</span>{item.text&&<p className="campaign-notes">{item.text}</p>}</div>)}</div>}</section>
    <p className="disclaimer">As sugestões são um roteiro de organização, não publicam automaticamente. Confira preço, disponibilidade e informações do produto antes de divulgar.</p></>}</>}
    {active==='Campanhas'&&<><div className="welcome-row"><div><div className="eyebrow">PLANEJAMENTO DE DIVULGAÇÃO</div><h1>Suas campanhas <span>✦</span></h1><p className="subheading">Organize suas divulgações, produtos e datas em um só lugar.</p></div><button className="primary-btn" onClick={()=>{setEditingCampaign(null);setCampaignName('');setCampaignProduct('');setCampaignPlatform('Shopee');setCampaignStart('');setCampaignEnd('');setCampaignStatus('planned');setCampaignNotes('');setShowCampaignForm(true)}}><Plus size={17}/> Nova campanha</button></div>
    <div className="report-kpis"><div className="report-kpi"><small>Total de campanhas</small><strong>{campaigns.length}</strong><span>Campanhas cadastradas</span></div><div className="report-kpi"><small>Planejadas</small><strong>{campaigns.filter(c=>c.status==='planned').length}</strong><span>Aguardando início</span></div><div className="report-kpi"><small>Em andamento</small><strong>{campaigns.filter(c=>c.status==='active').length}</strong><span>Divulgações ativas</span></div><div className="report-kpi"><small>Concluídas</small><strong>{campaigns.filter(c=>c.status==='completed').length}</strong><span>Campanhas finalizadas</span></div></div>
    <div className="panel campaign-panel"><div className="panel-head"><div><h3>Planejamento de campanhas</h3><p>Edite, acompanhe ou remova suas campanhas</p></div><CalendarDays size={17} className="muted"/></div>
    {campaignsLoading?<div className="report-empty">Carregando campanhas...</div>:campaigns.length===0?<div className="report-empty"><div className="chart-art"><CalendarDays size={25}/></div><b>Suas campanhas começam aqui</b><p>Crie sua primeira campanha para organizar a divulgação dos seus produtos.</p></div>:<div className="campaign-list">{campaigns.map(campaign=>{const product=products.find(p=>p.id===campaign.product_id);return <div className="campaign-row" key={campaign.id}><div className="campaign-main"><div className="campaign-icon"><CalendarDays size={18}/></div><div><b>{campaign.name}</b><small>{product?product.name+' · ':''}{campaign.platform}</small><small>{campaign.start_date?new Date(campaign.start_date+'T00:00:00').toLocaleDateString('pt-BR'):'Sem data inicial'}{campaign.end_date?' até '+new Date(campaign.end_date+'T00:00:00').toLocaleDateString('pt-BR'):''}</small></div></div><span className={'campaign-status '+campaign.status}>{campaign.status==='planned'?'Planejada':campaign.status==='active'?'Em andamento':'Concluída'}</span><div className="action-buttons"><button className="secondary-btn" onClick={()=>openCampaignEdit(campaign)}><Pencil size={14}/> Editar</button><button className="primary-btn" onClick={()=>shareCampaignWhatsApp(campaign)}><Send size={14}/> Compartilhar em grupos</button><label className="secondary-btn" style={{display:'inline-flex',alignItems:'center',gap:6,cursor:'pointer'}}><input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{saveCampaignImage(campaign,e.target.files?.[0]);e.currentTarget.value=''}}/><Plus size={14}/>{campaignImages[campaign.id]?'Trocar imagem':'Adicionar imagem'}</label><button className="secondary-btn" onClick={()=>prepareCampaignStatus(campaign)}><Send size={14}/> Compartilhar no Status</button><button className="secondary-btn" onClick={()=>deleteCampaign(campaign)}><Trash2 size={14}/> Excluir</button></div>{campaignImages[campaign.id]&&<div style={{marginTop:10,display:'flex',alignItems:'center',gap:10}}><img src={campaignImages[campaign.id]} alt="Arte da campanha" style={{width:76,height:76,objectFit:'cover',borderRadius:10}}/><small>Imagem pronta para compartilhar no Status</small><button className="text-btn" onClick={()=>{const next={...campaignImages};delete next[campaign.id];localStorage.setItem('lyne_campaign_images',JSON.stringify(next));setCampaignImages(next)}}>Remover imagem</button></div>}{campaign.notes&&<p className="campaign-notes">{campaign.notes}</p>}</div>})}</div>}</div>
    {showCampaignForm&&<div className="modal-backdrop"><div className="modal"><div className="modal-head"><div><h3>{editingCampaign?'Editar campanha':'Nova campanha'}</h3><p>Defina os detalhes da sua divulgação</p></div><button className="icon-btn" onClick={resetCampaignForm}><X/></button></div><label>Nome da campanha</label><input className="field" value={campaignName} onChange={e=>setCampaignName(e.target.value)} placeholder="Ex.: Ofertas de fim de mês"/><label>Produto relacionado (opcional)</label><select className="field" value={campaignProduct} onChange={e=>{const id=e.target.value;setCampaignProduct(id);const product=products.find(p=>p.id===id);if(product){setCampaignPlatform(product.platform==='Shopee'?'Shopee':product.platform==='Infoproduto'?'Infoproduto':'Outra');if(!campaignName.trim())setCampaignName('Divulgação: '+product.name);if(!campaignNotes.trim())setCampaignNotes('Produto: '+product.name+(product.affiliateUrl?'\nLink de afiliado: '+product.affiliateUrl:''))}}}><option value="">Nenhum produto específico</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><label>Plataforma</label><select className="field" value={campaignPlatform} onChange={e=>setCampaignPlatform(e.target.value)}><option>Shopee</option><option>Instagram</option><option>WhatsApp</option><option>Infoproduto</option><option>Outra</option></select><div className="campaign-date-grid"><div><label>Data inicial</label><input className="field" type="date" value={campaignStart} onChange={e=>setCampaignStart(e.target.value)}/></div><div><label>Data final</label><input className="field" type="date" min={campaignStart||undefined} value={campaignEnd} onChange={e=>setCampaignEnd(e.target.value)}/></div></div><label>Status</label><select className="field" value={campaignStatus} onChange={e=>setCampaignStatus(e.target.value as Campaign['status'])}><option value="planned">Planejada</option><option value="active">Em andamento</option><option value="completed">Concluída</option></select><label>Observações (opcional)</label><textarea className="field campaign-textarea" value={campaignNotes} onChange={e=>setCampaignNotes(e.target.value)} placeholder="Anote ideias, canais e detalhes da campanha..."/><div className="modal-actions"><button className="secondary-btn" onClick={resetCampaignForm}>Cancelar</button><button className="primary-btn" onClick={saveCampaign}>Salvar campanha</button></div></div></div>}</>}
    {active==='Automações'&&<><div className="welcome-row"><div><div className="eyebrow">REGRAS E ROTINAS DO SEU NEGÓCIO</div><h1>Suas automações <span>✦</span></h1><p className="subheading">Organize ações, lembretes e conteúdos para suas divulgações.</p></div><button className="primary-btn" onClick={()=>{resetAutomationForm();setShowAutomationForm(true)}}><Plus size={17}/> Nova automação</button></div>
    <div className="report-note"><Zap size={17}/><span><b>Central de automações.</b> Aqui você cadastra, organiza e ativa suas regras. A execução automática de publicações e mensagens será habilitada em uma próxima etapa, após conectar os serviços necessários.</span></div>
    <div className="report-kpis"><div className="report-kpi"><small>Total de automações</small><strong>{automations.length}</strong><span>Regras cadastradas</span></div><div className="report-kpi"><small>Ativas</small><strong>{automations.filter(a=>a.status==='active').length}</strong><span>Regras habilitadas</span></div><div className="report-kpi"><small>Pausadas</small><strong>{automations.filter(a=>a.status==='paused').length}</strong><span>Temporariamente pausadas</span></div><div className="report-kpi"><small>Rascunhos</small><strong>{automations.filter(a=>a.status==='draft').length}</strong><span>Aguardando configuração</span></div></div>
    <div className="panel campaign-panel automation-history-panel">
      <div className="panel-head"><div><h3>Histórico de execuções</h3><p>Últimas atividades processadas pelo motor da Lyne</p></div><div className="action-buttons"><button className="secondary-btn" onClick={async()=>{if(!supabase)return;setAutomationRunsLoading(true);const {data,error}=await supabase.from('automation_runs').select('id,automation_id,started_at,status,action_type,result_message,error_message,attempt').order('started_at',{ascending:false}).limit(50);if(error)alert('Não foi possível atualizar o histórico: '+error.message);else setAutomationRuns((data||[]) as AutomationRun[]);setAutomationRunsLoading(false)}} disabled={automationRunsLoading}><Clock3 size={14}/> Atualizar</button></div></div>
      <div className="report-kpis"><div className="report-kpi"><small>Concluídas</small><strong>{automationRuns.filter(run=>run.status==='success').length}</strong><span>Execuções bem-sucedidas</span></div><div className="report-kpi"><small>Falhas</small><strong>{automationRuns.filter(run=>run.status==='failed').length}</strong><span>Precisam de atenção</span></div><div className="report-kpi"><small>Ação necessária</small><strong>{automationRuns.filter(run=>run.status==='needs_action').length}</strong><span>Aguardando integração</span></div></div>
      <div className="toolbar"><b>Execuções recentes</b><select className="field" value={automationRunFilter} onChange={e=>setAutomationRunFilter(e.target.value as typeof automationRunFilter)}><option value="all">Todos os resultados</option><option value="success">Concluídas</option><option value="failed">Falhas</option><option value="needs_action">Ação necessária</option><option value="processing">Processando</option></select><span className="muted small">{automationRuns.filter(run=>automationRunFilter==='all'||run.status===automationRunFilter).length} registros</span></div>
      {automationRunsLoading?<div className="report-empty">Carregando histórico...</div>:automationRuns.length===0?<div className="report-empty">As execuções aparecerão aqui quando o motor processar seus primeiros agendamentos.</div>:automationRuns.filter(run=>automationRunFilter==='all'||run.status===automationRunFilter).length===0?<div className="report-empty">Nenhuma execução encontrada neste filtro.</div>:<div className="campaign-list">{automationRuns.filter(run=>automationRunFilter==='all'||run.status===automationRunFilter).map(run=>{const automation=automations.find(item=>item.id===run.automation_id);return <div className="campaign-row automation-run-row" key={run.id}><div className="campaign-main"><div className="campaign-icon"><Workflow size={17}/></div><div><b>{automation?.name||"Automação"}</b><small>{new Date(run.started_at).toLocaleString("pt-BR")} · Tentativa {run.attempt} · {run.action_type==='send_reminder'?'Lembrete':run.action_type==='share_link'?'Compartilhar link':'Preparar conteúdo'}</small><small>{run.error_message||run.result_message||"Execução em andamento"}</small></div></div><div className="action-buttons"><span className={"campaign-status "+(run.status==="success"?"active":run.status==="failed"?"completed":"planned")}>{run.status==="success"?"Concluída":run.status==="failed"?"Falhou":run.status==="processing"?"Processando":"Ação necessária"}</span>{run.status==="failed"&&automation?.last_run_status==="failed"&&automation.scheduled_for&&run.scheduled_for&&new Date(automation.scheduled_for).getTime()===new Date(run.scheduled_for).getTime()&&<button className="secondary-btn" onClick={()=>retryAutomationRun(run)}>Tentar novamente</button>}</div></div>})}</div>}
    </div>
    <div className="panel campaign-panel"><div className="panel-head"><div><h3>Regras cadastradas</h3><p>Gerencie suas rotinas de divulgação</p></div><Workflow size={17} className="muted"/></div>
    {automationsLoading?<div className="report-empty">Carregando automações...</div>:automations.length===0?<div className="report-empty"><div className="chart-art"><Workflow size={25}/></div><b>Vamos criar sua primeira automação?</b><p>Cadastre uma rotina para preparar conteúdos, lembrar você de divulgar ou compartilhar um link.</p></div>:<div className="campaign-list">{automations.map(item=>{const product=products.find(p=>p.id===item.product_id);return <div className="campaign-row automation-row" key={item.id}><div className="campaign-main"><div className="campaign-icon"><Workflow size={18}/></div><div><b>{item.name}</b><small>{item.action_type==='prepare_post'?'Preparar conteúdo':item.action_type==='send_reminder'?'Lembrete de divulgação':'Compartilhar link'} · {item.platform}{product?' · '+product.name:''}</small><small>{item.scheduled_for?'Agendada para '+new Date(item.scheduled_for).toLocaleString('pt-BR'):'Sem data definida'}</small></div></div><span className={'campaign-status '+(item.status==='active'?'active':item.status==='paused'?'completed':'planned')}>{item.status==='active'?'Ativa':item.status==='paused'?'Pausada':'Rascunho'}</span><div className="action-buttons"><button className="secondary-btn" onClick={()=>toggleAutomation(item)}>{item.status==='active'?'Pausar':'Ativar'}</button><button className="secondary-btn" onClick={()=>openAutomationEdit(item)}><Pencil size={14}/> Editar</button><button className="secondary-btn" onClick={()=>deleteAutomation(item)}><Trash2 size={14}/> Excluir</button></div>{item.message&&<p className="campaign-notes">{item.message}</p>}</div>})}</div>}</div>
    {showAutomationForm&&<div className="modal-backdrop"><div className="modal"><div className="modal-head"><div><h3>{editingAutomation?'Editar automação':'Nova automação'}</h3><p>Configure sua regra de divulgação</p></div><button className="icon-btn" onClick={resetAutomationForm}><X/></button></div><label>Nome da automação</label><input className="field" value={automationName} onChange={e=>setAutomationName(e.target.value)} placeholder="Ex.: Lembrete das ofertas da semana"/><label>Tipo de ação</label><select className="field" value={automationAction} onChange={e=>setAutomationAction(e.target.value as Automation['action_type'])}><option value="prepare_post">Preparar conteúdo</option><option value="send_reminder">Lembrete de divulgação</option><option value="share_link">Compartilhar link de produto</option></select><label>Produto relacionado (opcional)</label><select className="field" value={automationProduct} onChange={e=>{const id=e.target.value;setAutomationProduct(id);const product=products.find(p=>p.id===id);if(product){setAutomationPlatform(product.platform==='Shopee'?'Shopee':product.platform==='Infoproduto'?'Infoproduto':'Outra');if(!automationName.trim())setAutomationName('Divulgar: '+product.name);if(!automationMessage.trim())setAutomationMessage('Produto: '+product.name+(product.affiliateUrl?'\nLink de afiliado: '+product.affiliateUrl:''))}}}><option value="">Nenhum produto específico</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><label>Plataforma</label><select className="field" value={automationPlatform} onChange={e=>setAutomationPlatform(e.target.value)}><option>Shopee</option><option>Instagram</option><option>WhatsApp</option><option>Infoproduto</option><option>Outra</option></select><label>Data e horário (opcional)</label><input className="field" type="datetime-local" value={automationDate} onChange={e=>setAutomationDate(e.target.value)}/><label>Status</label><select className="field" value={automationStatus} onChange={e=>setAutomationStatus(e.target.value as Automation['status'])}><option value="draft">Rascunho</option><option value="active">Ativa</option><option value="paused">Pausada</option></select><label>Detalhes ou texto de referência (opcional)</label><textarea className="field campaign-textarea" value={automationMessage} onChange={e=>setAutomationMessage(e.target.value)} placeholder="Descreva o que deve ser preparado ou lembretes importantes..."/><div className="modal-actions"><button className="secondary-btn" onClick={resetAutomationForm}>Cancelar</button><button className="primary-btn" onClick={saveAutomation}>Salvar automação</button></div></div></div>}</>}
    {active==='Resultados'&&<>
<div className="welcome-row"><div><div className="eyebrow">ACOMPANHAMENTO DE VENDAS</div><h1>Relatórios e resultados <span>✦</span></h1><p className="subheading">Registre vendas e acompanhe comissões pendentes e recebidas.</p></div><button className="primary-btn" onClick={()=>{resetSaleForm();setShowSaleForm(true)}}><Plus size={17}/> Registrar venda</button></div>
<div className="report-note"><Sparkles size={17}/><span><b>Resultados reais registrados por você.</b> Os valores abaixo refletem os lançamentos feitos nesta tela; ainda não são importados automaticamente das plataformas.</span></div>
<section className="panel monthly-goal-panel"><div className="panel-head"><div><h3>Meta de comissão do mês</h3><p>Acompanhe quanto falta para alcançar seu objetivo</p></div><Wallet size={17} className="muted"/></div><div className="monthly-goal-controls"><label htmlFor="monthly-commission-goal">Sua meta (R$)</label><input id="monthly-commission-goal" className="field monthly-goal-input" type="number" min="0" step="10" value={monthlyGoal} onChange={e=>{setMonthlyGoal(e.target.value);try{localStorage.setItem('lyne-monthly-commission-goal',e.target.value)}catch{}}}/></div><div className="monthly-goal-summary"><strong>{currentMonthCommission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong><span>de {monthlyGoalValue.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})} em comissões geradas</span></div><div className="monthly-goal-track"><i style={{width:monthlyGoalProgress+'%'}}/></div><div className="monthly-goal-footer"><b>{monthlyGoalValue>0?monthlyGoalProgress.toFixed(0)+'% da meta':'Defina uma meta para acompanhar'}</b><span>{monthlyGoalValue>0?currentMonthCommission>=monthlyGoalValue?'Meta alcançada!':('Faltam '+(monthlyGoalValue-currentMonthCommission).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})):'A meta fica salva neste dispositivo'}</span></div><div className="monthly-goal-insight">{monthSalesStats.count>0?<><span>Média por venda neste mês: <b>{monthSalesStats.average.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</b></span>{monthlyGoalValue>currentMonthCommission&&<span>Estimativa: mais <b>{additionalSalesNeeded} {additionalSalesNeeded===1?'venda':'vendas'}</b> no ritmo atual para alcançar a meta</span>}</>:<span>Registre suas primeiras vendas do mês para calcular a média e estimar quantas faltam.</span>}</div></section>
<section className="panel monthly-performance-panel"><div className="panel-head"><div><h3>Resumo inteligente do mês</h3><p>Leitura automática das suas vendas registradas</p></div><Sparkles size={17} className="muted"/></div><div className="monthly-performance-grid"><div><small>Vendas no mês</small><strong>{monthlyPerformance.count}</strong></div><div><small>Comissões geradas</small><strong>{monthlyPerformance.commission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong></div><div><small>Comparação com mês anterior</small><strong>{monthlyPerformance.change===null?'Sem base':(monthlyPerformance.change>=0?'+':'')+monthlyPerformance.change.toFixed(0)+'%'}</strong></div></div><div className="monthly-performance-advice">{monthlyPerformance.count===0?<><b>Comece registrando suas vendas</b><span>Assim que lançar vendas reais, a Lyne identifica tendências e aponta onde concentrar sua divulgação.</span></>:<><b>{monthlyPerformance.bestPlatform?'Seu melhor canal neste mês: '+monthlyPerformance.bestPlatform.platform:'Continue diversificando seus canais'}</b><span>{monthlyPerformance.bestPlatform?'Esse canal gerou '+monthlyPerformance.bestPlatform.commission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+' em comissões.':'Registre vendas da Shopee e de infoprodutos para comparar os resultados.'}</span>{monthlyPerformance.topProduct&&<span>Produto com maior comissão: <b>{monthlyPerformance.topProduct.name}</b> ({monthlyPerformance.topProduct.count} {monthlyPerformance.topProduct.count===1?'venda':'vendas'}).</span>}{monthlyPerformance.change!==null&&<span>{monthlyPerformance.change>=0?'Você está acima':'Você está abaixo'} do mês anterior em {Math.abs(monthlyPerformance.change).toFixed(0)}% de comissão.</span>}</>}</div></section>
<div className="sales-period-row"><div><b>Desempenho no período</b><small>Filtre os indicadores e o histórico abaixo</small></div><select className="field sales-period-select" value={salesPeriod} onChange={e=>setSalesPeriod(e.target.value as typeof salesPeriod)}><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="all">Todo o período</option></select></div>
<div className="report-kpis"><div className="report-kpi"><small>Vendas registradas</small><strong>{salesAnalytics.filteredSales.length}</strong><span>No período selecionado</span></div><div className="report-kpi"><small>Valor vendido</small><strong>{salesAnalytics.filteredSales.filter(item=>item.commission_status!=='cancelled').reduce((sum,item)=>sum+Number(item.sale_amount||0),0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong><span>Vendas não canceladas</span></div><div className="report-kpi"><small>Comissão pendente</small><strong>{salesAnalytics.filteredSales.filter(item=>item.commission_status==='pending').reduce((sum,item)=>sum+Number(item.commission_amount||0),0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong><span>Aguardando confirmação</span></div><div className="report-kpi"><small>Comissão recebida</small><strong>{salesAnalytics.filteredSales.filter(item=>item.commission_status==='paid').reduce((sum,item)=>sum+Number(item.commission_amount||0),0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong><span>Marcada como paga</span></div></div>
<section className="panel sales-chart-panel"><div className="panel-head"><div><h3>Vendas x comissões</h3><p>Comparativo no período selecionado</p></div><ChartNoAxesCombined size={17} className="muted"/></div><div className="sales-chart-legend"><span><i className="sale-legend"/> Valor vendido</span><span><i className="commission-legend"/> Comissão</span></div>{salesAnalytics.filteredSales.filter(item=>item.commission_status!=='cancelled').length===0?<div className="report-empty"><div className="chart-art"><ChartNoAxesCombined size={23}/></div><b>Seu gráfico está pronto para receber dados</b><p>Registre suas vendas reais para acompanhar a evolução aqui.</p></div>:<div className="sales-chart">{salesAnalytics.buckets.map(bucket=><div className="sales-chart-column" key={bucket.key}><div className="sales-bars"><div className="sales-bar sale-bar" style={{height:(bucket.sale/salesAnalytics.maxValue*100)+'%'}}/><div className="sales-bar commission-bar" style={{height:(bucket.commission/salesAnalytics.maxValue*100)+'%'}}/></div><small>{bucket.label}</small></div>)}</div>}</section>
<section className="panel platform-comparison-panel"><div className="panel-head"><div><h3>Shopee x Infoprodutos</h3><p>Comparação de desempenho no período selecionado</p></div><ChartNoAxesCombined size={17} className="muted"/></div><div className="comparison-grid">{platformComparison.map(item=><div className="comparison-card" key={item.platform}><div className="comparison-card-head"><b>{item.platform}</b><span>{item.sales} {item.sales===1?'venda':'vendas'}</span></div><strong>{item.commission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong><small>Comissão total</small><div className="comparison-track"><i style={{width:(Math.max(...platformComparison.map(entry=>entry.commission),0)>0?item.commission/Math.max(...platformComparison.map(entry=>entry.commission))*100:0)+'%'}}/></div><div className="comparison-details"><span>Vendido <b>{item.saleAmount.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</b></span><span>Recebido <b>{item.paid.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</b></span><span>Pendente <b>{item.pending.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</b></span></div></div>)}</div>{platformComparison.every(item=>item.sales===0)?<p className="comparison-empty">Assim que você registrar vendas da Shopee ou de infoprodutos, a comparação será preenchida automaticamente.</p>:<p className="comparison-winner">Maior comissão no período: <b>{platformComparison[0].commission===platformComparison[1].commission?'Empate':platformComparison[0].commission>platformComparison[1].commission?'Shopee':'Infoprodutos'}</b></p>}</section>
<section className="panel campaign-panel product-ranking-panel"><div className="panel-head"><div><h3>Produtos em destaque</h3><p>Ranking por comissão gerada no período</p></div><ChartNoAxesCombined size={17} className="muted"/></div>{productSalesRanking.length===0?<div className="report-empty"><div className="chart-art"><Package size={23}/></div><b>Seu ranking será formado pelas vendas</b><p>Quando houver vendas registradas, os produtos com melhor desempenho aparecerão aqui.</p></div>:<div className="product-ranking-list">{productSalesRanking.map((item,index)=><div className="product-ranking-row" key={item.name+'-'+item.platform}><span className="product-ranking-position">{index+1}</span><div className="product-ranking-info"><b>{item.name}</b><small>{item.platform} · {item.count} {item.count===1?'venda':'vendas'} · {item.saleAmount.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})} vendido</small></div><strong>{item.commission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong></div>)}</div>}</section>
<div className="report-grid"><section className="panel report-panel"><div className="panel-head"><div><h3>Resultados por plataforma</h3><p>Vendas e comissões registradas</p></div><Wallet size={17} className="muted"/></div><div className="platform-report">{(['Shopee','Infoproduto','Outro'] as const).map(platform=>{const items=salesAnalytics.filteredSales.filter(item=>item.platform===platform&&item.commission_status!=='cancelled');const commission=items.reduce((sum,item)=>sum+Number(item.commission_amount||0),0);return <div className="platform-row" key={platform}><div className="platform-row-top"><b>{platform}</b><span>{commission.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</span></div><small>{items.length} {items.length===1?'venda':'vendas'} · {items.reduce((sum,item)=>sum+Number(item.sale_amount||0),0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})} em vendas</small></div>})}</div></section>
<section className="panel report-panel"><div className="panel-head"><div><h3>Comissões por situação</h3><p>Valores que ainda serão recebidos e pagos</p></div><ChartNoAxesCombined size={17} className="muted"/></div><div className="status-report">{[{label:'Pendentes',status:'pending'},{label:'Recebidas',status:'paid'},{label:'Canceladas',status:'cancelled'}].map(item=>{const count=salesAnalytics.filteredSales.filter(sale=>sale.commission_status===item.status).length;const value=salesAnalytics.filteredSales.filter(sale=>sale.commission_status===item.status).reduce((sum,sale)=>sum+Number(sale.commission_amount||0),0);return <div className="status-row" key={item.status}><div className="status-row-top"><span>{item.label}</span><b>{value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</b></div><small>{count} {count===1?'registro':'registros'}</small></div>})}</div></section></div>
<section className="panel campaign-panel"><div className="panel-head"><div><h3>Histórico de vendas</h3><p>Seus lançamentos mais recentes</p></div><Clock3 size={17} className="muted"/></div>{salesLoading?<div className="report-empty">Carregando vendas...</div>:salesAnalytics.filteredSales.length===0?<div className="report-empty"><div className="chart-art"><Wallet size={25}/></div><b>Nenhuma venda registrada ainda</b><p>Toque em “Registrar venda” para começar a acompanhar suas comissões.</p></div>:<div className="campaign-list">{salesAnalytics.filteredSales.map(item=><div className="campaign-row" key={item.id}><div className="campaign-main"><div className="campaign-icon"><Wallet size={18}/></div><div><b>{item.product_name}</b><small>{item.platform} · Venda de {new Date(item.sale_date+'T00:00:00').toLocaleDateString('pt-BR')}</small><small>Venda: {Number(item.sale_amount).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})} · Comissão: {Number(item.commission_amount).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</small>{item.notes&&<small>{item.notes}</small>}</div></div><span className={'campaign-status '+(item.commission_status==='paid'?'active':item.commission_status==='cancelled'?'completed':'planned')}>{item.commission_status==='paid'?'Recebida':item.commission_status==='cancelled'?'Cancelada':'Pendente'}</span><div className="action-buttons"><button className="secondary-btn" onClick={()=>openSaleEdit(item)}><Pencil size={14}/> Editar</button><button className="secondary-btn" onClick={()=>deleteSale(item)}><Trash2 size={14}/> Excluir</button></div></div>)}</div>}</section>
{showSaleForm&&<div className="modal-backdrop"><div className="modal"><div className="modal-head"><div><h3>{editingSale?'Editar venda':'Registrar venda'}</h3><p>{editingSale?'Atualize os dados deste lançamento':'Informe os dados da venda e da comissão'}</p></div><button className="icon-btn" onClick={resetSaleForm}><X/></button></div><label>Produto do catálogo (opcional)</label><select className="field" value={saleProduct} onChange={e=>{const id=e.target.value;setSaleProduct(id);const product=products.find(item=>item.id===id);if(product){setSaleName(product.name);setSalePlatform(product.platform==='Infoproduto'?'Infoproduto':product.platform==='Shopee'?'Shopee':'Outro')}}}><option value="">Digitar produto manualmente</option>{products.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select>{!saleProduct&&<><label>Nome do produto</label><input className="field" value={saleName} onChange={e=>setSaleName(e.target.value)} placeholder="Ex.: Produto vendido"/></>}<label>Plataforma</label><select className="field" value={salePlatform} onChange={e=>setSalePlatform(e.target.value as typeof salePlatform)}><option>Shopee</option><option>Infoproduto</option><option>Outro</option></select><label>Valor da venda (R$)</label><input className="field" value={saleAmount} onChange={e=>setSaleAmount(e.target.value)} placeholder="Ex.: 129,90" inputMode="decimal"/><label>Comissão (R$)</label><input className="field" value={saleCommission} onChange={e=>setSaleCommission(e.target.value)} placeholder="Ex.: 15,50" inputMode="decimal"/><label>Data da venda</label><input className="field" type="date" value={saleDate} onChange={e=>setSaleDate(e.target.value)}/><label>Situação da comissão</label><select className="field" value={saleStatus} onChange={e=>setSaleStatus(e.target.value as typeof saleStatus)}><option value="pending">Pendente</option><option value="paid">Recebida</option><option value="cancelled">Cancelada</option></select><label>Observações (opcional)</label><textarea className="field campaign-textarea" value={saleNotes} onChange={e=>setSaleNotes(e.target.value)} placeholder="Anotações sobre a venda..."/><div className="modal-actions"><button className="secondary-btn" onClick={resetSaleForm}>Cancelar</button><button className="primary-btn" onClick={saveSale}>{editingSale?'Salvar alterações':'Salvar venda'}</button></div></div></div>}</>}
{!['Visão geral','Produtos','Criador de conteúdo','Campanhas','Planejador','Fila de ofertas','Radar de oportunidades','Automações','Resultados','Lyne IA','Shopee','Instagram'].includes(active)&&<div className="coming panel"><div className="ai-orb"><Sparkles/></div><h2>{active}</h2><p>Este módulo faz parte da estrutura da Lyne Automação e será desenvolvido na próxima etapa.</p><span className="pill draft">Em desenvolvimento</span></div>}
    <footer>© 2026 Lyne Automação <span>•</span> Sua inteligência artificial de vendas.</footer>
    </div></main></div>
}
function Metric({icon,label,value,note,tone,onClick}:{icon:React.ReactNode,label:string,value:string,note:string,tone:string,onClick:()=>void}){return <button type="button" className="metric-card" onClick={onClick} aria-label={'Abrir '+label}><div className={'metric-icon '+tone}>{icon}</div><span>{label}</span><strong>{value}</strong><small>{note}</small></button>}

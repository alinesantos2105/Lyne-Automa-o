import { FormEvent, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { LockKeyhole, Mail, Sparkles } from 'lucide-react'
import App from './App'
import { isSupabaseConfigured, supabase } from './lib/supabase'

export default function AuthGate() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => listener.subscription.unsubscribe()
  }, [])

  async function resetPassword() {
    if (!supabase || !email.trim()) { setMessage('Digite seu e-mail para receber o link de recuperação.'); return }
    setBusy(true); setMessage('')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
    setMessage(error ? error.message : 'Se esse e-mail estiver cadastrado, você receberá as instruções para redefinir sua senha.')
    setBusy(false)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); setMessage('')
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } })
        if (error) throw error
        if (!data.session) setMessage('Cadastro recebido! Confira seu e-mail para confirmar a conta e depois entre.')
        else setMessage('Conta criada com sucesso!')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível concluir. Tente novamente.') }
    finally { setBusy(false) }
  }

  if (loading) return <div className="auth-screen"><div className="auth-card">Carregando sua Lyne...</div></div>
  if (!isSupabaseConfigured) return <div className="auth-screen"><div className="auth-card"><div className="auth-brand"><Sparkles/> LYNE AUTOMACÃO</div><h1>Falta configurar a conexão</h1><p>O aplicativo já está preparado para usar seu Supabase, mas falta adicionar a URL e a chave publicável nas variáveis de ambiente da hospedagem.</p><p className="auth-hint">Configure VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY. Não coloque chaves secretas no navegador.</p></div></div>
  if (session) return <><App/><button className="logout-fab" onClick={() => supabase?.auth.signOut()}>Sair da conta</button></>

  return <div className="auth-screen"><form className="auth-card" onSubmit={submit}>
    <div className="auth-brand"><span className="auth-logo"><Sparkles size={22}/></span><span>LYNE <small>AUTOMAÇÃO</small></span></div>
    <div className="auth-kicker">SUA INTELIGÊNCIA ARTIFICIAL DE VENDAS</div>
    <h1>{mode === 'login' ? 'Que bom ter você de volta!' : 'Crie sua conta Lyne'}</h1>
    <p>Acesse seu espaço para organizar e impulsionar suas vendas.</p>
    {mode === 'signup' && <label>Seu nome<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Como podemos chamar você?" autoComplete="name"/></label>}
    <label>E-mail<div className="auth-input"><Mail size={17}/><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="voce@email.com" autoComplete="email"/></div></label>
    <label>Senha<div className="auth-input"><LockKeyhole size={17}/><input type="password" required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}/></div></label>
    {message && <div className="auth-message">{message}</div>}
    <button className="auth-submit" disabled={busy}>{busy ? 'Aguarde...' : mode === 'login' ? 'Entrar na Lyne' : 'Criar minha conta'}</button>
    {mode === 'login' && <button type="button" className="auth-switch" disabled={busy} onClick={resetPassword}>Esqueci minha senha</button>}
    <button type="button" className="auth-switch" onClick={()=>{setMode(mode === 'login' ? 'signup' : 'login');setMessage('')}}>{mode === 'login' ? 'Ainda não tem conta? Criar cadastro' : 'Já tem uma conta? Entrar'}</button>
    <div className="auth-secure"> <LockKeyhole size={13}/> Seus dados são protegidos por autenticação e políticas de acesso.</div>
  </form></div>
}

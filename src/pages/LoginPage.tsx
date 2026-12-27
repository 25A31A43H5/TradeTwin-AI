import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Database } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Button } from '../components/ui/Button';
export function LoginPage(){
 const {user,authenticate,logout,storage}=useWorkspace();
 const navigate=useNavigate();
 const [mode,setMode]=useState<'login'|'register'>('login');
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{await authenticate(mode,mode==='register'?{name,email,password}:{email,password});setPassword('');navigate('/');}catch(err){setError(err instanceof Error?err.message:'Unable to connect. Start the local server.');}finally{setBusy(false);}}
 return <div className="mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-navy-700 bg-navy-850 shadow-panel lg:grid-cols-[0.9fr_1.1fr]">
  <div className="login-panel flex flex-col justify-between p-8 sm:p-10">
   <div><ShieldCheck className="mb-7 h-10 w-10"/><p className="mb-2 text-xs uppercase tracking-widest opacity-80">TradeTwin AI</p><h1 className="text-3xl font-semibold leading-tight">Learn the market.<br/>Know what to trust.</h1><p className="mt-5 text-sm leading-6 opacity-85">Practice decisions with virtual capital, understand suspicious messages and compare the risks before committing real money.</p></div>
   <p className="mt-16 text-xs opacity-80"><Database className="mr-2 inline h-4 w-4"/>Your simulated history stays in the local database.</p>
  </div>
  <div className="p-8 sm:p-10">
   {user?<><h2 className="text-2xl font-semibold">You're signed in</h2><p className="my-5 text-sm text-ink-secondary">{user.name} · {user.email}</p><Button variant="primary" onClick={()=>navigate('/')}>Open dashboard <ArrowRight className="h-4 w-4"/></Button><Button className="ml-2" onClick={async()=>{try{await logout();}catch{setError('Unable to sign out. Start the local backend.');}}}>Sign out</Button></>:<>
    <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">Your workspace</p><h2 className="mt-3 text-2xl font-semibold">{mode==='login'?'Welcome back':'Create an account'}</h2>
    <p className="mt-2 text-sm text-ink-secondary">Save and access your own simulation history and learning progress.</p>
    {storage==='offline'&&<p className="mt-3 text-xs text-amber-300">Backend unavailable. Guest mode still works.</p>}
    <form onSubmit={submit} className="mt-7 space-y-4">
     {mode==='register'&&<label className="block text-sm font-medium">Name<input className="login-input" value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={60} required autoComplete="name"/></label>}
     <label className="block text-sm font-medium">Email<input className="login-input" type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label>
     <label className="block text-sm font-medium">Password<input className="login-input" type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} maxLength={128} required autoComplete={mode==='register'?'new-password':'current-password'}/></label>
     <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy?'Connecting…':mode==='login'?'Sign in':'Create account'}<ArrowRight className="h-4 w-4"/></Button>
    </form>
    <p className="mt-4 text-sm text-ink-secondary">{mode==='login'?'New here?':'Already registered?'} <button className="font-semibold text-teal-300" onClick={()=>{setError('');setMode(mode==='login'?'register':'login');}}>{mode==='login'?'Create an account':'Sign in'}</button></p>
    <Link to="/" className="mt-6 block border-t border-navy-700 pt-4 text-sm font-medium text-ink-secondary hover:text-teal-300">Continue as guest →</Link>
   </>}
   {error&&<p role="alert" className="mt-4 rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
  </div>
 </div>;
}

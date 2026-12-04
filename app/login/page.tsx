"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {getSupabase} from "../../lib/supabase";
export default function Login(){
 const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);const router=useRouter();
 async function submit(e:any){e.preventDefault();setBusy(true);setError("");try{const {error}=await getSupabase().auth.signInWithPassword({email,password});if(error)throw error;router.push("/admin");}catch(x:any){setError(x.message||"Login failed");}finally{setBusy(false)}}
 return <main className="wrap"><div className="hero"><h1>Researcher Login</h1><p>Authorised project team members only.</p></div><form className="panel" onSubmit={submit}><div className="field"><label>Email</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></div><div className="field"><label>Password</label><input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></div><button className="btn" disabled={busy}>{busy?"Signing in…":"Sign in"}</button>{error&&<p className="error">{error}</p>}</form><p><a href="/">← Back to survey</a></p></main>
}
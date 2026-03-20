// /app/login/page.tsx
'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const login = async () => {
    if (!supabase) {
      alert('Supabase is not configured. Please set your environment variables.');
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (!error) router.push('/dashboard')
    else alert(error.message)
  }

  const register = async () => {
    if (!supabase) {
      alert('Supabase is not configured. Please set your environment variables.');
      return;
    }
    const { error } = await supabase.auth.signUp({
      email,
      password,
    })

    if (!error) alert('Check your email!')
    else alert(error.message)
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>Login</h1>

      <input
        placeholder="email"
        onChange={(e) => setEmail(e.target.value)}
      />
      <br /><br />

      <input
        type="password"
        placeholder="password"
        onChange={(e) => setPassword(e.target.value)}
      />
      <br /><br />

      <button onClick={login}>Login</button>
      <button onClick={register}>Register</button>
    </div>
  )
}
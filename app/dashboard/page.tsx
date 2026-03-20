// /app/dashboard/page.tsx
'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

interface Menu {
  id: string
  name: string
  price: number
  user_id: string
}

export default function Dashboard() {
  const router = useRouter()
  const [menus, setMenus] = useState<Menu[]>([])
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')

  const checkUser = useCallback(async () => {
    if (!supabase) {
      alert('Supabase config missing. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in environment.');
      router.push('/login')
      return
    }
    const { data } = await supabase.auth.getUser()
    if (!data.user) router.push('/login')
  }, [router])

  const fetchMenus = async () => {
    if (!supabase) return
    const { data } = await supabase.from('menus').select('*')
    setMenus(data || [])
  }

  
  useEffect(() => {
    const initializeDashboard = async () => {
      await checkUser()
      await fetchMenus()
    }
    initializeDashboard()
  }, [checkUser])



  const addMenu = async () => {
    if (!supabase) {
      alert('Supabase is not configured.')
      return
    }
    const { data: userData } = await supabase.auth.getUser()
    await supabase.from('menus').insert([
      {
        name,
        price: Number(price),
        user_id: userData.user?.id,
      },
    ])

    setName('')
    setPrice('')
    fetchMenus()
  }

  const deleteMenu = async (id: string) => {
    if (!supabase) return
    await supabase.from('menus').delete().eq('id', id)
    fetchMenus()
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>Dashboard</h1>

      <input
        placeholder="food name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        placeholder="price"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
      />
      <button onClick={addMenu}>Add</button>

      <hr />

      {menus.map((m) => (
        <div key={m.id}>
          <h3>{m.name} - {m.price}</h3>

          <button
            onClick={() => {
              const msg = `Hello, I want to order ${m.name}`
              const url = `https://wa.me/628xxxx?text=${encodeURIComponent(msg)}`
              window.open(url, '_blank')
            }}
          >
            Order via WhatsApp
          </button>

          <button onClick={() => deleteMenu(m.id)}>
            Delete
          </button>
        </div>
      ))}
    </div>
  )
}
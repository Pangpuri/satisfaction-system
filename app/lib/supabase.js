import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// ถ้าค่าพวกนี้ไม่มา ให้มันด่าเราใน Console เลยครับ
if (!supabaseUrl || !supabaseAnonKey) {
  console.error("🔥 ENV Error: ตรวจสอบไฟล์ .env.local ด่วน!")
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
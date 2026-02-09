'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import Swal from 'sweetalert2'

export default function SurveyPage() {
  const [surveys, setSurveys] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchSurveys = async () => {
      const { data } = await supabase
        .from('surveys')
        .select('*')
        .order('created_at', { ascending: true })
      if (data) setSurveys(data)
      setLoading(false)
    }
    fetchSurveys()
  }, [])

  const handleVote = async (surveyId, score) => {
    try {
      // ⏳ 1. แสดง Loading
      Swal.fire({
        title: 'กำลังประมวลผล...',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading() },
        customClass: { popup: 'rounded-[2rem]' }
      })

      // 🔍 2. ดึง IP ผู้ใช้งาน (เพื่อกันสแปม)
      const ipRes = await fetch('https://api.ipify.org?format=json')
      const { ip } = await ipRes.json()

      // 🛡️ 3. ตรวจสอบว่าวันนี้ IP นี้เคยโหวตหัวข้อนี้หรือยัง
      const today = new Date().toISOString().split('T')[0]
      const { data: existing } = await supabase
        .from('responses')
        .select('id')
        .eq('survey_id', surveyId)
        .eq('user_ip', ip)
        .gte('created_at', `${today}T00:00:00`)
        .limit(1)

      if (existing && existing.length > 0) {
        return Swal.fire({
          icon: 'info',
          title: 'จำกัด 1 สิทธิ์ต่อวัน',
          text: 'คุณได้ให้คะแนนหัวข้อนี้ไปแล้ว ขอบคุณมากครับ!',
          confirmButtonColor: '#2563eb',
          customClass: { popup: 'rounded-[2.5rem]' }
        })
      }

      // ✅ 4. บันทึกคะแนนพร้อม IP
      const { error } = await supabase
        .from('responses')
        .insert([{ survey_id: surveyId, score: score, user_ip: ip }])

      if (!error) {
        Swal.fire({
          icon: 'success',
          title: 'ส่งคะแนนสำเร็จ!',
          text: 'ขอบคุณที่ช่วยให้เราพัฒนาบริการให้ดียิ่งขึ้นครับ',
          confirmButtonText: 'ยินดีครับ',
          confirmButtonColor: '#2563eb',
          customClass: {
            popup: 'rounded-[2.5rem] p-6 md:p-10',
            title: 'font-black text-slate-800 tracking-tight text-xl md:text-2xl',
            confirmButton: 'rounded-2xl px-8 py-3 font-bold w-full md:w-auto'
          }
        })
      } else {
        throw error
      }
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'กรุณาลองใหม่ หรือตรวจสอบการเชื่อมต่ออินเทอร์เน็ตครับ',
        confirmButtonColor: '#ef4444',
        customClass: { popup: 'rounded-[2rem]' }
      })
    }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-white font-sans">
      <div className="flex flex-col items-center">
        <div className="w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="mt-4 font-black text-slate-400 uppercase tracking-widest text-[10px]">Loading Experience...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50 pb-20 font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* 🔐 Admin Login Button - ปรับให้จิ้มง่ายขึ้นในมือถือ */}
      <div className="absolute top-4 right-4 md:top-6 md:right-6 z-10">
        <Link 
          href="/login" 
          className="bg-white/10 backdrop-blur-lg border border-white/20 text-white px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] hover:bg-white hover:text-blue-600 transition-all shadow-xl"
        >
          Staff Only
        </Link>
      </div>

      {/* Hero Header - ปรับ Gradient ให้ดูแพง */}
      <div className="bg-gradient-to-br from-blue-700 to-blue-500 pt-20 pb-32 px-6 text-center text-white rounded-b-[3rem] md:rounded-b-[5rem] shadow-2xl shadow-blue-200 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-white rounded-full blur-3xl"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-64 h-64 bg-blue-300 rounded-full blur-3xl"></div>
        </div>
        
        <div className="w-16 h-16 md:w-20 md:h-20 bg-white/20 backdrop-blur-xl rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/30 shadow-2xl relative z-10">
          <svg className="w-8 h-8 md:w-10 md:h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-3xl md:text-5xl font-black tracking-tighter mb-3 relative z-10">SERVICE QUALITY</h1>
        <p className="text-blue-50 opacity-90 text-xs md:text-sm font-bold tracking-wide relative z-10 uppercase">แบบประเมินความพึงพอใจเพื่อการพัฒนา</p>
      </div>

      {/* Survey List - ปรับระยะห่างให้พอดีกับหน้าจอ */}
      <div className="max-w-2xl mx-auto -mt-20 px-4 sm:px-6 space-y-6 relative z-20">
        {surveys.map((item) => (
          <div key={item.id} className="bg-white p-6 md:p-10 rounded-[2.5rem] shadow-2xl shadow-slate-200/60 border border-white transition-all hover:shadow-blue-100/50">
            <div className="text-center mb-8">
              <span className="inline-block px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-black rounded-full mb-3 uppercase tracking-widest">Question</span>
              <h2 className="text-xl md:text-3xl font-black text-slate-800 tracking-tight leading-tight px-2">{item.title}</h2>
              {item.description && <p className="text-sm text-slate-400 mt-4 font-bold leading-relaxed max-w-sm mx-auto">{item.description}</p>}
            </div>

            {/* Score Buttons - เน้นความใหญ่จิ้มง่าย (Touch Target) */}
            <div className="flex justify-between items-center gap-2 md:gap-4">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  onClick={() => handleVote(item.id, num)}
                  className="flex-1 aspect-square rounded-2xl md:rounded-[2rem] border-2 border-slate-50 bg-slate-50 text-slate-400 font-black text-xl md:text-3xl hover:border-blue-500 hover:bg-blue-600 hover:text-white active:scale-95 transition-all flex items-center justify-center shadow-sm group relative"
                >
                  <span className="relative z-10">{num}</span>
                  <div className="absolute inset-0 bg-blue-600 rounded-2xl md:rounded-[2rem] scale-0 group-hover:scale-100 transition-transform duration-200 -z-0"></div>
                </button>
              ))}
            </div>
            
            <div className="flex justify-between mt-6 px-2 text-[10px] font-black text-slate-300 uppercase tracking-widest">
              <span className="flex flex-col items-start leading-none"><span className="text-red-300 mb-1">Low</span>ปรับปรุง</span>
              <span className="flex flex-col items-end leading-none"><span className="text-green-400 mb-1">High</span>ยอดเยี่ยม</span>
            </div>
          </div>
        ))}

        {surveys.length === 0 && (
          <div className="bg-white p-20 rounded-[3rem] text-center shadow-xl border border-slate-50">
            <p className="text-slate-300 font-black uppercase tracking-tighter text-xl">Waiting for Surveys...</p>
          </div>
        )}
      </div>

      <footer className="mt-12 text-center pb-10">
        <div className="inline-flex flex-col items-center gap-2">
            <div className="flex items-center gap-2 px-4 py-2 bg-slate-200/50 rounded-full">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></div>
                <p className="text-slate-500 text-[9px] font-black uppercase tracking-[0.3em]">System Online</p>
            </div>
            <p className="text-slate-300 text-[9px] font-bold mt-2">© 2024 Your Company. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
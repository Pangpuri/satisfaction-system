'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import Swal from 'sweetalert2'

export default function AdminPage() {
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [user, setUser] = useState(null)
  const [surveys, setSurveys] = useState([])
  const [newTitle, setNewTitle] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [stats, setStats] = useState({ totalResponses: 0, avgScore: 0 })
  const [currentView, setCurrentView] = useState('dashboard') 
  const [chartData, setChartData] = useState([])
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  // ✅ 1. เพิ่ม State วันที่ (Default ย้อนหลัง 7 วัน)
  const [startDate, setStartDate] = useState(new Date(new Date().setDate(new Date().getDate() - 7)).toISOString().split('T')[0])
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0])

  const router = useRouter()

  const fetchSurveys = async () => {
    const { data } = await supabase.from('surveys').select('*').order('created_at', { ascending: false })
    if (data) setSurveys(data)
  }

  // ✅ 2. ฟังก์ชัน fetchStats  (กรองวันที่)
  const fetchStats = async () => {
    const { data: respData } = await supabase
      .from('responses')
      .select('score, survey_id, created_at')
      .gte('created_at', `${startDate}T00:00:00`)
      .lte('created_at', `${endDate}T23:59:59`)

    const { data: surveyData } = await supabase.from('surveys').select('id, title')

    if (respData && surveyData) {
      const total = respData.length
      const avg = total > 0 ? respData.reduce((acc, curr) => acc + curr.score, 0) / total : 0
      setStats({ totalResponses: total, avgScore: avg.toFixed(1) })

      const formatted = surveyData.map(s => {
        const itemResps = respData.filter(r => r.survey_id === s.id)
        const itemAvg = itemResps.length > 0 
          ? itemResps.reduce((a, b) => a + b.score, 0) / itemResps.length 
          : 0
        return { name: s.title, average: parseFloat(itemAvg.toFixed(2)), count: itemResps.length }
      })
      setChartData(formatted)
    }
  }

  useEffect(() => {
    const initAdmin = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.replace('/login'); return; }
      setUser(session.user)
      await Promise.all([fetchSurveys(), fetchStats()])
      setLoading(false)
    }
    initAdmin()

    const channel = supabase.channel('admin-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'responses' }, () => {
        fetchStats() 
      }).subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [router, startDate, endDate]) // ✅ อัปเดตเมื่อเปลี่ยนวันที่

  const addSurvey = async (e) => {
    e.preventDefault()
    if (!newTitle || isSubmitting) return
    setIsSubmitting(true) 
    const { error } = await supabase.from('surveys').insert([{ title: newTitle, description: newDesc }])
    if (!error) {
      setNewTitle(""); setNewDesc(""); 
      await fetchSurveys(); await fetchStats()
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'บันทึกสำเร็จ!', showConfirmButton: false, timer: 2000 })
    }
    setIsSubmitting(false)
  }

  const deleteSurvey = async (id) => {
    const result = await Swal.fire({
      title: 'ลบหัวข้อนี้?', text: "ข้อมูลคะแนนจะหายหมดนะ!", icon: 'warning',
      showCancelButton: true, confirmButtonColor: '#1e293b', cancelButtonColor: '#cbd5e1',
      confirmButtonText: 'ลบเลย', cancelButtonText: 'ยกเลิก', borderRadius: '2rem'
    })
    if (result.isConfirmed) {
      const { error } = await supabase.from('surveys').delete().eq('id', id)
      if (!error) { fetchSurveys(); fetchStats(); Swal.fire({ icon: 'success', title: 'ลบแล้ว!', showConfirmButton: false, timer: 1000 }) }
    }
  }

  const handleSignOut = async () => { await supabase.auth.signOut(); window.location.assign('/login') }

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50 font-sans text-slate-400 font-bold">กำลังโหลด...</div>

  return (
    <div className="min-h-screen bg-slate-100 flex font-sans overflow-x-hidden text-slate-900">
      {isSidebarOpen && <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setIsSidebarOpen(false)} />}

      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-300 md:relative md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-8 text-center border-b border-white/10 flex justify-between items-center md:block">
          <div><h2 className="text-2xl font-black tracking-tighter text-blue-400">ADMIN</h2></div>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-2 text-white"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M6 18L18 6M6 6l12 12" /></svg></button>
        </div>
        <nav className="flex-1 px-4 py-6 space-y-2">
          <button onClick={() => window.open('/', '_blank')} className="w-full flex items-center gap-3 px-4 py-3 bg-white/10 border border-white/20 rounded-2xl text-xs font-bold text-white mb-4 hover:bg-white/20 transition-all">ดูหน้า User ประเมิน</button>
          <button onClick={() => {setCurrentView('dashboard'); setIsSidebarOpen(false)}} className={`w-full text-left px-4 py-3 rounded-2xl font-bold transition-all ${currentView === 'dashboard' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'text-slate-400 hover:text-white'}`}>Dashboard</button>
          <button onClick={() => {setCurrentView('analytics'); setIsSidebarOpen(false)}} className={`w-full text-left px-4 py-3 rounded-2xl font-bold transition-all ${currentView === 'analytics' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'text-slate-400 hover:text-white'}`}>Analytics</button>
        </nav>
        <div className="p-6 border-t border-white/10"><button onClick={handleSignOut} className="w-full text-red-400 font-black hover:text-red-300 transition-colors">Sign Out</button></div>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 md:px-10 sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-700"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M4 6h16M4 12h16M4 18h16" /></svg></button>
            <h1 className="text-xl font-black text-slate-800 uppercase tracking-tight">{currentView}</h1>
          </div>
        </header>

        <div className="p-4 md:p-10 max-w-6xl mx-auto w-full">
          {currentView === 'dashboard' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-200">
                  <p className="text-xs font-black text-slate-500 uppercase tracking-widest">การตอบกลับ</p>
                  <h3 className="text-4xl font-black mt-2 text-slate-900">{stats.totalResponses} คน</h3>
                </div>
                <div className="bg-white p-8 rounded-[2rem] shadow-sm border-b-4 border-b-blue-600 border-slate-200">
                  <p className="text-xs font-black text-blue-600 uppercase tracking-widest">Rating เฉลี่ย</p>
                  <h3 className="text-4xl font-black mt-2 text-blue-700">{stats.avgScore} / 5.0</h3>
                </div>
                <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-200">
                  <p className="text-xs font-black text-slate-500 uppercase tracking-widest">หัวข้อประเมิน</p>
                  <h3 className="text-4xl font-black mt-2 text-slate-900">{surveys.length} หัวข้อ</h3>
                </div>
              </div>

              <section className="bg-white rounded-[2rem] p-6 md:p-10 border border-slate-200 shadow-sm">
                <h2 className="text-xl font-black mb-6 text-slate-800">เพิ่มหัวข้อใหม่</h2>
                <form onSubmit={addSurvey} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input type="text" placeholder="ชื่อหัวข้อ (เช่น ความสะอาด)" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="px-6 py-4 bg-slate-50 border-2 border-slate-300 rounded-2xl font-bold outline-none focus:border-blue-600 text-slate-800 placeholder:text-slate-400" />
                  <input type="text" placeholder="คำอธิบายสั้นๆ" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="px-6 py-4 bg-slate-50 border-2 border-slate-300 rounded-2xl font-bold outline-none focus:border-blue-600 text-slate-800 placeholder:text-slate-400" />
                  <button type="submit" className="md:col-span-2 bg-slate-900 text-white font-black py-4 rounded-2xl hover:bg-black transition-all shadow-lg">บันทึกและเปิดใช้งาน</button>
                </form>
              </section>

              <section className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b bg-slate-50 text-slate-800 font-black">รายการที่เปิดประเมินอยู่</div>
                <div className="divide-y divide-slate-100">
                  {surveys.map((item) => (
                    <div key={item.id} className="p-6 flex items-center justify-between hover:bg-blue-50/30 transition-all">
                      <div>
                        <span className="font-black text-slate-800 text-lg block">{item.title}</span>
                        <span className="text-sm text-slate-500">{item.description || "ไม่มีคำอธิบาย"}</span>
                      </div>
                      <button onClick={() => deleteSurvey(item.id)} className="p-3 text-slate-400 hover:text-red-600 transition-all hover:bg-red-50 rounded-xl"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeWidth={2} /></svg></button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-end">
                <div className="flex-1 w-full">
                  <label className="text-xs font-black text-slate-600 uppercase ml-2">ตั้งแต่วันที่</label>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full mt-1 px-4 py-2 bg-slate-50 border-2 border-slate-300 rounded-xl font-bold outline-none focus:border-blue-600 text-slate-800" />
                </div>
                <div className="flex-1 w-full">
                  <label className="text-xs font-black text-slate-600 uppercase ml-2">จนถึงวันที่</label>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full mt-1 px-4 py-2 bg-slate-50 border-2 border-slate-300 rounded-xl font-bold outline-none focus:border-blue-600 text-slate-800" />
                </div>
                <button onClick={fetchStats} className="w-full md:w-auto px-8 py-2.5 bg-blue-600 text-white font-black rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200">กรองข้อมูล</button>
              </div>

              <section className="bg-white p-6 md:p-10 rounded-[2rem] shadow-sm border border-slate-200">
                <h2 className="text-xl font-black mb-6 uppercase text-slate-800 tracking-tight">กราฟวิเคราะห์คะแนนความพึงพอใจ</h2>
                <div className="h-[300px] md:h-[400px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 12, fontWeight: 'bold'}} />
                      <YAxis domain={[0, 5]} axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                      <Tooltip cursor={{fill: '#f1f5f9'}} contentStyle={{borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px -1px rgb(0 0 0 / 0.1)'}} />
                      <Bar dataKey="average" radius={[8, 8, 0, 0]} barSize={40}>
                        {chartData.map((entry, index) => ( <Cell key={`cell-${index}`} fill={entry.average >= 4 ? '#2563eb' : '#3b82f6'} /> ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="bg-white rounded-[2rem] shadow-md border border-slate-200 overflow-hidden text-slate-800">
                <table className="w-full text-left border-collapse min-w-[500px]">
                  <thead className="bg-slate-900 text-white text-xs font-black uppercase tracking-widest">
                    <tr><th className="p-6">หัวข้อการประเมิน</th><th className="p-6 text-center">จำนวนผู้ตอบ</th><th className="p-6 text-right">คะแนนเฉลี่ย</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-bold text-slate-700">
                    {chartData.map((item, i) => (
                      <tr key={i} className="hover:bg-blue-50 transition-all"><td className="p-6 text-slate-900 font-black">{item.name}</td><td className="p-6 text-center text-slate-500">{item.count} คน</td><td className="p-6 text-right text-blue-700 text-2xl">{item.average}</td></tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

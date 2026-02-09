'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

export default function AnalyticsPage() {
  const [chartData, setChartData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAnalytics()
  }, [])

  const fetchAnalytics = async () => {
    const { data: surveys } = await supabase.from('surveys').select('id, title')
    const { data: responses } = await supabase.from('responses').select('survey_id, score')

    if (surveys && responses) {
      const formattedData = surveys.map(s => {
        const itemResponses = responses.filter(r => r.survey_id === s.id)
        const avg = itemResponses.length > 0 
          ? itemResponses.reduce((acc, curr) => acc + curr.score, 0) / itemResponses.length 
          : 0
        
        return {
          name: s.title,
          average: parseFloat(avg.toFixed(2)),
          count: itemResponses.length
        }
      })
      setChartData(formattedData)
    }
    setLoading(false)
  }

  // ✅ ปรับสี Bar ให้เข้มและชัดขึ้น
  const COLORS = ['#1d4ed8', '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd'];

  if (loading) return <div className="p-8 font-black text-slate-400 uppercase tracking-widest animate-pulse">Loading Analytics...</div>

  return (
    <div className="p-4 md:p-8 space-y-8 bg-slate-50 min-h-screen">
      {/* ส่วนกราฟ */}
      <div className="bg-white p-6 md:p-10 rounded-[2.5rem] shadow-sm border border-slate-200">
        <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-black text-slate-800 tracking-tighter">SURVEY INSIGHTS</h2>
            <p className="text-slate-500 font-bold mt-1">สรุปคะแนนเฉลี่ยแยกตามหัวข้อการประเมิน</p>
          </div>
          <div className="bg-blue-50 px-4 py-2 rounded-2xl border border-blue-100">
            <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest block">Update ล่าสุด</span>
            <span className="text-sm font-bold text-blue-800">{new Date().toLocaleDateString('th-TH')}</span>
          </div>
        </div>

        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#475569', fontSize: 12, fontWeight: '900' }} 
                dy={15}
              />
              <YAxis 
                domain={[0, 5]} 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 'bold' }} 
              />
              <Tooltip 
                cursor={{ fill: '#f1f5f9' }}
                contentStyle={{ 
                  borderRadius: '20px', 
                  border: '1px solid #e2e8f0', 
                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                  fontWeight: 'bold'
                }}
              />
              <Bar dataKey="average" radius={[12, 12, 0, 0]} barSize={55}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ตารางรายละเอียดสถิติ */}
      <div className="bg-white rounded-[2.5rem] shadow-md border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-900">
              <tr>
                <th className="px-8 py-5 text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">หัวข้อการประเมิน</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] text-center">จำนวนผู้ตอบ</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] text-right">คะแนนเฉลี่ย</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {chartData.map((item, idx) => (
                <tr key={idx} className="hover:bg-blue-50/40 transition-all group">
                  <td className="px-8 py-6">
                    <span className="font-black text-slate-800 text-lg block group-hover:text-blue-700 transition-colors">{item.name}</span>
                  </td>
                  <td className="px-8 py-6 text-center">
                    <span className="inline-flex items-center justify-center px-4 py-1 bg-slate-100 text-slate-600 rounded-full text-sm font-black">
                      {item.count} คน
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex flex-col items-end">
                      <span className={`text-2xl font-black ${item.average >= 4 ? 'text-green-600' : 'text-blue-600'}`}>
                        {item.average}
                      </span>
                      <span className="text-[10px] font-black text-slate-300 uppercase">จาก 5.0 คะแนน</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {chartData.length === 0 && (
          <div className="p-20 text-center text-slate-400 font-bold uppercase tracking-widest">
            No data available
          </div>
        )}
      </div>
    </div>
  )
}
'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useParams, useRouter } from 'next/navigation'

export default function UserSurvey() {
  const { id } = useParams()
  const router = useRouter()
  const [survey, setSurvey] = useState(null)
  const [rating, setRating] = useState(0)
  const [isSubmitted, setIsSubmitted] = useState(false)

  // 1. ดึงข้อมูลหัวข้อประเมิน
  useEffect(() => {
    const fetchSurvey = async () => {
      const { data } = await supabase.from('surveys').select('*').eq('id', id).single()
      if (data) setSurvey(data)
    }
    fetchSurvey()
  }, [id])

  // 2. ฟังก์ชันส่งคะแนน
  const handleSubmit = async () => {
    if (rating === 0) return alert('กรุณาเลือกคะแนนก่อนส่งครับ')

    const { error } = await supabase
      .from('responses')
      .insert([{ survey_id: id, score: rating }])

    if (error) {
      alert("Error: " + error.message)
      setLoading(false)
    } else if (data.session) {
      console.log("🔥 ล็อคอินผ่านแล้วนะพี่! กำลังจะดีดไปหน้า Admin...")
      
      // วิธีที่ 1: ทะลวงทุกด่าน (แนะนำตัวนี้ที่สุด)
      window.location.assign('/admin') 
      
      // หรือถ้ายังนิ่ง ลองใส่หน่วงเวลานิดนึง (ป้องกันมันโดน interrupt)
      /*
      setTimeout(() => {
        window.location.href = '/admin'
      }, 500)
      */
    }
  }

  if (!survey) return <div className="p-10 text-center">กำลังโหลดหัวข้อ...</div>
  if (isSubmitted) return (
    <div className="p-10 text-center animate-bounce">
      <h2 className="text-2xl font-bold text-green-600">ขอบคุณสำหรับคำแนะนำ! 🎉</h2>
      <p className="text-gray-500">ความคิดเห็นของคุณมีความหมายสำหรับเรามาก</p>
    </div>
  )

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-2xl shadow-xl border border-gray-100">
      <h1 className="text-2xl font-bold text-gray-800 text-center mb-2">{survey.title}</h1>
      <p className="text-gray-500 text-center mb-8">{survey.description}</p>

      <div className="flex justify-center gap-3 mb-8">
        {[1, 2, 3, 4, 5].map((num) => (
          <button
            key={num}
            onClick={() => setRating(num)}
            className={`w-12 h-12 rounded-full font-bold text-lg transition-all ${
              rating === num 
              ? 'bg-blue-600 text-white scale-110 shadow-lg' 
              : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
            }`}
          >
            {num}
          </button>
        ))}
      </div>

      <div className="text-center mb-6 text-sm text-gray-400">
        {rating > 0 ? `คุณเลือก: ${rating} คะแนน` : 'โปรดเลือกคะแนน (1-5)'}
      </div>

      <button
        onClick={handleSubmit}
        className="w-full py-4 bg-gradient-to-r from-blue-500 to-blue-700 text-white rounded-xl font-bold shadow-md hover:shadow-lg transition-shadow"
      >
        ส่งประเมิน
      </button>
    </div>
  )
}
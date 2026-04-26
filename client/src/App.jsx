import { useState, useEffect } from 'react'
import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import Home from './pages/Home'
import Task from './pages/Task'
import History from './pages/History'

function App() {
  const [sessionId, setSessionId] = useState(() => {
    return localStorage.getItem('career_sandbox_session') || ''
  })

  useEffect(() => {
    if (!sessionId) {
      const newSessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
      localStorage.setItem('career_sandbox_session', newSessionId)
      setSessionId(newSessionId)
    }
  }, [sessionId])

  return (
    <div className="min-h-screen">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="container">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center space-x-2">
              <span className="text-xl font-bold text-primary-600">职业转型沙盘</span>
            </Link>
            <div className="flex items-center space-x-6">
              <Link to="/" className="text-gray-600 hover:text-primary-600 transition-colors">
                首页
              </Link>
              <Link to="/history" className="text-gray-600 hover:text-primary-600 transition-colors">
                我的记录
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="py-8">
        <Routes>
          <Route path="/" element={<Home sessionId={sessionId} />} />
          <Route path="/task" element={<Task sessionId={sessionId} />} />
          <Route path="/history" element={<History sessionId={sessionId} />} />
        </Routes>
      </main>

      <footer className="bg-gray-800 text-gray-400 py-6 mt-auto">
        <div className="container text-center">
          <p className="text-sm">用"最小的带薪项目"验证职业假设</p>
        </div>
      </footer>
    </div>
  )
}

export default App
import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'

function Task({ sessionId }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [task, setTask] = useState(null)
  const [loadingTask, setLoadingTask] = useState(true)
  const [answerText, setAnswerText] = useState('')
  const [loading, setLoading] = useState(false)

  const cleanText = (text) => {
    if (!text) return ''
    // 移除格式符号
    return text.replace(/[*#]/g, '').trim()
  }
  const [evaluating, setEvaluating] = useState(false)
  const [evaluation, setEvaluation] = useState(null)
  const [microtasks, setMicrotasks] = useState([])
  const [showMicrotasks, setShowMicrotasks] = useState(false)
  const [selectedMicrotask, setSelectedMicrotask] = useState(null)
  const [certificates, setCertificates] = useState([])
  const [copiedIndex, setCopiedIndex] = useState(-1)

  useEffect(() => {
    const loadTask = () => {
      const savedTaskId = localStorage.getItem('current_task_id')
      const savedRole = localStorage.getItem('current_role')
      const savedTaskText = localStorage.getItem('current_task_text')
      
      if (location.state?.task) {
        setTask(location.state.task)
        setLoadingTask(false)
      } else if (savedTaskId && savedRole) {
        setTask({
          taskId: savedTaskId,
          role: savedRole,
          taskText: savedTaskText || '请在首页生成新任务'
        })
        setLoadingTask(false)
      } else {
        navigate('/')
      }
    }
    
    loadTask()
  }, [location.state, navigate])

  if (loadingTask) {
    return (
      <div className="container text-center py-10">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

  const submitAnswer = async () => {
    if (!answerText.trim()) {
      alert('请输入你的答案')
      return
    }

    setEvaluating(true)
    try {
      const response = await fetch('/api/evaluate-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: task.taskId,
          answerText: answerText,
          role: task.role,
          sessionId
        })
      })

      const data = await response.json()
      setEvaluation(data)
      if (data.passed) {
        localStorage.setItem('current_task_text', task.taskText)
      }
    } catch (error) {
      console.error('Error:', error)
      alert('评估失败，请重试')
    } finally {
      setEvaluating(false)
    }
  }

  const loadMicrotasks = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/recommend-microtasks?role=${encodeURIComponent(task.role)}`)
      const data = await response.json()
      setMicrotasks(data.microtasks || [])
      setShowMicrotasks(true)
    } catch (error) {
      console.error('Error:', error)
      alert('加载微任务失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const generateCertificate = async (microtask) => {
    setLoading(true)
    setSelectedMicrotask(microtask)
    try {
      const response = await fetch('/api/generate-certificate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          microtaskId: microtask.id,
          taskId: task?.taskId,
          sessionId
        })
      })

      const data = await response.json()
      setCertificates(prev => [...prev, data])
    } catch (error) {
      console.error('Error:', error)
      alert('生成证书失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text, index) => {
    navigator.clipboard.writeText(text)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(-1), 2000)
  }

  return (
    <div className="container">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/')}
          className="text-primary-600 hover:text-primary-700 mb-4"
        >
          ← 返回首页
        </button>

        <div className="card mb-6">
          <div className="flex items-center justify-between mb-4">
            <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium">
              {task.role}
            </span>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">项目任务</h2>
          <div className="bg-gray-50 p-4 rounded-lg whitespace-pre-wrap text-gray-700">
            {cleanText(task.taskText)}
          </div>
        </div>

        {!evaluation && (
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              提交你的答案
            </h3>
            <textarea
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="请在这里输入你的答案...&#10;你可以详细描述你的解决方案、思路、交付物等。"
              className="textarea mb-4"
            />
            <p className="text-sm text-gray-500 mb-4">
              提示：请尽量详细地描述你的解决方案，包括：问题分析、具体做法、预期交付物等。
            </p>
            <button
              onClick={submitAnswer}
              disabled={evaluating || !answerText.trim()}
              className="btn btn-primary w-full"
            >
              {evaluating ? '评估中...' : '提交答案'}
            </button>
          </div>
        )}

        {evaluation && (
          <div className="space-y-6">
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">评估结果</h3>
                <span
                  className={`px-4 py-2 rounded-full text-lg font-bold ${
                    evaluation.passed
                      ? 'bg-green-100 text-green-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}
                >
                  {evaluation.score} 分
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">✅ 优点</h4>
                  <ul className="space-y-1">
                    {(evaluation.strengths || []).map((s, i) => (
                      <li key={i} className="text-gray-600 flex items-start">
                        <span className="text-green-500 mr-2">•</span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2">📝 改进建议</h4>
                  <ul className="space-y-1">
                    {(evaluation.improvements || []).map((s, i) => (
                      <li key={i} className="text-gray-600 flex items-start">
                        <span className="text-yellow-500 mr-2">•</span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-primary-50 p-4 rounded-lg">
                  <h4 className="font-medium text-primary-900 mb-1">HR 观点</h4>
                  <p className="text-primary-700">{evaluation.hrOpinion}</p>
                </div>
              </div>
            </div>

            {evaluation.passed && !showMicrotasks && (
              <div className="card bg-green-50 border-green-200">
                <div className="text-center">
                  <div className="text-4xl mb-4">🎉</div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    评估通过！
                  </h3>
                  <p className="text-gray-600 mb-4">
                    你的答案已经达到入门水平，现在可以开始寻找真实的带薪微任务了。
                  </p>
                  <button
                    onClick={loadMicrotasks}
                    disabled={loading}
                    className="btn btn-success px-8 py-3"
                  >
                    {loading ? '加载中...' : '推荐带薪微任务'}
                  </button>
                </div>
              </div>
            )}

            {showMicrotasks && (
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  推荐微任务
                </h3>
                <p className="text-gray-600 mb-4">
                  以下是与 {task.role} 相关的真实微任务，可以尝试接单：
                </p>
                <div className="space-y-4">
                  {microtasks.map((m) => (
                    <div
                      key={m.id}
                      className="border border-gray-200 rounded-lg p-4 hover:border-primary-300 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">{m.title}</h4>
                          <div className="flex items-center gap-3 mt-1 text-sm">
                            <span className="text-gray-500">{m.platform}</span>
                            <span className="text-green-600 font-medium">{m.reward_range}</span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {m.required_skills.split(',').map((skill) => (
                              <span
                                key={skill}
                                className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs"
                              >
                                {skill.trim()}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button
                          onClick={() => generateCertificate(m)}
                          disabled={loading}
                          className="btn btn-primary text-sm"
                        >
                          生成证书
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {certificates.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  项目经验证明卡片
                </h3>
                {certificates.map((cert, idx) => (
                  <div key={idx} className="card bg-gradient-to-br from-primary-50 to-blue-50">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <span className="text-xs text-primary-600 uppercase tracking-wide">
                          项目经验证明
                        </span>
                        <h4 className="text-lg font-semibold text-gray-900 mt-1">
                          {cert.microtaskTitle}
                        </h4>
                        <p className="text-sm text-gray-500">
                          {cert.platform} · {cert.rewardRange}
                        </p>
                      </div>
                      <button
                        onClick={() => copyToClipboard(cert.certificateText, idx)}
                        className="btn btn-secondary text-sm"
                      >
                        {copiedIndex === idx ? '已复制' : '复制'}
                      </button>
                    </div>
                    <div className="bg-white rounded-lg p-4 border border-primary-100">
                      <pre className="whitespace-pre-wrap text-gray-700 font-sans text-sm">
                        {cert.certificateText}
                      </pre>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!evaluation.passed && (
              <div className="card bg-yellow-50 border-yellow-200">
                <div className="text-center">
                  <p className="text-gray-600 mb-4">
                    你的答案还需要改进，建议根据上面的改进建议进行完善后再次提交。
                  </p>
                  <button
                    onClick={() => setEvaluation(null)}
                    className="btn btn-primary"
                  >
                    重新修改答案
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default Task
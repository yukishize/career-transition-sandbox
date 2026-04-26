import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

function History({ sessionId }) {
  const [history, setHistory] = useState({ tasks: [], evaluations: [], completedTasks: [] })
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    loadHistory()
  }, [sessionId])

  const loadHistory = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/user/history?sessionId=${sessionId}`)
      const data = await response.json()
      setHistory(data)
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="container text-center py-10">
        <p className="text-gray-600">加载中...</p>
      </div>
    )
  }

  const hasHistory = history.tasks.length > 0 || history.completedTasks.length > 0

  return (
    <div className="container">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">我的记录</h1>
          <button
            onClick={() => navigate('/')}
            className="btn btn-primary"
          >
            生成新任务
          </button>
        </div>

        {!hasHistory ? (
          <div className="card text-center py-10">
            <div className="text-4xl mb-4">📋</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              暂无记录
            </h2>
            <p className="text-gray-600 mb-4">
              开始你的职业转型之旅，生成第一个任务吧！
            </p>
            <button
              onClick={() => navigate('/')}
              className="btn btn-primary"
            >
              立即开始
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {history.tasks.length > 0 && (
              <div className="card">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  生成的任务
                </h2>
                <div className="space-y-4">
                  {history.tasks.map((task, idx) => {
                    const evalItem = history.evaluations?.find(e => e.task_id === task.id)
                    return (
                      <div
                        key={idx}
                        className="border border-gray-200 rounded-lg p-4"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="px-2 py-1 bg-primary-100 text-primary-700 rounded text-sm">
                            {task.role}
                          </span>
                          <span className="text-sm text-gray-500">
                            {new Date(task.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-gray-600 text-sm line-clamp-2 mb-2">
                          {task.task_text?.substring(0, 150)}...
                        </p>
                        {evalItem && (
                          <div className="flex items-center gap-3">
                            <span
                              className={`px-3 py-1 rounded-full text-sm font-medium ${
                                evalItem.score >= 70
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-yellow-100 text-yellow-700'
                              }`}
                            >
                              {evalItem.score} 分
                            </span>
                            <span className="text-sm text-gray-500">
                              {evalItem.hr_opinion}
                            </span>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {history.completedTasks?.length > 0 && (
              <div className="card">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  已完成的项目经验
                </h2>
                <div className="space-y-4">
                  {history.completedTasks.map((task, idx) => (
                    <div
                      key={idx}
                      className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-medium text-gray-900">{task.title}</h3>
                          <p className="text-sm text-gray-500">
                            {task.platform} · {task.reward_range}
                          </p>
                        </div>
                        <span className="text-xs text-gray-400">
                          {new Date(task.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="mt-3 bg-white rounded p-3 border border-gray-100">
                        <pre className="whitespace-pre-wrap text-sm text-gray-700">
                          {task.certificate_text}
                        </pre>
                      </div>
                      <button
                        onClick={() =>
                          navigator.clipboard.writeText(task.certificate_text)
                        }
                        className="mt-2 text-sm text-primary-600 hover:text-primary-700"
                      >
                        点击复制
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default History
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const DEFAULT_ROLES = [
  { value: '数据分析师', label: '数据分析师', desc: '从数据中发现商业洞察' },
  { value: '产品经理', label: '产品经理', desc: '负责产品规划、设计和迭代' },
  { value: 'UI设计师', label: 'UI设计师', desc: '负责用户界面视觉设计' },
  { value: '前端开发', label: '前端开发', desc: '使用React/Vue等技术开发网页' },
  { value: '产品运营', label: '产品运营', desc: '负责产品日常运营和用户增长' },
  { value: '内容运营', label: '内容运营', desc: '负责内容策划和产出' },
  { value: '用户研究', label: '用户研究', desc: '研究用户行为和需求' }
]

function Home({ sessionId }) {
  const [customRoles, setCustomRoles] = useState(() => {
    const saved = localStorage.getItem('custom_roles')
    return saved ? JSON.parse(saved) : []
  })
  const [showAddForm, setShowAddForm] = useState(false)
  const [newRoleName, setNewRoleName] = useState('')
  const [newRoleDesc, setNewRoleDesc] = useState('')
  const [selectedRole, setSelectedRole] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const allRoles = [...DEFAULT_ROLES, ...customRoles.map(r => ({ ...r, custom: true }))]

  const addCustomRole = () => {
    if (!newRoleName.trim()) {
      alert('请输入岗位名称')
      return
    }
    const newRole = { value: newRoleName, label: newRoleName, desc: newRoleDesc || newRoleName, custom: true }
    const updated = [...customRoles, newRole]
    setCustomRoles(updated)
    localStorage.setItem('custom_roles', JSON.stringify(updated))
    setNewRoleName('')
    setNewRoleDesc('')
    setShowAddForm(false)
  }

  const deleteCustomRole = (roleValue) => {
    const updated = customRoles.filter(r => r.value !== roleValue)
    setCustomRoles(updated)
    localStorage.setItem('custom_roles', JSON.stringify(updated))
    if (selectedRole === roleValue) setSelectedRole('')
  }

  const generateTask = async () => {
    if (!selectedRole) {
      alert('请先选择一个目标岗位')
      return
    }

    setLoading(true)
    setError('')
    try {
      console.log('Sending request to /api/generate-task with role:', selectedRole)
      
      const response = await fetch('/api/generate-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: selectedRole, sessionId })
      })
      
      console.log('Response status:', response.status)
      const data = await response.json()
      console.log('Response data:', data)
      
      if (data.error) {
        setError(data.error)
        alert('生成任务失败: ' + data.error)
      } else if (data.taskId) {
        localStorage.setItem('current_task_id', data.taskId)
        localStorage.setItem('current_role', selectedRole)
        if (data.taskText) {
          localStorage.setItem('current_task_text', data.taskText)
        }
        navigate('/task', { state: { task: data } })
      } else {
        setError('未知错误')
        alert('生成任务失败，请重试')
      }
    } catch (error) {
      console.error('Fetch error:', error)
      setError(error.message)
      alert('生成任务失败，请检查网络或后端服务是否启动')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            职业转型沙盘
          </h1>
          <p className="text-gray-600">
            用"最小的带薪项目"验证你的职业假设
          </p>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">
            选择目标岗位
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {allRoles.map((role) => (
              <label
                key={role.value}
                className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
                  selectedRole === role.value
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={role.value}
                  checked={selectedRole === role.value}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="sr-only"
                />
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-900">{role.label}</div>
                    <div className="text-sm text-gray-500">{role.desc}</div>
                  </div>
                  {role.custom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        deleteCustomRole(role.value)
                      }}
                      className="text-red-500 hover:text-red-700 text-sm px-2 py-1"
                    >
                      删除
                    </button>
                  )}
                </div>
              </label>
            ))}
          </div>

          {!showAddForm ? (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="btn btn-secondary w-full mb-4"
            >
              + 添加自定义岗位
            </button>
          ) : (
            <div className="mb-4 p-4 bg-gray-50 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-3">添加自定义岗位</h3>
              <input
                type="text"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                placeholder="岗位名称"
                className="input mb-2"
              />
              <input
                type="text"
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
                placeholder="岗位描述（可选）"
                className="input mb-3"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={addCustomRole}
                  className="btn btn-primary flex-1"
                >
                  添加
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false)
                    setNewRoleName('')
                    setNewRoleDesc('')
                  }}
                  className="btn btn-secondary"
                >
                  取消
                </button>
              </div>
            </div>
          )}

<button
            onClick={generateTask}
            disabled={loading || !selectedRole}
            className="btn btn-primary w-full py-3 text-lg"
          >
            {loading ? '生成中...' : '生成迷你项目任务'}
          </button>
        </div>

        <div className="mt-8 card bg-gray-50">
          <h3 className="font-medium text-gray-900 mb-2">使用流程</h3>
          <ol className="list-decimal list-inside text-gray-600 space-y-1">
            <li>选择你希望转行的目标岗位</li>
            <li>AI 为你生成一个真实的迷你项目任务</li>
            <li>提交你的答案（文本或文档）</li>
            <li>AI 评估并给出修改建议</li>
            <li>通过评估后，推荐带薪微任务</li>
            <li>完成任务后生成项目经验证明卡片</li>
          </ol>
        </div>
      </div>
    </div>
  )
}

export default Home
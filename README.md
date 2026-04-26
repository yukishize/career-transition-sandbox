# 职业转型沙盘

用"最小的带薪项目"验证职业假设

## 项目简介

为希望转行/入门新领域的求职者（如数据分析、产品经理、UI/UX）提供一个 AI 沙盘：
1. 用户选择目标岗位，AI 生成真实的迷你项目任务
2. 用户在线编写答案或上传文档，AI 自动评分并给出修改建议
3. 评分达到阈值后，推荐真实的带薪微任务
4. 用户完成任务后，生成项目经验证明卡片

## 技术栈

- 前端：React + React Router + Tailwind CSS
- 后端：Node.js + Express
- 数据库：SQLite
- AI：DeepSeek API (性价比高) 或 OpenAI API (备用)

## 快速开始

### 1. 安装依赖

```bash
cd career-transition-sandbox
npm install
cd client && npm install
cd ..
```

### 2. 配置环境变量

复制 `.env` 文件并填入你的 DeepSeek API Key：

```
DEEPSEEK_API_KEY=sk-your-deepseek-api-key
```

获取 API Key: https://platform.deepseek.com/

### 3. 启动应用

```bash
# 启动后端和前端
npm run dev
```

- 前端：http://localhost:3000
- 后端：http://localhost:5000

### 或者分别启动

```bash
# 终端1：启动后端
npm run server

# 终端2：启动前端
npm run client
```

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| /api/generate-task | POST | 生成迷你项目任务 |
| /api/evaluate-answer | POST | 评估用户答案 |
| /api/recommend-microtasks | GET | 推荐带薪微任务 |
| /api/generate-certificate | POST | 生成项目经验证明 |
| /api/user/history | GET | 获取用户历史记录 |

## 项目结构

```
career-transition-sandbox/
├── client/                  # React 前端
│   ├── src/
│   │   ├── pages/         # 页面组件
│   │   └── App.jsx       # 主应用
│   └── package.json
├── server/                 # Node.js 后端
│   ├── index.js          # 主服务
│   ├── db.js             # 数据库
│   ├── aiService.js     # AI 服务
│   └── package.json
├── .env                   # 环境变量
└── package.json          # 根配置
```

## 功能模块

### 模块一：岗位选择 + 任务生成
- 前端选择目标岗位（数据分析师、产品经理、UI设计师等）
- 后端调用 DeepSeek/ OpenAI 生成具体可操作的小型项目任务

### 模块二：用户提交答案 + AI 评估
- 用户通过文本输入或文档上传提交答案
- AI 评估并返回 JSON 格式的评分和改进建议

### 模块三：推荐带薪微任务（模拟）
- 评估通过后显示预置的微任务列表
- 包含标题、平台、报酬范围、所需技能等

### 模块四：生成项目经验证明卡片
- 用户选择微任务后生成可复制的经验描述
- 可直接用于简历

## 注意事项

1. 需要有效的 DeepSeek API Key (推荐) 或 OpenAI API Key
2. 首次运行会自动创建 SQLite 数据库
3. 文件上传功能需要创建 uploads 目录
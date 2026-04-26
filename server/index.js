const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { initializeDatabase, run, get, all, lastInsertRowId } = require('./db');
const { generateTask, evaluateAnswer, generateCertificate } = require('./aiService');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads');
    require('fs').mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.doc', '.docx', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, DOC, DOCX, and TXT files are allowed'));
    }
  }
});

// Initialize database
initializeDatabase();

// Helper functions
function getOrCreateUser(sessionId) {
  let user = get('SELECT * FROM users WHERE session_id = ?', [sessionId]);
  if (!user) {
    run('INSERT INTO users (session_id) VALUES (?)', [sessionId]);
    user = { id: lastInsertRowId(), session_id: sessionId };
  }
  return user;
}

// Routes

app.post('/api/generate-task', async (req, res) => {
  try {
    const { role, sessionId } = req.body;
    if (!role) {
      return res.status(400).json({ error: 'Role is required' });
    }

    const userSessionId = sessionId || uuidv4();
    const user = getOrCreateUser(userSessionId);

    const taskText = await generateTask(role);
    
    run(
      'INSERT INTO tasks (user_id, role, task_text) VALUES (?, ?, ?)',
      [user.id, role, taskText]
    );

    const insertedTask = get('SELECT id FROM tasks WHERE user_id = ? AND role = ? AND task_text = ? ORDER BY id DESC LIMIT 1', [user.id, role, taskText]);

    res.json({
      taskId: insertedTask?.id || 1,
      taskText,
      role,
      sessionId: userSessionId
    });
  } catch (error) {
    console.error('Error generating task:', error);
    res.status(500).json({ error: 'Failed to generate task' });
  }
});

app.post('/api/evaluate-answer', async (req, res) => {
  try {
    const { taskId, answerText, role, sessionId } = req.body;
    
    if (!taskId || !answerText) {
      return res.status(400).json({ error: 'Task ID and answer text are required' });
    }

    const task = get('SELECT * FROM tasks WHERE id = ?', [taskId]);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const evaluationResult = await evaluateAnswer(role || task.role, task.task_text, answerText);
    
    run(
      `INSERT INTO evaluations (task_id, role, score, strengths, improvements, hr_opinion, answer_text)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        taskId,
        role || task.role,
        evaluationResult.score,
        JSON.stringify(evaluationResult.strengths),
        JSON.stringify(evaluationResult.improvements),
        evaluationResult.hrOpinion,
        answerText
      ]
    );

    res.json({
      evaluationId: taskId,
      score: evaluationResult.score,
      strengths: evaluationResult.strengths,
      improvements: evaluationResult.improvements,
      hrOpinion: evaluationResult.hrOpinion,
      passed: evaluationResult.score >= 70
    });
  } catch (error) {
    console.error('Error evaluating answer:', error);
    res.status(500).json({ error: 'Failed to evaluate answer' });
  }
});

app.post('/api/evaluate-answer/file', upload.single('file'), async (req, res) => {
  try {
    const { taskId, role, sessionId } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const text = req.file.buffer.toString('utf-8');
    const task = get('SELECT * FROM tasks WHERE id = ?', [taskId]);
    
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const evaluationResult = await evaluateAnswer(role || task.role, task.task_text, text);
    
    run(
      `INSERT INTO evaluations (task_id, role, score, strengths, improvements, hr_opinion, answer_text)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        taskId,
        role || task.role,
        evaluationResult.score,
        JSON.stringify(evaluationResult.strengths),
        JSON.stringify(evaluationResult.improvements),
        evaluationResult.hrOpinion,
        text
      ]
    );

    res.json({
      evaluationId: taskId,
      score: evaluationResult.score,
      strengths: evaluationResult.strengths,
      improvements: evaluationResult.improvements,
      hrOpinion: evaluationResult.hrOpinion,
      passed: evaluationResult.score >= 70
    });
  } catch (error) {
    console.error('Error evaluating file:', error);
    res.status(500).json({ error: 'Failed to evaluate file' });
  }
});

app.get('/api/recommend-microtasks', (req, res) => {
  try {
    const { role } = req.query;
    
    let microtasks = all('SELECT * FROM microtasks ORDER BY id');
    
    if (role) {
      const roleSkills = {
        '数据分析师': ['数据分析', 'Excel', '可视化', 'SQL', '数据库'],
        '产品经理': ['产品经理', 'PRD', '需求分析', '原型', 'Axure', '需求'],
        'UI设计师': ['UI设计', '设计规范', 'Figma', '设计'],
        '前端开发': ['React', 'Vue', 'TypeScript', '前端', '组件'],
        '产品运营': ['运营', '活动策划', '增长'],
        '内容运营': ['内容运营', '短视频', '脚本'],
        '用户研究': ['用户研究', '访谈', '调研']
      };
      
      const skills = roleSkills[role] || [];
      microtasks = microtasks.filter(task => {
        const taskSkills = task.required_skills.split(',');
        return skills.some(s => taskSkills.includes(s.trim()));
      });
      
      if (microtasks.length === 0) {
        microtasks = all('SELECT * FROM microtasks ORDER BY id LIMIT 10');
      }
    } else {
      microtasks = microtasks.slice(0, 10);
    }

    res.json({ microtasks });
  } catch (error) {
    console.error('Error fetching microtasks:', error);
    res.status(500).json({ error: 'Failed to fetch microtasks' });
  }
});

app.post('/api/generate-certificate', async (req, res) => {
  try {
    const { microtaskId, taskId, screenshotUrl, reviewUrl, sessionId } = req.body;
    
    if (!microtaskId || !sessionId) {
      return res.status(400).json({ error: 'Microtask ID and session ID are required' });
    }

    const user = getOrCreateUser(sessionId);
    const microtask = get('SELECT * FROM microtasks WHERE id = ?', [microtaskId]);
    const task = taskId ? get('SELECT * FROM tasks WHERE id = ?', [taskId]) : null;
    
    if (!microtask) {
      return res.status(404).json({ error: 'Microtask not found' });
    }

    const certificateText = await generateCertificate(
      task?.role || '未知角色',
      task?.task_text || '通用项目任务',
      '用户完成了项目任务',
      microtask.title
    );

    run(
      `INSERT INTO completed_tasks (user_id, microtask_id, task_id, screenshot_url, review_url, certificate_text)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user.id, microtaskId, taskId || null, screenshotUrl || '', reviewUrl || '', certificateText]
    );

    res.json({
      certificateText,
      microtaskTitle: microtask.title,
      platform: microtask.platform,
      rewardRange: microtask.reward_range
    });
  } catch (error) {
    console.error('Error generating certificate:', error);
    res.status(500).json({ error: 'Failed to generate certificate' });
  }
});

app.get('/api/user/history', (req, res) => {
  try {
    const { sessionId } = req.query;
    
    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    const user = get('SELECT * FROM users WHERE session_id = ?', [sessionId]);
    if (!user) {
      return res.json({ tasks: [], evaluations: [], completedTasks: [] });
    }

    const tasks = all('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC', [user.id]);
    const evaluations = all('SELECT * FROM evaluations WHERE task_id IN (SELECT id FROM tasks WHERE user_id = ?) ORDER BY created_at DESC', [user.id]);
    const completedTasks = all(
      'SELECT ct.*, m.title, m.platform, m.reward_range FROM completed_tasks ct JOIN microtasks m ON ct.microtask_id = m.id WHERE ct.user_id = ? ORDER BY ct.created_at DESC',
      [user.id]
    );

    res.json({ tasks, evaluations, completedTasks });
  } catch (error) {
    console.error('Error fetching user history:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
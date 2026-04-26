const OpenAI = require('openai');
require('dotenv').config();

function createClient() {
  const baseURL = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1';
  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
  
  return new OpenAI({
    baseURL,
    apiKey,
    defaultQuery: { 'api_version': '2024-05-01' }
  });
}

let client = null;

function getClient() {
  if (!client) {
    client = createClient();
  }
  return client;
}

function getModel() {
  return process.env.DEEPSEEK_MODEL || 'deepseek-chat';
}

// 预置简单任务列表
const presetTasks = {
  '数据分析师': [
    '某生鲜电商平台近3个月用户留存率下降15%，管理层要求分析原因。请说明你会从哪些数据维度分析，如何找出关键因素，并提出具体的提升方案？',
    '某在线教育平台付费课程转化率只有3%，远低于行业平均水平8%。请说明你会如何分析数据找出问题，并提出至少2条可落地的优化建议？',
    '某APP日活下降10%，连续下降3天。请说明你会从哪些角度分析可能的原因，以及排查问题的具体步骤？',
    '某电商大促期间服务器响应变慢，影响转化率。请说明你会如何通过数据分析找出性能瓶颈，并提出优化建议？'
  ],
  '产品经理': [
    '某功能上线一周后用户投诉率上升20%，请说明你会如何分析问题并制定优化方案？如果多个需求冲突，你会如何评估优先级？',
    '两个功能都重要但开发资源不够，请说明你会如何评估需求优先级？产品上线后请说明你会如何验证效果？',
    '用户反馈某功能太复杂不会用，请说明你会如何优化这个功能的产品体验？请写出你的改进思路和预期效果？',
    '请说明你会如何做一次需求评审？评审过程中如果开发和运营产生分歧，你会如何处理？'
  ],
  'UI设计师': [
    '某电商APP首页信息过密，用户找不到重点。请说明你会如何优化这个页面的信息层级和视觉设计？请描述你的设计思路。',
    '请说明响应式设计需要注意哪些要点？如何确保设计在不同设备上的一致性体验？请写出关键设计考量。',
    '某产品视觉很平淡缺乏品牌感，请说明你会如何提升品牌调性的同时保证可用性？请描述设计思路。',
    '请说明在设计过程中如何平衡用户需求和业务目标？请举例说明你的设计决策逻辑。'
  ],
  '前端开发': [
    '页面首屏加载超过3秒，请说明你会从哪些方面优化性能？请列出具体的技术方案和优化优先级。',
    '请说明React组件拆分的原则？如何避免组件过度拆分导致的性能问题？请举例说明。',
    '请说明你会如何处理复杂的表单验证？包括前端验证逻辑、用户体验优化、错误提示设计等方面。',
    '请说明前端如何做性能优化？首屏加载、渲染性能、资源加载等关键优化点是什么？'
  ],
  '产品运营': [
    '某活动参与率只有5%，远低于预期30%。请说明你会如何分析原因并优化活动方案？具体包括哪些步骤？',
    '请说明你会如何提升用户活跃度？请从用户分层、激励机制、触达方式等角度说明你的运营思路和具体方案。',
    '请说明你会如何做一次活动复盘？复盘后如何指导后续运营策略？请列出关键指标和分析维度。',
    '用户增长遇到瓶颈，请说明你会如何突破？包括拉新、促活、留存等方面的具体思路。'
  ],
  '内容运营': [
    '某专栏文章点击率只有1%，请说明你会如何分析原因并优化内容？请从选题、标题、内容结构等方面说明。',
    '请说明你会如何策划一个内容专题？请列出从选题到发布的完整流程和关键考量点。',
    '短视频完播率低，请说明你会如何优化视频脚本和内容结构？请举例说明你的改进思路。',
    '请说明你会如何建立内容运营的数据体系？请列出关键指标和分析方法。'
  ],
  '用户研究': [
    '某功能上线后用户使用率很低，请说明你会如何做用户研究找出原因？请列出具体的���究方法和步骤。',
    '请说明你会如何做一次有效的用户访谈？请列出访谈前的准备工作、访谈中的技巧、访谈后的分析方法。',
    '请说明你会如何制作用户画像？请列出数据来源、分析维度、制作步骤和实际应用场景。',
    '请说明你会如何收集和分析用户反馈？请从定性和定量两个角度说明具体方法。'
  ]
};

function getRandomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function generateTask(role) {
  // 自定义岗位或预置岗位，都从列表获取
  const tasks = presetTasks[role];
  if (tasks) {
    return getRandomItem(tasks);
  }
  // 如果是自定义岗位，使用通用提示
  const prompt = `一句话描述${role}岗位的面试考察问题，只需要描述问题，不要交付物`;
  try {
    const response = await getClient().chat.completions.create({
      model: getModel(),
      messages: [{ role: 'system', content: prompt }],
      max_tokens: 80,
      temperature: 0.7
    });
    return response.choices[0].message.content.trim();
  } catch (error) {
    return `请针对${role}岗位，设计一个业务问题并说明你的解决思路`;
  }
}

async function evaluateAnswer(role, task, answer) {
  const prompt = `你是一个${role}面试官。请评估这个解决方案。

问题：${task}
答案：${answer}

严格按JSON输出：{"score":0-100,"strengths":["优点"],"improvements":["改进"],"hrOpinion":"一句话HR观点"}`;

  try {
    const response = await getClient().chat.completions.create({
      model: getModel(),
      messages: [{ role: 'system', content: prompt }],
      max_tokens: 400,
      temperature: 0.3
    });

    const content = response.choices[0].message.content.trim();
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return fallbackEvaluation(answer);
  } catch (error) {
    return fallbackEvaluation(answer);
  }
}

function fallbackEvaluation(answer) {
  const len = answer.length;
  return {
    score: len > 50 ? 75 : 60,
    strengths: ['有基本的解决思路'],
    improvements: ['可以更详细一些'],
    hrOpinion: '展示了基础能力。'
  };
}

async function generateCertificate(role, task, answer, microtaskTitle) {
  const prompt = `用STAR原则把以下信息写成一段完整的项目经验描述（80字以内），直接写结果不要步骤：
- 角色：${role}
- 原任务：${task}
- 完成的微任务：${microtaskTitle}

格式示例：作为XX，我在XX背景下接受了XX任务，通过XX分析和XX方案，最终实现了XX成果。`;
  
  try {
    const response = await getClient().chat.completions.create({
      model: getModel(),
      messages: [{ role: 'system', content: prompt }],
      max_tokens: 120,
      temperature: 0.5
    });

    return response.choices[0].message.content.trim();
  } catch (error) {
    return `作为${role}，我在项目背景下完成任务，通过分析业务需求制定了解决方案，最终产出了完整的项目成果。`;
  }
}

module.exports = { generateTask, evaluateAnswer, generateCertificate };
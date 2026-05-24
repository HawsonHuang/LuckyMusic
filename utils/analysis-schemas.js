// ====== AI 分析返回结构定义 + 离线 fallback 生成器 ======

// ---- 通用辅助 ----
function seasonFromBirthday(birthday) {
  if (!birthday) return '春'
  const m = parseInt(birthday.split('-')[1] || birthday.split('/')[1]) || 4
  if (m >= 3 && m <= 5) return '春'
  if (m >= 6 && m <= 8) return '夏'
  if (m >= 9 && m <= 11) return '秋'
  return '冬'
}

function seasonElement(season) {
  const map = { '春': '木', '夏': '火', '秋': '金', '冬': '水' }
  return map[season] || '土'
}

function directionName(deg) {
  const d = parseFloat(deg) || 0
  const names = ['正北', '东北', '正东', '东南', '正南', '西南', '正西', '西北']
  return names[Math.round(d / 45) % 8]
}

// ====== 空间分析（工位/房间）======

/**
 * AI 期望返回 JSON:
 * {
 *   "overview": "空间综述",
 *   "analysis": "详细分析",
 *   "suggestions": [
 *     { "title": "建议标题", "detail": "详细说明", "priority": "高/中/低" }
 *   ],
 *   "musicRecommendations": [
 *     { "title": "曲名", "style": "风格", "reason": "推荐理由", "duration": "建议时长" }
 *   ]
 * }
 */
function generateWorkspaceFallback(workspace) {
  const dir = directionName(workspace.direction || '')
  const placeType = workspace.placeType || '办公室'
  const desc = workspace.placeDesc || placeType
  const hasPhoto = !!workspace.photoPath

  const adviceMap = {
    '办公室': { title: '聚焦秩序能量', detail: '在桌面左角放置一盆绿植，引入生机能量激活思维。保持屏幕后方视野开阔，让跃动能量自由流转。', priority: '高' },
    '家里': { title: '营造温馨承载场', detail: '客厅保持明亮通风，使用暖色调灯光增强承载能量，促进家庭和谐共振。', priority: '高' },
    '学校': { title: '优化学习聚焦区', detail: '书桌面向开阔方向，桌面保持整洁。使用蓝色或绿色文具引入流动与生机能量，助学习专注。', priority: '中' },
    '卧室': { title: '提升睡眠修复力', detail: '床头靠墙营造稳固承载，避免电子屏幕直射。使用柔和暖光，减少跃动能量干扰深度休息。', priority: '高' },
    '书房': { title: '激活创造灵感源', detail: '在阅读区放置水晶或水杯引入流动能量，使用自然光源强化生机能量。墙面可用淡雅色调。', priority: '中' }
  }

  const defaultSuggestion = { title: '优化空间能量流', detail: '保持空间整洁通透，避免杂物堆积阻碍能量流动。定期通风换气，引入新鲜的自然能量。', priority: '中' }
  const photoTip = hasPhoto ? null : { title: '补充空间照片', detail: '上传照片可获得更精准的微观视觉能量分析', priority: '高' }

  const suggestions = [adviceMap[placeType] || defaultSuggestion]
  if (photoTip) suggestions.push(photoTip)

  const overview = `您的${placeType}空间位于${dir || '未知方向'}方位${desc ? '（' + desc + '）' : ''}，${dir === '正南' ? '热情磁场充沛，正是展现自我的绝佳舞台' : dir === '正北' ? '智慧能量深流涌动，专注力满格' : dir === '正东' || dir === '东南' ? '生机蓬勃的能量场，灵感随时迸发' : dir === '正西' || dir === '西北' ? '秩序能量稳固，思维清晰如刀锋' : '整体能量均衡稳定，承载着无限可能'}。`

  const analysis = `宏观朝向：${dir || '未记录'}方位${dir === '正南' ? '为您带来充沛的热情与瞩目能量，利于人际沟通与事业展现' : dir === '正北' ? '带来深沉的智慧流动能量，利于专注沉淀与财富积累' : dir === '正东' || dir === '东南' ? '注入蓬勃的生机能量，助力新计划启动与创造力爆发' : dir === '正西' || dir === '西北' ? '赋予锐利的秩序能量，利于逻辑推演与高效决策' : '提供稳健的承载能量，利于资源整合与持续积累'}。\n\n微观桌面：${hasPhoto ? '已上传空间照片，可进行精确的物品能量映射分析。' : '尚未上传照片，建议补充后可获得桌面物品级别的详细能量解读。'}${workspace.placeType ? '\n\n空间类型「' + workspace.placeType + '」已确认，' + (adviceMap[workspace.placeType] ? adviceMap[workspace.placeType].detail : '建议根据空间特性优化布局。') : ''}`

  return {
    overview,
    analysis,
    suggestions,
    musicRecommendations: [
      { title: '静流·绝对专注', style: '羽音风格 / 竖琴与环境氛围水声', reason: '深沉流动的音律频率助您进入心流状态，适合' + placeType + '环境中的专注工作', duration: '30分钟' },
      { title: '晨光·生机律动', style: '角音风格 / 竹笛与轻快民谣吉他', reason: '轻快明亮的旋律唤醒空间的生机能量，为' + placeType + '注入灵感', duration: '20分钟' }
    ]
  }
}

// ====== 个人档案分析（八字/命理）======

/**
 * AI 期望返回 JSON:
 * {
 *   "overview": "个人综述",
 *   "analysis": "详细分析",
 *   "suggestions": [
 *     { "title": "建议标题", "detail": "详细说明", "priority": "高/中/低" }
 *   ],
 *   "musicRecommendations": [
 *     { "title": "曲名", "style": "风格", "reason": "推荐理由", "duration": "建议时长" }
 *   ]
 * }
 */
function generateProfileFallback(profile) {
  const season = seasonFromBirthday(profile.birthday)
  const element = seasonElement(season)
  const gender = profile.gender || ''
  const name = profile.name || '用户'
  const birthday = profile.birthday || '未知日期'

  const labelMap = { '木': '生机', '火': '热情', '金': '秩序', '水': '智慧', '土': '承载' }
  const elLabel = labelMap[element] || element

  // 综述
  var overviewParts = {
    '木': '天生携带蓬勃的创造力基因，今日正是灵感开花结果的绝佳时刻',
    '火': '自带温暖的光芒，今日的热情磁场将感染身边的每一个人',
    '金': '拥有锐利的秩序感与决断力，今日适合梳理规划、精准出击',
    '水': '深沉的智慧如静流涌动，今日的直觉力将为您指引方向',
    '土': '稳如大地的承载能量，今日的每一步都走得坚实有力'
  }
  var overview = name + '，您的核心能量属' + elLabel + '之' + element + '。' + season + '季出生的您，' + (overviewParts[element] || overviewParts['土']) + '。'

  // 元素描述
  var descMap = {
    '木': '充满创造力与成长潜能，天生具备开拓精神与领导气质，如同春日新芽般不断向上生长。',
    '火': '热情洋溢的感染力是您最大的天赋，在人群中自然散发光芒，擅长鼓舞他人、点燃团队的活力。',
    '金': '思维敏锐如刀锋，拥有出色的逻辑推演与决断能力，在复杂环境中能迅速理清脉络、制定清晰路径。',
    '水': '深邃的智慧力与直觉力是您的核心优势，善于洞察本质、在静谧中酝酿出非凡洞见。',
    '土': '稳重踏实的承载能量，是团队中最值得信赖的中坚力量，善于整合资源、持续推进直至成功。'
  }

  // 性格潜能
  var personalityMap = {
    '木': '您天生具备向上生长的蓬勃能量，对新事物充满好奇，擅长从零到一的创造。在团队中自然地扮演开拓者角色。',
    '火': '您天生携带内在光芒的热情能量，表达力与感染力出众。在人际沟通与创意展现方面拥有天然优势。',
    '金': '您天生具备清晰边界的秩序能量，擅长结构化思维与精准执行。在需要逻辑判断与决断力的场景中如鱼得水。',
    '水': '您天生具备深层连接的智慧能量，直觉敏锐、思维深邃。在需要洞察本质与创新思考的领域大放异彩。',
    '土': '您天生具备扎根大地的承载能量，耐心与韧性超群。在需要长期投入与资源整合的事务中稳操胜券。'
  }

  // 今日能量走向
  var isRising = season === '春' || season === '夏'
  var energyTrend = isRising ? '持续上扬' : '进入内敛沉淀期'
  var seasonAdvice = {
    '春': '适宜启动新计划、拓展人际网络，抓住灵感的火花',
    '夏': '保持热情的同时注意节奏感，午间小憩有助于能量续航',
    '秋': '适合梳理总结、精准规划，将之前的积累转化为可落地方案',
    '冬': '适合深度思考与内在沉淀，静待来年的生机勃发'
  }
  var genderNote = ''
  if (gender === '女') {
    genderNote = '阴柔之力让您的洞察更为细腻，善用这份天赋在细节中捕捉机遇。'
  } else if (gender === '男') {
    genderNote = '阳刚之力赋予您果敢的行动力，今日适合做出关键决策。'
  }

  var analysis = name + '出生于' + birthday + '，' + season + '季五行属' + element + '。' + (descMap[element] || '') + '\n\n'
    + '性格潜能：' + (personalityMap[element] || '') + '\n\n'
    + '今日能量走向：' + season + '季' + element + '能量' + energyTrend + '，' + (seasonAdvice[season] || '') + '。' + genderNote

  // 建议
  var detailMap1 = {
    '春': '多接触绿色植物与户外晨光，让生机能量充分滋养您的创造力',
    '夏': '保持水分摄入，穿戴蓝色系配饰引入流动能量，平衡热情的火焰',
    '秋': '整理桌面与日程，用秩序能量为年末冲刺做好铺垫',
    '冬': '早卧晚起，多用暖色光源包围自己，让承载能量守护内在的温暖'
  }
  var detailMap2 = {
    '木': '听一首竹笛曲，在轻快旋律中唤醒今日灵感',
    '火': '用几分钟轻快吉他曲点燃内在光芒，但记得适时静默片刻',
    '金': '清脆的金属打击乐能进一步锐化您的思维，助您今日决策如神',
    '水': '在案头放置一杯温水，深蓝色系小物可助您保持思绪清明',
    '土': '一杯温茶、片刻静坐，让大地的承载能量稳稳托住您的一天'
  }

  var suggestions = [
    { title: '顺应' + season + '季节律', detail: detailMap1[season] || detailMap1['春'], priority: '高' },
    { title: elLabel + '能量补给', detail: detailMap2[element] || detailMap2['土'], priority: '中' }
  ]

  // 音乐推荐
  var musicTitleMap = { '木': '生木之春', '火': '燃火之光', '金': '金石之声', '水': '流水之智', '土': '厚土之德' }
  var musicStyleMap = { '木': '角音', '火': '徵音', '金': '商音', '水': '羽音', '土': '宫音' }

  var musicRecommendations = [
    {
      title: '破晓-' + (musicTitleMap[element] || '厚土之德'),
      style: (musicStyleMap[element] || '宫音') + '风格 / 纯器乐',
      reason: '用' + elLabel + '频率的音乐为您今日注入专属能量，助您在关键时刻做出最佳选择',
      duration: '专注时循环播放'
    }
  ]

  return { overview: overview, analysis: analysis, suggestions: suggestions, musicRecommendations: musicRecommendations }
}

// ====== 综合运势（空间 + 个人）======

/**
 * AI 期望返回 JSON:
 * {
 *   "overallAssessment": "综合评估，2-3 句",
 *   "synergy": "空间与个人的五行生克关系分析",
 *   "spaceInsight": "基于个人命理的空间改善建议",
 *   "dailyAdvice": "今日综合建议",
 *   "musicRecommendations": [
 *     { "title": "曲名", "style": "风格", "reason": "综合推荐理由" }
 *   ]
 * }
 */
function generateFortuneFallback(profile, workspace) {
  const season = seasonFromBirthday(profile.birthday)
  const element = seasonElement(season)
  const dir = directionName(workspace.direction || '')
  const placeType = workspace.placeType || '工作空间'

  return {
    overallAssessment: `${profile.name || '用户'}所在${placeType}的${dir || '未知'}朝向与个人五行${element}${dir === '正南' && element === '火' ? '同属火，能量叠加，需注意平衡' : '形成互补，有利于全面发展'}。整体运势${season === '春' || season === '夏' ? '上升期' : '稳定期'}，适合${element === '木' ? '开拓创新' : element === '火' ? '积极社交' : element === '金' ? '梳理规划' : element === '水' ? '学习深造' : '稳扎稳打'}。`,
    synergy: `个人五行属${element}，${dir || '未知'}朝向空间${dir === '正南' && element === '火' ? '增强火气，能量充沛但需防过旺' : dir === '正北' && element === '水' ? '增强水气，智慧提升' : '与个人命理和谐相生'}。${placeType}空间作为${workspace.placeType === '办公室' || workspace.placeType === '学校' ? '工作学习' : '生活休息'}场所，${element === '木' ? '木克土，注意空间布局不要过于僵硬' : element === '火' ? '火生土，空间布局宜稳重平衡' : ''}`,
    spaceInsight: `建议在${dir || ''}方位${element === '木' ? '增加绿色植物' : element === '火' ? '使用暖色装饰' : element === '金' ? '放置金属摆件' : element === '水' ? '引入水元素（如小型喷泉）' : '使用陶器装饰'}以增强个人气场与空间的和谐。`,
    dailyAdvice: `今日${season}季${element}气当令，宜${season === '春' ? '早起活动，舒展筋骨' : season === '夏' ? '午休养心，避免暴晒' : season === '秋' ? '早卧早起，收敛心神' : '保暖防寒，静养为主'}。`,
    musicRecommendations: [
      { title: '五行调和', style: '编钟/古筝合奏', reason: '结合空间与个人五行的综合音乐疗愈' }
    ]
  }
}

module.exports = {
  generateWorkspaceFallback,
  generateProfileFallback,
  generateFortuneFallback
}

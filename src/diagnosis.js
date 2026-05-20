/**
 * 诊断引擎 — 关键字匹配 + 诊断文案库
 * 核心思路：多关键字加权匹配 + 随机因子，避免结果过于确定性
 */

// 诊断类型数据库
const DIAGNOSES = [
  {
    id: 'workplace_aphasia',
    name: '重度职场失语症',
    keywords: ['收到', '好的', '没问题', '辛苦了', '尽快', 'ok', 'OK', '了解', '明白', '可以', '行', '嗯嗯', '好嘞', '马上', '知道了'],
    desc: '你的灵魂已经变成了微信的自动回复机器人。每一次"收到"都在消耗你仅剩的人格碎片。灵魂萎缩指数 98%。',
    prescription: '处方：连续三天只用表情包回复一切消息。若症状未缓解，建议直接删除工作群。',
    danger: 92,
    stamps: ['准许发疯', '建议离职'],
  },
  {
    id: 'dopamine_addiction',
    name: '互联网多巴胺依赖晚期',
    keywords: ['救命', '绝了', '笑死', '离谱', 'yyds', '哈哈哈', '太离谱了', '真的假的', '啊啊啊', '我死了', '破防了', '泪目'],
    desc: '你的语言系统已退化至三叠纪，仅能靠高浓度情绪词维持生命体征。大脑皮层已被短视频彻底改造。',
    prescription: '处方：阅读一本超过200页的纸质书。每读完三页可刷一条短视频作为奖励。',
    danger: 78,
    stamps: ['脑子已废', '准许摆烂'],
  },
  {
    id: 'social_battery_dead',
    name: '社交电量耗尽综合征',
    keywords: ['改天', '下次', '在忙', '有空再说', '再约', '回头聊', '先这样', '我先忙', '下次一定', '有机会'],
    desc: '你的社交电池已经连续显示0%超过90天。每一次"改天"都是你灵魂深处发出的求救信号——"求求你别再约我了"。',
    prescription: '处方：合法地消失72小时。关闭所有社交App，告诉所有人你去了没有信号的地方。',
    danger: 65,
    stamps: ['准许消失', '社恐认证'],
  },
  {
    id: 'cyber_ox_horse',
    name: '赛博牛马过劳症',
    keywords: ['加班', '上线', '需求', '排期', 'deadline', 'ddl', '会议', '项目', '方案', '汇报', '甲方', '反馈', '修改', '紧急'],
    desc: '你的精神状态已经和你的工位融为一体。下班只是物理层面的离开，你的灵魂永远钉在了工作台上。',
    prescription: '处方：立即申请带薪发呆假。如被拒绝，建议在工位上摆一盆绿萝并对它倾诉。',
    danger: 95,
    stamps: ['带薪发疯', '准许摸鱼'],
  },
  {
    id: 'read_no_reply_ptsd',
    name: '已读不回创伤后遗症',
    keywords: ['已读', '不回', '在吗', '???', '？？？', '回复一下', '看到请回复', '怎么不说话', '人呢', '消息'],
    desc: '每一个"已读"都是一把精神匕首。你的信任系统已经彻底崩溃，现在看到蓝色双勾就会心率加速。',
    prescription: '处方：给自己发一条微信，然后故意不回。感受一下来自自己的已读不回，以毒攻毒。',
    danger: 72,
    stamps: ['准许已读', '勿扰认证'],
  },
  {
    id: 'mental_friction',
    name: '精神内耗晚期',
    keywords: ['累', '好累', '不想', '算了', '无所谓', '随便', '都行', '躺平', '摆烂', 'emo', '丧', '没意思', '无聊'],
    desc: '你的灵魂已经切换到省电模式。一切情绪反应已降至最低功耗。你不是不在乎——你是真的没有电了。',
    prescription: '处方：找一个角落蹲着发呆20分钟。不要玩手机，不要思考人生，就是纯粹地蹲着。',
    danger: 88,
    stamps: ['准许躺平', '摆烂许可'],
  },
  {
    id: 'meme_substitute',
    name: '互联网嘴替依赖症',
    keywords: ['真的会谢', '栓Q', '无语', '服了', '麻了', '破防', '我不理解', '大无语', '6', '针不戳', '蚌埠住了'],
    desc: '你已经丧失了独立组织语言的能力。没有网络热梗你甚至无法完成一次正常对话。你的词汇表就是微博热搜。',
    prescription: '处方：尝试用文言文和朋友聊天一整天。若对方拉黑你，说明治疗效果显著。',
    danger: 60,
    stamps: ['语言退化', '梗脑认证'],
  },
  {
    id: 'takeout_life_support',
    name: '外卖续命综合征',
    keywords: ['外卖', '点餐', '奶茶', '咖啡', '饿了', '吃什么', '美团', '饿了么', '下单', '加辣', '去冰', '配送'],
    desc: '你的胃已经和外卖平台绑定了灵魂契约。厨房只是一个放快递的房间。你的味觉记忆完全依赖评价区图片。',
    prescription: '处方：亲手煮一碗泡面。注意：加蛋算进阶操作，首次治疗不建议尝试。',
    danger: 55,
    stamps: ['外卖VIP', '准许点餐'],
  },
  {
    id: 'monday_phobia',
    name: '周一恐惧症',
    keywords: ['周一', '上班', '打卡', '迟到', '不想起', '闹钟', '早起', '通勤', '地铁', '挤', '堵车', '周末'],
    desc: '你的身体在周日晚上8点就开始分泌恐惧激素。周一早晨的闹钟铃声就是你的战场号角——但你选择装死。',
    prescription: '处方：把闹钟铃声换成老板的语音消息。恐惧足以让你弹射起床。',
    danger: 70,
    stamps: ['周一免疫', '准许迟到'],
  },
  {
    id: 'slacking_disorder',
    name: '摸鱼型人格障碍',
    keywords: ['摸鱼', '划水', '带薪', '厕所', '假装', '摸', '鱼', '偷偷', 'alt+tab', '老板来了', '切屏', '装忙'],
    desc: '你已经把摸鱼发展成了一门行为艺术。表面上你在开会记笔记，实际上你在写购物清单。你是赛博时代的卧底大师。',
    prescription: '处方：无需治疗。你的症状就是你的天赋。建议发展为核心竞争力。',
    danger: 42,
    stamps: ['摸鱼大师', '带薪认证'],
  },
  {
    id: 'info_hoarding',
    name: '焦虑性信息囤积症',
    keywords: ['收藏', '转发', '回头看', '先存着', 'mark', '干货', '学习', '教程', '分享', '先码', '马住'],
    desc: '你的收藏夹已经成为了一座信息坟场。每一篇"先收藏回头看"的文章都在那里安息，永远不会被打开。',
    prescription: '处方：打开你的收藏夹，随机删除50%的内容。反正你也不会看。',
    danger: 58,
    stamps: ['收藏即学', '囤积认证'],
  },
  {
    id: 'doomscrolling',
    name: '社交媒体游荡症',
    keywords: ['刷', '刷到', '推荐', '首页', '时间线', '热搜', '又刷', '停不下来', '怎么又', '一个小时'],
    desc: '你的拇指已经进化出了独立意识。它不受你大脑控制，会自动执行下拉刷新的动作。你醒着的时间有73%在刷手机。',
    prescription: '处方：把手机屏幕调成灰度模式。没有色彩的世界会让刷手机变得极其无聊。',
    danger: 80,
    stamps: ['刷屏认证', '拇指独立'],
  },
  {
    id: 'procrastination_terminal',
    name: '拖延症终末期',
    keywords: ['明天', '等会', '一会儿', '马上', '还有时间', '不急', '来得及', '待会', '晚点', '拖'],
    desc: '你的时间感知系统已经完全崩溃。在你的世界里，"马上"意味着未来三天内，"一会儿"约等于下个月。',
    prescription: '处方：在所有deadline前面加上"如果不做就会死"。人类的求生本能是唯一能战胜拖延的力量。',
    danger: 85,
    stamps: ['明天再说', '拖延晚期'],
  },
  {
    id: 'midnight_emo',
    name: '深夜 EMO 综合征',
    keywords: ['失眠', '睡不着', '半夜', '凌晨', '为什么', '人生', '意义', '孤独', '矫情', '想太多', '多想'],
    desc: '白天你是一个正常运转的社会机器，凌晨两点你变成了一个存在主义哲学家。你的emo周期和月亮同步。',
    prescription: '处方：失眠时打开高数课本。数学是已知最强的安眠药，无副作用，见效极快。',
    danger: 68,
    stamps: ['准许emo', '夜猫认证'],
  },
  {
    id: 'disconnect_anxiety',
    name: '赛博断联恐惧症',
    keywords: ['没网', '没电', '信号', '充电', 'wifi', '流量', '断网', '手机', '电量', '充电宝'],
    desc: '电量低于30%时你开始焦虑，低于10%时你进入战斗或逃跑模式。没有WiFi的地方对你来说是精神荒漠。',
    prescription: '处方：故意让手机关机一小时。注意：首次尝试可能出现手抖、幻听等戒断反应，属正常现象。',
    danger: 62,
    stamps: ['电量焦虑', '网瘾认证'],
  },
  {
    id: 'shopping_cart_syndrome',
    name: '购物车清空障碍',
    keywords: ['买', '下单', '优惠', '折扣', '种草', '拔草', '双十一', '满减', '凑单', '剁手', '快递', '到货'],
    desc: '你的购物车里有438件商品，总金额可以买下一辆二手车。你不是在购物——你是在用消费主义填补空虚。',
    prescription: '处方：把购物车截图发给你妈看。来自母亲的灵魂拷问是最有效的消费抑制剂。',
    danger: 50,
    stamps: ['剁手认证', '准许退货'],
  },
];

// 兜底诊断（无明显匹配时使用）
const FALLBACK_DIAGNOSES = [
  {
    id: 'surface_normal',
    name: '表面正常型深层危机',
    desc: '恭喜你，你的伪装技术已达到大师级别。所有人都觉得你很正常，但越正常的外表下往往藏着越深的精神裂缝。你是互联网世界里最危险的物种——一个看起来没事的人。',
    prescription: '处方：找一面镜子，对着它说三遍"我没事"。如果没有笑出来，你确实没事。如果笑了——建议认真看看这份报告。',
    danger: 77,
    stamps: ['看似正常', '深藏不露'],
  },
  {
    id: 'quantum_state',
    name: '量子叠加态精神状态',
    desc: '你的精神状态处于薛定谔模式：同时正常和不正常，在被观测的那一刻才会坍缩。你既emo又乐观，既想躺平又在卷，你是当代年轻人的终极矛盾体。',
    prescription: '处方：不要试图理解自己。量子态的美妙之处就在于——你永远测不准。接受混沌，拥抱矛盾。',
    danger: 66,
    stamps: ['量子态', '测不准'],
  },
  {
    id: 'digital_ghost',
    name: '数字幽灵型人格',
    desc: '你在互联网上几乎没有留下任何痕迹。你的存在感比404页面还低。你不是在上网——你是在灵魂出窍后在网线里游荡。',
    prescription: '处方：发一条朋友圈，内容随意。让世界知道你还活着。',
    danger: 45,
    stamps: ['幽灵认证', '404存在'],
  },
];

/**
 * 运行诊断 — 根据用户输入文本匹配最佳诊断
 * @param {string} input 用户输入的文本
 * @returns {object} 诊断结果
 */
export function runDiagnosis(input) {
  const text = input.toLowerCase().trim();
  if (!text) return pickRandom(FALLBACK_DIAGNOSES);

  // 计算每种诊断的匹配分数
  const scores = DIAGNOSES.map(d => {
    let score = 0;
    for (const kw of d.keywords) {
      if (text.includes(kw.toLowerCase())) {
        score += 1;
      }
    }
    return { diagnosis: d, score };
  });

  // 按分数降序排列
  scores.sort((a, b) => b.score - a.score);

  const best = scores[0];

  // 如果最高分太低（< 1），使用兜底诊断
  if (best.score < 1) {
    return formatResult(pickRandom(FALLBACK_DIAGNOSES));
  }

  // 如果前两名分数接近，随机因子决定选哪个（增加重玩性）
  if (scores.length > 1 && scores[1].score > 0 && best.score - scores[1].score <= 1) {
    const candidates = scores.filter(s => s.score >= best.score - 1 && s.score > 0);
    return formatResult(pickRandom(candidates).diagnosis);
  }

  return formatResult(best.diagnosis);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatResult(d) {
  const stamp = d.stamps ? pickRandom(d.stamps) : '准许发疯';
  return {
    id: d.id,
    name: d.name,
    desc: d.desc,
    prescription: d.prescription,
    danger: d.danger,
    stamp,
    // 生成随机病历号
    caseId: `CPC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 99999)).padStart(5, '0')}`,
  };
}

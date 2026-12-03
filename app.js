/* ============================================================================
   关系诊断 · 前端逻辑
   1. 密码门禁        2. 答题（可回退/修改）
   3. 计分与分型      4. 结果渲染（雷达图 / 维度 / 解读）
   5. 长图生成（Canvas 重绘）  6. 分享链接
   ========================================================================== */
'use strict';

/* ---------------------------------- 数据 ---------------------------------- */

const DIMS = [
  {
    key: 'invest', name: '主动投注', axis: true,
    read: {
      high: '你习惯先伸手，关系里多数第一步是你迈的。',
      mid: '你会主动，但要看到对方也在动。',
      low: '你很少先开口，怕打扰，也怕被拒。'
    }
  },
  {
    key: 'boundary', name: '边界守护',
    read: {
      high: '你知道自己要什么、不要什么，也说得出口。',
      mid: '你能守住大部分边界，遇到强势的人会让步。',
      low: '你容易为了不让人失望而委屈自己。'
    }
  },
  {
    key: 'emotion', name: '情绪承接',
    read: {
      high: '你能读出对方没说出口的那部分。',
      mid: '你能接住明显的情绪，细微处容易错过。',
      low: '你更擅长解决问题，不太擅长陪着难受。'
    }
  },
  {
    key: 'repair', name: '冲突修复',
    read: {
      high: '你不怕冲突，因为你相信能修好。',
      mid: '你会修，但要等情绪过去。',
      low: '你倾向避开冲突，很多话最后没说出来。'
    }
  },
  {
    key: 'expect', name: '期待校准',
    read: {
      high: '你接受对方是另一个人，不是你的延伸。',
      mid: '你大体能接受，但某些点上还是会失望。',
      low: '你付出时会记着，也会等一个等不到的回报。'
    }
  },
  {
    key: 'safety', name: '安全底色',
    read: {
      high: '对方一时的冷淡，不会动摇你对关系的判断。',
      mid: '你偶尔会不安，但能自己缓过来。',
      low: '一点风吹草动，你就会往最坏处想。'
    }
  }
];

/* 30 题：维度顺序同原方案，rev = 反向题 */
const QUESTIONS = [
  { d: 'invest', rev: false, text: '想见一个人时，通常是你先开口约' },
  { d: 'invest', rev: false, text: '关系里的小事（记生日、找话题、安排见面），多半是你在做' },
  { d: 'invest', rev: false, text: '你会主动说出“我最近有点想你”这类话' },
  { d: 'invest', rev: true, text: '连续两次被拒，你就不太会再主动了' },
  { d: 'invest', rev: false, text: '你会为了对方的节奏，调整自己原本的安排' },

  { d: 'boundary', rev: true, text: '别人请你帮忙时，即使不方便，你也很难说“不”' },
  { d: 'boundary', rev: false, text: '你能直接告诉对方“这件事我不想聊”' },
  { d: 'boundary', rev: true, text: '怕对方不高兴，你会把自己的意见压下去' },
  { d: 'boundary', rev: false, text: '关系再亲密，你也需要一段完全属于自己的时间' },
  { d: 'boundary', rev: false, text: '对方追问你的行程或翻你手机，你会明确表达不舒服' },

  { d: 'emotion', rev: false, text: '对方情绪不好时，你通常能感觉到，即使 TA 没说' },
  { d: 'emotion', rev: true, text: '你更容易给出建议，而不是先接住对方的情绪' },
  { d: 'emotion', rev: false, text: '你会主动问一句“你今天是不是不太对”' },
  { d: 'emotion', rev: false, text: '你自己难受的时候，会让对方知道你难受' },
  { d: 'emotion', rev: true, text: '对方哭或发火时，你会不知所措，想赶紧结束这个场面' },

  { d: 'repair', rev: false, text: '吵完架，你会主动找机会把话说开' },
  { d: 'repair', rev: true, text: '生气时你会冷战，等对方先低头' },
  { d: 'repair', rev: false, text: '你能在冲突中说“刚才那句话我说重了”' },
  { d: 'repair', rev: true, text: '争执时你会把以前的事翻出来一起算' },
  { d: 'repair', rev: false, text: '你能分清“这件事我不满意”和“你这个人不行”' },

  { d: 'expect', rev: true, text: '付出之后，你会留意对方有没有同等地回报', anchor: 'agree' },
  { d: 'expect', rev: false, text: '你能接受对方有些事就是不擅长、也改不了', anchor: 'agree' },
  { d: 'expect', rev: true, text: '你心里有一本账，记得谁欠谁多少', anchor: 'agree' },
  { d: 'expect', rev: false, text: '对方没按你期待的方式回应，你能调整期待，而不是反复失望', anchor: 'agree' },
  { d: 'expect', rev: false, text: '对方的好意即使不合你意，你也能接住', anchor: 'agree' },

  { d: 'safety', rev: true, text: '对方回消息慢，你会忍不住反复看手机' },
  { d: 'safety', rev: true, text: '对方语气一变，你会先想“是不是我做错了”' },
  { d: 'safety', rev: false, text: '一个人待着的时候，你也能安顿好自己的情绪' },
  { d: 'safety', rev: false, text: '关系里出现不确定，你会直接问，而不是自己猜' },
  { d: 'safety', rev: false, text: '对方暂时没空理你，你不会觉得这段关系出了问题', anchor: 'agree' }
];

const ANCHOR_FREQ = ['从不', '很少', '有时', '经常', '几乎总是'];
const ANCHOR_AGREE = ['完全不像我', '不太像', '一半一半', '比较像', '非常像我'];

/* 展示顺序：按轮次交错，避免连续 5 题同维度造成作答惯性 */
const ORDER = (() => {
  const out = [];
  for (let round = 0; round < 5; round++) {
    for (let d = 0; d < 6; d++) out.push(d * 5 + round);
  }
  return out;
})();

const TARGETS = {
  partner: { name: '伴侣', desc: '恋人 / 配偶' },
  parent: { name: '父母', desc: '原生家庭' },
  friend: { name: '挚友', desc: '最亲近的朋友' },
  work: { name: '同事', desc: '职场关系' }
};

/* 八种类型：文案来自《关系诊断测试_完整方案》 */
const TYPES = {
  steady: {
    name: '定海型', sub: '你在，关系就稳',
    line: '你不是最热烈的那种人，但你是让人放心的那种人。',
    good: '你能接住对方的情绪，也不会把自己弄丢。吵架之后你会主动把话说开，因为你知道话说开了关系才走得下去。你不记账，也不太需要对方反复证明什么。',
    risk: '稳，是有代价的。你太能扛，别人就默认你不需要被照顾。你的需求常常要等到“实在受不了”那天才被看见，而那天通常已经太晚。',
    theory: '安全型依恋 + 较高自我分化。你能在亲密中保持自我，也能在冲突后修复，这是关系质量最强的两个预测因子。',
    advice: [
      '把需求说出来，别等对方猜。稳不代表不用被照顾。',
      '允许自己偶尔不稳。你可以在某一天说“我今天不想撑”。',
      '定期做一次关系复盘，别让“还行”掩盖了慢慢积累的小裂缝。'
    ],
    share: '测出来是定海型。原来我一直以为自己是没脾气，其实是我比较会修。'
  },
  swing: {
    name: '摇摆型', sub: '靠得越近，越乱',
    line: '你不是不想好好谈，你是靠近就怕，走远又舍不得。',
    good: '你对关系的变化极其敏锐，对方一个眼神不对你就能察觉。这种感受力让你在别人需要的时候，往往是第一个到的人。',
    risk: '你的靠近和撤退都发生在同一分钟。想靠近时很猛，一感到不安全就立刻抽身，抽身之后又后悔。对方接收到的不是“你在乎”，而是“你反复无常”。',
    theory: '恐惧-回避型依恋（高焦虑 + 高回避）。既渴望亲密又恐惧受伤，两套系统同时启动，于是行为表现为忽冷忽热。',
    advice: [
      '情绪最高的时候不做任何决定，尤其不说“我们算了吧”。',
      '把“我要离开”换成“我现在需要半个小时”——同样退开，但不留伤口。',
      '和一个固定的人建立修复仪式：不管吵成什么样，24 小时内必须有一次对话。'
    ],
    share: '摇摆型。难怪我每次都是先推开，再后悔。'
  },
  anchor: {
    name: '托底型', sub: '所有人都在你这儿落地',
    line: '你是那个永远在照顾别人的人，但没人问过你累不累。',
    good: '你能同时照顾到好几个人的情绪，记得每个人的忌口和难处。你在的关系，别人会觉得安全。',
    risk: '你的“我很好”是一种自动化反应。你把别人的需要排在自己前面，久了会吸引来习惯索取的人。而委屈不会消失，它会攒着，攒到某天为一双没洗的碗彻底爆发。',
    theory: '家庭系统中的过度功能（over-functioning）+ 较低自我分化。你通过照顾他人来确认自己的价值，于是很难允许自己是被照顾的那个。',
    advice: [
      '先答应自己，再答应别人。顺序反了，关系一定会失衡。',
      '每天练一句“这次我不太方便”，从最安全的关系开始练。',
      '把照顾别人的精力挪 30% 回来。不是自私，是让你的供给能持续。'
    ],
    share: '托底型。原来“我很好”这三个字，是我最常说也最假的一句。'
  },
  pursue: {
    name: '追索型', sub: '一冷落就想加码',
    line: 'TA 越往后退，你越想确认“我们还好吗”。',
    good: '你在乎得真、投入得深。关系里有你，就不会冷场，也不会没人管。',
    risk: '你把对方的“慢”读成“不爱”，把“累”读成“变心”。于是发第二条、第三条，追问、试探、说反话。你想要的是一句“我在”，收到的却是对方更远的距离。',
    theory: '焦虑型依恋 + 抗议行为（protest behavior）。被忽视时通过加码联系、制造冲突来重新获得关注，短期有效，长期消耗。',
    advice: [
      '想发第二条之前，先等 30 分钟。多数时候 30 分钟后你就不想发了。',
      '把“你为什么不回我”换成“我刚有点慌，不是怪你”。前者要一个罪名，后者要一个拥抱。',
      '建立三件与对方无关的稳定小事（运动、朋友、手上的活儿），让你的安全感不只挂在一个人的回复速度上。'
    ],
    share: '追索型。我不是作，我是一安静下来就觉得要被丢下。'
  },
  ledger: {
    name: '记账型', sub: '付出都记得，回报都算得清',
    line: '你不是计较，你是怕自己白付出。',
    good: '你的公平感很强，边界清楚，不容易被占便宜。你不会糊里糊涂地付出，也不会糊里糊涂地被消耗。',
    risk: '你心里有一本账，嘴上不说，但会记得。等到某天你说出“我为你做了这么多”，对方的第一反应不是愧疚，而是“原来你一直在算”。关系一旦变成结算，亲密就结束了。',
    theory: '社会交换理论 + 公平敏感（equity sensitivity）。对投入产出比高度敏感的人，在失衡时更容易产生怨恨。',
    advice: [
      '分清“我愿意”和“我期待回报”。愿意就做，期待就说，别说“不用”再等对方自觉。',
      '把账说出来，而不是记着。记账最伤人的地方不是算，是悄悄算。',
      '允许一部分付出没有回音。这不是亏，是关系的余量。'
    ],
    share: '记账型。我以为我在讲公平，其实我在等一句谢谢。'
  },
  ebb: {
    name: '退潮型', sub: '不对劲就先撤',
    line: '你不是不在乎，你只是习惯了先保护自己。',
    good: '你独立、不纠缠、止损快。别人还在泥里打滚的时候，你已经把自己捞出来了。',
    risk: '你的撤退太快，快到问题还没被说清。对方常常不知道发生了什么，只知道你突然就冷了。于是同一类关系，你会反复经历，因为每次都是在同一个地方离场。',
    theory: '回避型依恋 + 情绪隔离。用降低需求、拉开距离来回避被拒绝的风险，代价是亲密感始终无法建立。',
    advice: [
      '撤退前留一句话：“我需要想想，明天再说。”同样是退，但不留悬案。',
      '练习在关系里说一次“我需要你”。对你来说这比吵架难，但它是最有效的破局。',
      '分清“我不需要”和“我不敢要”。前者是选择，后者是防御。'
    ],
    share: '退潮型。我删好友的速度，比我难过的速度快。'
  },
  clear: {
    name: '清醒型', sub: '一个人也很好，但很难让人进来',
    line: '你把自己照顾得很好，好到别人找不到位置。',
    good: '你边界清晰、情绪稳定、不消耗别人。跟你相处很轻松，因为你从不制造麻烦。',
    risk: '你也从不制造连接。你太会自己搞定，别人就真的不来帮你了。孤独不会在白天出现，它一般在深夜、在生病、在节假日出现。',
    theory: '高自我分化 + 较低依恋需求（dismissing 倾向）。独立是能力，但过度独立会变成一种拒绝被爱的姿势。',
    advice: [
      '主动暴露一个小脆弱。不用是大事，“我今天有点累”就够了。',
      '允许别人帮你一次，并且不纠正 TA 的方式。',
      '把“我能行”偶尔换成“你帮我看看”。让人进来，是关系里最难也最值钱的一步。'
    ],
    share: '清醒型。我不是不需要人，我是太会自己搞定。'
  },
  mend: {
    name: '磨合型', sub: '不是最好，但一直在修',
    line: '你的关系不完美，但你有一样很贵的东西——愿意改。',
    good: '你会反思，也听得进话。关系里出问题时，你不是找谁的错，而是想“下次怎么不一样”。这种可塑性，比任何天生合拍都稀缺。',
    risk: '你容易把“我再努力一点”当成万能解，于是在一段本来就不合适的关系里耗很久。磨合和消耗的区别，你有时候分不清。',
    theory: '内隐关系信念（Knee, 1998）中的成长型信念——相信关系是可以经营的。这类人冲突后恢复更快，但也更容易过度投入。',
    advice: [
      '给自己设一个“努力的上限”：同一件事修三次还不行，就不是方法问题，是人的问题。',
      '每季度做一次关系复盘：这三个月，我是变轻松了还是变累了。',
      '分清“能改的”和“不该忍的”。前者靠沟通，后者靠离开。'
    ],
    share: '磨合型。我不是天生会谈关系，我只是一直在学。'
  }
};

/* --------------------------------- 状态 --------------------------------- */

const state = {
  token: sessionStorage.getItem('gx_token') || '',
  remaining: Number(sessionStorage.getItem('gx_remaining') || -1),
  target: 'partner',
  answers: new Array(30).fill(null),
  idx: 0,
  shared: false,
  result: null
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function show(id) {
  $$('.screen').forEach((el) => el.classList.toggle('is-active', el.id === id));
  window.scrollTo(0, 0);
  if (id === 'screen-intro') updateIntro();
  document.title = id === 'screen-result'
    ? (state.result ? `${state.result.type.name} · 关系诊断` : '关系诊断')
    : '关系诊断 · 你在亲密关系里的默认设置';
}

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function openModal(id) { $('#' + id).hidden = false; document.body.style.overflow = 'hidden'; }
function closeModal(id) { $('#' + id).hidden = true; document.body.style.overflow = ''; }

$$('[data-close]').forEach((el) => el.addEventListener('click', () => {
  const id = el.dataset.close;
  closeModal(id);
  if (id === 'modal-note' && noteResolve) { noteResolve(false); noteResolve = null; }
}));

/* 通用确认框 */
let noteResolve = null;
function note(title, text, okText = '好', cancelText = '取消') {
  $('#note-title').textContent = title;
  $('#note-text').textContent = text;
  const ok = $('#note-ok');
  const cancel = $('#note-cancel');
  ok.textContent = okText;
  cancel.textContent = cancelText;
  cancel.style.display = cancelText ? '' : 'none';
  openModal('modal-note');
  return new Promise((resolve) => { noteResolve = resolve; });
}
$('#note-ok').addEventListener('click', () => { closeModal('modal-note'); noteResolve && noteResolve(true); noteResolve = null; });
$('#note-cancel').addEventListener('click', () => { closeModal('modal-note'); noteResolve && noteResolve(false); noteResolve = null; });

/* -------------------------------- 密码门禁 -------------------------------- */

const gateForm = $('#gate-form');
const gateErr = $('#gate-err');
const gateBtn = $('#gate-submit');

gateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = $('#pw').value.trim();
  if (!password) { gateErr.textContent = '请输入密码'; gateErr.classList.remove('is-ok'); return; }

  gateBtn.disabled = true;
  gateBtn.textContent = '验证中';
  gateErr.textContent = '';
  gateErr.classList.remove('is-ok');

  try {
    /* 线上走 Supabase RPC，本机走 Node 服务，由 api.js 统一分发 */
    const data = await API.verifyPassword(password);

    if (data.ok) {
      state.token = data.token;
      state.remaining = data.remaining;
      sessionStorage.setItem('gx_token', data.token);
      sessionStorage.setItem('gx_remaining', String(data.remaining));
      gateErr.classList.add('is-ok');
      gateErr.textContent = `验证通过，本密码还可使用 ${data.remaining} 次`;
      $('#pw').blur();
      $('#session-hint').textContent = data.remaining > 0
        ? `当前密码剩余 ${data.remaining} 次使用机会`
        : '当前密码的 3 次机会已用完';

      /* 分享链接进入：验证通过后直接打开那份结果，不进说明页 */
      setTimeout(() => { show('screen-intro'); gateErr.textContent = ''; }, 520);
    } else if (data.code === 'EXHAUSTED') {
      gateErr.innerHTML = `该密码的 ${data.maxUses} 次使用机会已用完。<br>请联系客服获取新的访问密码。`;
    } else if (data.code === 'RATE_LIMIT') {
      gateErr.textContent = '尝试次数过多，请 10 分钟后再试';
    } else {
      gateErr.textContent = data.message || '密码不正确，请检查后重试';
    }
  } catch (err) {
    gateErr.textContent = '网络异常，请稍后重试';
  } finally {
    gateBtn.disabled = false;
    gateBtn.textContent = '进入';
  }
});

/* --------------------------------- 选对象 --------------------------------- */

$('#target-grid').addEventListener('click', (e) => {
  const btn = e.target.closest('.target');
  if (!btn) return;
  $$('.target').forEach((b) => b.setAttribute('aria-checked', String(b === btn)));
  state.target = btn.dataset.target;
});

$('#start-btn').addEventListener('click', () => {
  const answered = state.answers.filter((a) => a !== null).length;
  if (answered === 30) { submitAll(); return; }

  state.result = null;
  state.shared = false;
  sessionStorage.removeItem('gx_result');

  if (answered === 0) {
    state.idx = 0;
  } else {
    const firstEmpty = state.answers.findIndex((a) => a === null);
    state.idx = ORDER.indexOf(firstEmpty);
  }
  show('screen-quiz');
  renderQuestion();
});

$('#restart-link').addEventListener('click', async () => {
  const ok = await note('清空答案？', '已经填的答案会全部清空，从第 1 题重新开始。', '清空', '取消');
  if (!ok) return;
  state.answers = new Array(30).fill(null);
  state.idx = 0;
  startQuiz();
});

function updateIntro() {
  const answered = state.answers.filter((a) => a !== null).length;
  $('#start-btn').textContent = answered === 30 ? '查看上次结果' : answered > 0 ? `继续答题（已答 ${answered}/30）` : '开始测评';
  $('#restart-link').hidden = answered === 0;
}

function startQuiz() {
  state.result = null;
  state.shared = false;
  sessionStorage.removeItem('gx_result');
  show('screen-quiz');
  renderQuestion();
}

/* --------------------------------- 答题 --------------------------------- */

const optionsEl = $('#options');
const nextBtn = $('#next-btn');
const prevBtn = $('#prev-btn');
let advanceTimer = null;

function renderQuestion() {
  const qid = ORDER[state.idx];
  const q = QUESTIONS[qid];
  const chosen = state.answers[qid];

  $('#q-cur').textContent = String(state.idx + 1).padStart(2, '0');
  $('#q-index').textContent = `第 ${state.idx + 1} 题`;
  $('#q-text').textContent = q.text;
  $('#progress-fill').style.width = `${((state.idx + 1) / 30) * 100}%`;

  const labels = q.anchor === 'agree' ? ANCHOR_AGREE : ANCHOR_FREQ;
  optionsEl.innerHTML = labels.map((label, i) => `
    <button type="button" class="opt" role="radio" data-v="${i + 1}"
      aria-checked="${chosen === i + 1}" tabindex="${chosen === null ? (i === 0 ? 0 : -1) : (chosen === i + 1 ? 0 : -1)}">
      <span class="radio" aria-hidden="true"></span>
      <span class="lbl">${label}</span>
    </button>`).join('');

  prevBtn.disabled = state.idx === 0;
  const isLast = state.idx === 29;
  nextBtn.hidden = !isLast;
  nextBtn.disabled = chosen === null;
  $('#q-hint').textContent = isLast
    ? '这是最后一题，选完点右下角“看结果”'
    : (chosen === null ? '选一个最接近的，会自动进入下一题' : '已选择，可随时返回修改');

  window.scrollTo({ top: 0 });
}

optionsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.opt');
  if (!btn) return;
  const qid = ORDER[state.idx];
  state.answers[qid] = Number(btn.dataset.v);
  $$('.opt', optionsEl).forEach((b) => {
    const on = b === btn;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  nextBtn.disabled = false;
  $('#q-hint').textContent = '已选择，可随时返回修改';

  const isLast = state.idx === 29;
  if (!isLast) {
    clearTimeout(advanceTimer);
    advanceTimer = setTimeout(() => { state.idx += 1; renderQuestion(); }, 230);
  }
});

prevBtn.addEventListener('click', () => {
  clearTimeout(advanceTimer);
  if (state.idx > 0) { state.idx -= 1; renderQuestion(); }
});

nextBtn.addEventListener('click', submitAll);

/* 键盘：1-5 选择，左右箭头翻页 */
document.addEventListener('keydown', (e) => {
  if (!$('#screen-quiz').classList.contains('is-active') || !$('#sheet').hidden) return;
  if (['1', '2', '3', '4', '5'].includes(e.key)) {
    const btn = optionsEl.querySelector(`.opt[data-v="${e.key}"]`);
    btn && btn.click();
  }
  if (e.key === 'ArrowLeft' && state.idx > 0) { state.idx -= 1; renderQuestion(); }
});

/* 退出 */
$('#quit-btn').addEventListener('click', () => {
  note('退出答题？', '已填的答案会保留，下次可以接着答。', '退出', '继续答题').then((ok) => {
    if (ok) show('screen-intro');
  });
});

/* 答题卡 */
const sheet = $('#sheet');
$('#jump-btn').addEventListener('click', () => {
  clearTimeout(advanceTimer);
  renderSheet();
  sheet.hidden = false;
  document.body.style.overflow = 'hidden';
});
$('#sheet-close').addEventListener('click', () => { sheet.hidden = true; document.body.style.overflow = ''; });

function renderSheet() {
  const done = state.answers.filter((a) => a !== null).length;
  $('#sheet-done').textContent = done;
  $('#sheet-grid').innerHTML = ORDER.map((qid, i) => {
    const cls = ['sheet-cell'];
    if (state.answers[qid] !== null) cls.push('done');
    if (i === state.idx) cls.push('now');
    return `<button type="button" class="${cls.join(' ')}" data-i="${i}">${i + 1}</button>`;
  }).join('');
}

$('#sheet-grid').addEventListener('click', (e) => {
  const btn = e.target.closest('.sheet-cell');
  if (!btn) return;
  clearTimeout(advanceTimer);
  state.idx = Number(btn.dataset.i);
  sheet.hidden = true;
  document.body.style.overflow = '';
  renderQuestion();
});

$('#sheet-submit').addEventListener('click', () => {
  sheet.hidden = true;
  document.body.style.overflow = '';
  submitAll();
});

/* --------------------------------- 计分 --------------------------------- */

function calc(answers) {
  const dims = {};
  DIMS.forEach((d) => { dims[d.key] = { sum: 0, count: 0 }; });

  QUESTIONS.forEach((q, i) => {
    const raw = answers[i];
    const v = q.rev ? 6 - raw : raw;
    dims[q.d].sum += v;
    dims[q.d].count += 1;
  });

  const score = {};
  DIMS.forEach((d) => {
    score[d.key] = Math.round(((dims[d.key].sum - 5) / 20) * 100);
  });

  /* 质检：作答矛盾（正向题均值 < 反向题均值）与维度内离散过大 */
  const flags = {};
  DIMS.forEach((d) => {
    const qs = QUESTIONS.map((q, i) => ({ q, i })).filter((x) => x.q.d === d.key);
    const pos = qs.filter((x) => !x.q.rev).map((x) => answers[x.i]);
    const neg = qs.filter((x) => x.q.rev).map((x) => answers[x.i]);
    const mean = (arr) => arr.reduce((a, b) => a + b, 0) / (arr.length || 1);
    const all = qs.map((x) => answers[x.i]);
    const m = mean(all);
    const sd = Math.sqrt(mean(all.map((v) => (v - m) ** 2)));
    const conflict = neg.length && pos.length && mean(neg) > mean(pos) + 0.5;
    flags[d.key] = { conflict, unstable: sd > 1.6 };
  });

  const typeKey = pickType(score);
  const resilience = Math.round(
    0.30 * score.repair + 0.20 * score.boundary + 0.20 * score.safety +
    0.15 * score.expect + 0.15 * score.emotion
  );

  const strengths = [];
  if (score.emotion >= 70) strengths.push({ k: '稳定供给', v: score.emotion });
  if (score.repair >= 70) strengths.push({ k: '修复力强', v: score.repair });
  if (score.boundary >= 70) strengths.push({ k: '边界清晰', v: score.boundary });
  if (score.expect >= 70) strengths.push({ k: '现实期待', v: score.expect });
  if (score.invest >= 70 && score.safety >= 60) strengths.push({ k: '主动不纠缠', v: score.invest });
  if (score.safety >= 70 && score.emotion >= 60) strengths.push({ k: '情绪自足', v: score.safety });
  strengths.sort((a, b) => b.v - a.v);
  const topStrengths = strengths.slice(0, 2).map((s) => s.k);

  const risks = [];
  if (score.boundary < 40 && score.invest > 65) risks.push('边界透支');
  if (score.repair < 40) risks.push('修复缺位');
  if (score.expect < 40) risks.push('期待错位');
  if (score.safety < 40) risks.push('自我安抚缺失');
  if (score.emotion < 40) risks.push('情绪盲区');
  if (score.invest > 70 && score.safety < 50 && score.expect < 50) risks.push('单向投入');

  const maxKey = DIMS.reduce((a, b) => (score[a.key] >= score[b.key] ? a : b)).key;
  const minKey = DIMS.reduce((a, b) => (score[a.key] <= score[b.key] ? a : b)).key;

  return {
    score, flags, typeKey, resilience,
    strengths: topStrengths, risks: risks.slice(0, 2),
    maxKey, minKey,
    target: state.target
  };
}

/* 八种类型的“原型画像”，用于最近邻分型。
   为什么不用阈值规则树：实测在真实作答分布下，原规则树有 6-9 成落到默认型，
   结果页会千人一面。改为与八个原型算加权距离、取最近的一类，
   既保留可解释性（每个原型都有明确的高低组合），又能拉开区分度。
   权重：修复与安全最能预测关系质量，权重最高；主动投注是风格轴，权重最低。 */
const ARCHETYPES = {
  steady:  { invest: 55, boundary: 78, emotion: 78, repair: 80, expect: 78, safety: 82 },
  swing:   { invest: 62, boundary: 48, emotion: 72, repair: 38, expect: 45, safety: 26 },
  anchor:  { invest: 82, boundary: 30, emotion: 76, repair: 58, expect: 38, safety: 48 },
  pursue:  { invest: 84, boundary: 42, emotion: 62, repair: 40, expect: 48, safety: 30 },
  ledger:  { invest: 58, boundary: 58, emotion: 48, repair: 52, expect: 28, safety: 52 },
  ebb:     { invest: 30, boundary: 62, emotion: 38, repair: 32, expect: 55, safety: 62 },
  clear:   { invest: 34, boundary: 78, emotion: 52, repair: 58, expect: 62, safety: 68 },
  mend:    { invest: 56, boundary: 52, emotion: 58, repair: 54, expect: 52, safety: 48 }
};
const TYPE_WEIGHT = { invest: 0.6, boundary: 1, emotion: 1, repair: 1.2, expect: 1, safety: 1.2 };

function pickType(s) {
  let bestKey = 'mend';
  let bestDist = Infinity;
  Object.keys(ARCHETYPES).forEach((key) => {
    const p = ARCHETYPES[key];
    let d = 0;
    Object.keys(TYPE_WEIGHT).forEach((dim) => {
      d += TYPE_WEIGHT[dim] * Math.pow(s[dim] - p[dim], 2);
    });
    if (d < bestDist) { bestDist = d; bestKey = key; }
  });
  return bestKey;
}

function levelOf(v) {
  if (v >= 80) return { name: '稳', desc: '这段关系里，你大部分时候是放松的。' };
  if (v >= 60) return { name: '良好', desc: '整体能运转，个别地方还在磨损。' };
  if (v >= 40) return { name: '有磨损', desc: '有些模式正在悄悄消耗你。' };
  return { name: '高消耗', desc: '现在这段关系，成本已经高于滋养。' };
}

function submitAll() {
  const firstEmpty = state.answers.findIndex((a) => a === null);
  if (firstEmpty !== -1) {
    const i = ORDER.indexOf(firstEmpty);
    state.idx = i;
    renderQuestion();
    toast(`还有 ${state.answers.filter((a) => a === null).length} 题没答`);
    return;
  }

  if (new Set(state.answers).size === 1) {
    note('答案过于一致', '30 道题全部选了同一个选项，这样的结果没有参考价值。请按真实情况重新作答。', '重新作答', '').then(() => {
      state.answers = new Array(30).fill(null);
      state.idx = 0;
      renderQuestion();
    });
    return;
  }

  const r = calc(state.answers);
  r.type = TYPES[r.typeKey];
  state.result = r;
  sessionStorage.setItem('gx_result', JSON.stringify({ answers: state.answers, target: state.target }));

  renderResult();
  show('screen-result');
}

/* -------------------------------- 结果渲染 -------------------------------- */

const fmt = (n) => String(n);

function radarSVG(score) {
  const cx = 178, cy = 158, R = 96, LR = 120;
  const angles = DIMS.map((_, i) => ((-90 + i * 60) * Math.PI) / 180);
  const pt = (i, r) => [cx + Math.cos(angles[i]) * r, cy + Math.sin(angles[i]) * r];
  const poly = (r) => DIMS.map((_, i) => pt(i, r).map((n) => n.toFixed(1)).join(',')).join(' ');

  const maxKey = DIMS.reduce((a, b) => (score[a.key] >= score[b.key] ? a : b)).key;
  const minKey = DIMS.reduce((a, b) => (score[a.key] <= score[b.key] ? a : b)).key;

  let g = '';
  [20, 40, 60, 80, 100].forEach((v) => {
    g += `<polygon points="${poly((R * v) / 100)}" fill="none" stroke="${v === 100 ? '#D8D2C6' : '#E7E2D8'}" stroke-width="1"/>`;
  });
  /* 60 分健康线：整个报告最值得截图的一处 */
  g += `<polygon points="${poly((R * 60) / 100)}" fill="none" stroke="${'#B0A695'}" stroke-width="1" stroke-dasharray="3 3"/>`;

  DIMS.forEach((d, i) => {
    const p = pt(i, R);
    g += `<line x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="#E7E2D8" stroke-width="1"/>`;
  });

  const points = DIMS.map((d, i) => pt(i, (R * score[d.key]) / 100).map((n) => n.toFixed(1)).join(',')).join(' ');
  g += `<polygon points="${points}" fill="rgba(47,93,80,0.15)" stroke="#2F5D50" stroke-width="1.6" stroke-linejoin="round"/>`;

  DIMS.forEach((d, i) => {
    const p = pt(i, (R * score[d.key]) / 100);
    const isMin = d.key === minKey;
    g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${isMin ? 3.2 : 2.6}" fill="${isMin ? '#C4704F' : '#2F5D50'}"/>`;
  });

  DIMS.forEach((d, i) => {
    const p = pt(i, LR);
    const c = Math.cos(angles[i]);
    const anchor = c > 0.15 ? 'start' : c < -0.15 ? 'end' : 'middle';
    const isMax = d.key === maxKey, isMin = d.key === minKey;
    const label = (isMax || isMin) ? `${d.name} ${score[d.key]}` : d.name;
    const color = isMax ? '#2F5D50' : isMin ? '#C4704F' : '#57544D';
    const weight = (isMax || isMin) ? 600 : 400;
    const dy = i === 0 ? -4 : i === 3 ? 12 : 4;
    g += `<text x="${p[0].toFixed(1)}" y="${(p[1] + dy).toFixed(1)}" text-anchor="${anchor}" font-size="10.5" font-weight="${weight}" fill="${color}" letter-spacing="0.3">${label}</text>`;
  });

  return `<svg viewBox="0 0 356 306" width="100%" role="img" aria-label="六维雷达图">${g}</svg>`;
}

function ringSVG(v) {
  const r = 46, c = 2 * Math.PI * r;
  const color = v >= 60 ? '#2F5D50' : v >= 40 ? '#9C8F7B' : '#C4704F';
  return `<svg viewBox="0 0 104 104" width="104" height="104" aria-hidden="true">
    <circle cx="52" cy="52" r="${r}" fill="none" stroke="#EFEAE1" stroke-width="5"/>
    <circle cx="52" cy="52" r="${r}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c - (c * v) / 100}"/>
  </svg>`;
}

function renderResult() {
  const r = state.result;
  const t = r.type;
  const lv = levelOf(r.resilience);
  const targetName = TARGETS[r.target] ? TARGETS[r.target].name : '伴侣';

  $('#shared-banner').hidden = !state.shared;

  const dimsHTML = DIMS.map((d) => {
    const v = r.score[d.key];
    const read = v >= 70 ? d.read.high : v >= 40 ? d.read.mid : d.read.low;
    const cls = d.axis ? 'axis' : v < 40 ? 'low' : '';
    const flag = r.flags[d.key];
    const flagTxt = flag.conflict ? '<span class="dim-flag">· 本组作答存在不一致</span>'
      : flag.unstable ? '<span class="dim-flag">· 本组波动较大</span>' : '';
    const axisTag = d.axis ? '<span class="axis">风格轴</span>' : '';
    return `<div class="dim-row">
      <div class="dim-top">
        <span class="dn">${d.name}${axisTag}</span>
        <span class="dv">${v}</span>
      </div>
      <div class="dim-track"><div class="dim-fill ${cls}" style="width:${v}%"></div></div>
      <p class="dim-read">${read}${flagTxt}</p>
    </div>`;
  }).join('');

  const tagsHTML = [
    ...r.strengths.map((s) => `<span class="tag-pill good">${s}</span>`),
    ...r.risks.map((s) => `<span class="tag-pill risk">${s}</span>`)
  ].join('');

  const maxDim = DIMS.find((d) => d.key === r.maxKey);
  const minDim = DIMS.find((d) => d.key === r.minKey);

  $('#result-root').innerHTML = `
    <header class="res-head">
      <div class="res-kicker">
        <span>关系对象 · ${targetName}</span>
        <span class="tag">${t.sub}</span>
      </div>
      <h1 class="res-type">${t.name}</h1>
      <p class="res-judge">${t.line}</p>

      <div class="score-row">
        <div class="ring">
          ${ringSVG(r.resilience)}
          <div class="ring-num">
            <b>${r.resilience}</b>
            <span>关系韧性</span>
          </div>
        </div>
        <div class="score-meta">
          <div class="lv">${lv.name}<em>${r.resilience} / 100</em></div>
          <p class="lv-desc">${lv.desc}</p>
        </div>
      </div>

      <div class="tags">${tagsHTML}</div>
    </header>

    <section class="sec">
      <div class="sec-head">
        <h2 class="sec-title"><span class="sec-num">01</span> 六维画像</h2>
        <span class="sec-note">虚线为 60 分健康线</span>
      </div>
      <div class="radar-box">
        ${radarSVG(r.score)}
        <div class="radar-legend">
          <span><i class="solid"></i>你的分数</span>
          <span><i></i>60 分健康线</span>
        </div>
      </div>
      <div class="kpis">
        <div class="kpi"><div class="k">最强项</div><div class="v">${maxDim.name}<small>${r.score[r.maxKey]}</small></div></div>
        <div class="kpi"><div class="k">最弱项</div><div class="v">${minDim.name}<small>${r.score[r.minKey]}</small></div></div>
        <div class="kpi"><div class="k">风格轴</div><div class="v">主动投注<small>${r.score.invest}</small></div></div>
      </div>

      <div class="dims" style="margin-top:26px">${dimsHTML}</div>
      <p class="dim-read" style="margin-top:14px;font-size:11px;line-height:1.8">
        「主动投注」是风格轴，不计入健康总分：投入高的人热烈但易耗，投入低的人稳但难深入，两端都有代价。
      </p>
    </section>

    <section class="sec">
      <div class="sec-head">
        <h2 class="sec-title"><span class="sec-num">02</span> 你的优势</h2>
      </div>
      <div class="quote-block">${t.good}</div>
    </section>

    <section class="sec">
      <div class="sec-head">
        <h2 class="sec-title"><span class="sec-num">03</span> 需要留意的地方</h2>
      </div>
      <div class="risk-box">${t.risk}</div>
    </section>

    <section class="sec">
      <div class="sec-head">
        <h2 class="sec-title"><span class="sec-num">04</span> 这套判断的依据</h2>
      </div>
      <p class="theory"><span class="th-label">理论视角 · </span>${t.theory}</p>
    </section>

    <section class="sec">
      <div class="sec-head">
        <h2 class="sec-title"><span class="sec-num">05</span> 三条可执行建议</h2>
      </div>
      <ol class="advice-list">
        ${t.advice.map((a) => `<li>${a}</li>`).join('')}
      </ol>
    </section>

    <section class="sec">
      <div class="sec-head">
        <h2 class="sec-title"><span class="sec-num">06</span> 分享卡</h2>
        <span class="sec-note">截图即用</span>
      </div>
      <div class="share-card">
        <div class="sc-brand">RELATION DIAGNOSIS · 关系诊断</div>
        <div class="sc-type">${t.name}</div>
        <p class="sc-line">${t.line}</p>
        <div class="sc-score"><b>${r.resilience}</b><span>关系韧性 / 100</span></div>
      </div>
    </section>
  `;
}

/* -------------------------------- 长图生成 -------------------------------- */

const C = {
  ink: '#24231F', ink2: '#57544D', ink3: '#8C887E',
  paper: '#FAF8F4', card: '#FFFFFF', line: '#E3DED4', line2: '#EFEAE1',
  green: '#2F5D50', clay: '#C4704F', risk: '#A8443A',
  riskSoft: '#F8EDEA', greenSoft: '#E8EFEB'
};
const SERIF = '"Microsoft YaHei","微软雅黑","PingFang SC","Hiragino Sans GB",sans-serif';
const SANS = '"Microsoft YaHei","微软雅黑","PingFang SC","Hiragino Sans GB",sans-serif';
const IW = 1080, PAD = 76, CW = IW - PAD * 2;

function setFont(ctx, weight, size, family) {
  ctx.font = `${weight} ${size}px ${family}`;
}

function wrap(ctx, text, maxW) {
  const out = [];
  String(text).split('\n').forEach((para) => {
    let line = '';
    for (const ch of para) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line) {
        /* 避免标点出现在行首 */
        if ('，。、；：！？）」』】%'.includes(ch)) { out.push(test); line = ''; continue; }
        out.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    out.push(line);
  });
  return out;
}

function paragraph(ctx, text, x, y, maxW, lh) {
  const lines = wrap(ctx, text, maxW);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return y + (lines.length - 1) * lh;
}

function spaced(ctx, text, x, y, gap) {
  let cx = x;
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + gap;
  }
  return cx;
}

function spacedWidth(ctx, text, gap) {
  let w = 0;
  for (const ch of text) w += ctx.measureText(ch).width + gap;
  return w - gap;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawRadar(ctx, score, cx, cy, R) {
  const ang = DIMS.map((_, i) => ((-90 + i * 60) * Math.PI) / 180);
  const pt = (i, r) => [cx + Math.cos(ang[i]) * r, cy + Math.sin(ang[i]) * r];

  const path = (r) => {
    ctx.beginPath();
    DIMS.forEach((_, i) => {
      const p = pt(i, r);
      i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
    });
    ctx.closePath();
  };

  [0.2, 0.4, 0.6, 0.8, 1].forEach((f) => {
    path(R * f);
    ctx.strokeStyle = f === 1 ? '#D8D2C6' : '#E7E2D8';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  ctx.setLineDash([4, 4]);
  path(R * 0.6);
  ctx.strokeStyle = '#B0A695';
  ctx.stroke();
  ctx.setLineDash([]);

  DIMS.forEach((_, i) => {
    const p = pt(i, R);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p[0], p[1]);
    ctx.strokeStyle = '#E7E2D8'; ctx.lineWidth = 1; ctx.stroke();
  });

  ctx.beginPath();
  DIMS.forEach((d, i) => {
    const p = pt(i, (R * score[d.key]) / 100);
    i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(47,93,80,0.15)';
  ctx.fill();
  ctx.strokeStyle = C.green; ctx.lineWidth = 2.4; ctx.stroke();

  const maxKey = DIMS.reduce((a, b) => (score[a.key] >= score[b.key] ? a : b)).key;
  const minKey = DIMS.reduce((a, b) => (score[a.key] <= score[b.key] ? a : b)).key;

  DIMS.forEach((d, i) => {
    const p = pt(i, (R * score[d.key]) / 100);
    ctx.beginPath();
    ctx.arc(p[0], p[1], d.key === minKey ? 4.6 : 3.8, 0, Math.PI * 2);
    ctx.fillStyle = d.key === minKey ? C.clay : C.green;
    ctx.fill();
  });

  setFont(ctx, 400, 20, SANS);
  DIMS.forEach((d, i) => {
    const p = pt(i, R + 46);
    const cosv = Math.cos(ang[i]);
    ctx.textAlign = cosv > 0.15 ? 'left' : cosv < -0.15 ? 'right' : 'center';
    const isMax = d.key === maxKey, isMin = d.key === minKey;
    ctx.fillStyle = isMax ? C.green : isMin ? C.clay : C.ink2;
    setFont(ctx, isMax || isMin ? 600 : 400, 22, SANS);
    const label = (isMax || isMin) ? `${d.name} ${score[d.key]}` : d.name;
    ctx.fillText(label, p[0], p[1] + 7);
  });
  ctx.textAlign = 'left';
}

/** 绘制整份长图，返回总高度（同一函数用于测量与绘制） */
function drawReport(ctx, d) {
  const t = d.type;
  const lv = levelOf(d.resilience);
  const targetName = TARGETS[d.target] ? TARGETS[d.target].name : '伴侣';

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, IW, 20000); /* 底色先铺，实际高度以返回值裁切 */

  let y = 0;

  /* 页头 */
  y = 92;
  setFont(ctx, 600, 19, SANS);
  ctx.fillStyle = C.ink3;
  spaced(ctx, '关系诊断 · RELATION DIAGNOSIS', PAD, y, 2.2);
  setFont(ctx, 400, 17, SANS);
  ctx.textAlign = 'right';
  ctx.fillText(`NO. ${d.reportNo}   ${d.date}`, IW - PAD, y);
  ctx.textAlign = 'left';

  y = 120;
  ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(IW - PAD, y);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4; ctx.stroke();

  /* 类型标题区 */
  y = 196;
  setFont(ctx, 600, 19, SANS);
  ctx.fillStyle = C.clay;
  spaced(ctx, `关系对象 · ${targetName}`, PAD, y, 3);

  y = 300;
  setFont(ctx, 600, 96, SERIF);
  ctx.fillStyle = C.ink;
  spaced(ctx, t.name, PAD, y, 8);

  y = 352;
  setFont(ctx, 400, 32, SERIF);
  ctx.fillStyle = C.ink2;
  y = paragraph(ctx, t.line, PAD, y + 34, CW - 10, 54);

  /* 韧性分 */
  y += 54;
  const scoreTop = y;
  setFont(ctx, 600, 108, SERIF);
  ctx.fillStyle = C.ink;
  const numText = String(d.resilience);
  ctx.fillText(numText, PAD, y + 96);
  const numW = ctx.measureText(numText).width;

  setFont(ctx, 400, 20, SANS);
  ctx.fillStyle = C.ink3;
  ctx.fillText('/ 100', PAD + numW + 10, y + 96);
  ctx.fillText('关系韧性分', PAD, y + 130);

  /* 右侧分档 */
  const rx = PAD + 330;
  ctx.beginPath(); ctx.moveTo(rx - 30, scoreTop + 10); ctx.lineTo(rx - 30, scoreTop + 130);
  ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.stroke();

  setFont(ctx, 600, 30, SERIF);
  ctx.fillStyle = C.ink;
  ctx.fillText(lv.name, rx, scoreTop + 42);
  setFont(ctx, 400, 21, SANS);
  ctx.fillStyle = C.ink2;
  paragraph(ctx, lv.desc, rx, scoreTop + 82, IW - PAD - rx, 34);

  /* 标签 */
  y = scoreTop + 170;
  let tx = PAD;
  setFont(ctx, 400, 19, SANS);
  [...d.strengths, ...d.risks].forEach((tag) => {
    const w = ctx.measureText(tag).width + 32;
    if (tx + w > IW - PAD) return;
    rr(ctx, tx, y - 22, w, 36, 18);
    ctx.fillStyle = d.strengths.includes(tag) ? C.greenSoft : C.riskSoft;
    ctx.fill();
    ctx.fillStyle = d.strengths.includes(tag) ? C.green : C.risk;
    ctx.fillText(tag, tx + 16, y + 3);
    tx += w + 10;
  });

  /* 分隔 */
  y += 56;
  ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(IW - PAD, y);
  ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.stroke();

  /* 01 六维画像 */
  y += 56;
  y = sectionHead(ctx, '01', '六维画像', y);
  ctx.textAlign = 'right';
  setFont(ctx, 400, 18, SANS); ctx.fillStyle = C.ink3;
  ctx.fillText('虚线为 60 分健康线', IW - PAD, y - 32);
  ctx.textAlign = 'left';

  const radarCY = y + 250;
  drawRadar(ctx, d.score, IW / 2, radarCY, 188);
  y = radarCY + 250;

  /* KPI 三格 */
  const maxDim = DIMS.find((x) => x.key === d.maxKey);
  const minDim = DIMS.find((x) => x.key === d.minKey);
  const kpis = [
    ['最强项', maxDim.name, d.score[d.maxKey]],
    ['最弱项', minDim.name, d.score[d.minKey]],
    ['风格轴', '主动投注', d.score.invest]
  ];
  const kw = (CW - 24) / 3;
  kpis.forEach((k, i) => {
    const x = PAD + i * (kw + 12);
    rr(ctx, x, y, kw, 92, 10);
    ctx.fillStyle = C.card; ctx.fill();
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.stroke();
    setFont(ctx, 400, 17, SANS); ctx.fillStyle = C.ink3;
    ctx.fillText(k[0], x + 20, y + 30);
    setFont(ctx, 600, 24, SERIF); ctx.fillStyle = C.ink;
    ctx.fillText(k[1], x + 20, y + 64);
    ctx.textAlign = 'right';
    setFont(ctx, 600, 22, SERIF); ctx.fillStyle = C.ink2;
    ctx.fillText(String(k[2]), x + kw - 20, y + 64);
    ctx.textAlign = 'left';
  });
  y += 132;

  /* 维度明细 */
  DIMS.forEach((dim) => {
    const v = d.score[dim.key];
    setFont(ctx, 500, 23, SANS); ctx.fillStyle = C.ink;
    ctx.fillText(dim.name, PAD, y + 20);
    if (dim.axis) {
      const nw = ctx.measureText(dim.name).width;
      setFont(ctx, 400, 15, SANS);
      const tw = ctx.measureText('风格轴').width + 14;
      rr(ctx, PAD + nw + 10, y + 3, tw, 24, 4);
      ctx.strokeStyle = '#E7D2C6'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = C.clay; ctx.fillText('风格轴', PAD + nw + 17, y + 20);
    }
    ctx.textAlign = 'right';
    setFont(ctx, 600, 26, SERIF); ctx.fillStyle = C.ink2;
    ctx.fillText(String(v), IW - PAD, y + 22);
    ctx.textAlign = 'left';

    y += 36;
    rr(ctx, PAD, y, CW, 9, 4.5);
    ctx.fillStyle = C.line2; ctx.fill();
    const fw = Math.max(4, (CW * v) / 100);
    rr(ctx, PAD, y, fw, 9, 4.5);
    ctx.fillStyle = dim.axis ? '#9C8F7B' : v < 40 ? C.clay : C.green;
    ctx.fill();

    y += 36;
    const read = v >= 70 ? dim.read.high : v >= 40 ? dim.read.mid : dim.read.low;
    setFont(ctx, 400, 19, SANS); ctx.fillStyle = C.ink3;
    y = paragraph(ctx, read, PAD, y, CW, 30) + 42;
  });

  /* 02 优势 */
  y += 16;
  y = sectionHead(ctx, '02', '你的优势', y);
  setFont(ctx, 400, 24, SANS); ctx.fillStyle = C.ink2;
  y = paragraph(ctx, t.good, PAD, y + 12, CW, 42) + 26;

  /* 03 风险（浅底块） */
  y = sectionHead(ctx, '03', '需要留意的地方', y + 26);
  setFont(ctx, 400, 24, SANS);
  const riskText = wrap(ctx, t.risk, CW - 56);
  const riskH = riskText.length * 42 + 44;
  rr(ctx, PAD, y, CW, riskH, 10);
  ctx.fillStyle = C.riskSoft; ctx.fill();
  ctx.fillStyle = C.risk; ctx.fillRect(PAD, y, 4, riskH);
  setFont(ctx, 400, 24, SANS); ctx.fillStyle = '#6E3A33';
  riskText.forEach((l, i) => ctx.fillText(l, PAD + 28, y + 40 + i * 42));
  y += riskH + 54;

  /* 04 理论 */
  y = sectionHead(ctx, '04', '这套判断的依据', y);
  setFont(ctx, 600, 21, SANS); ctx.fillStyle = C.clay;
  ctx.fillText('理论视角', PAD, y + 14);
  setFont(ctx, 400, 22, SANS); ctx.fillStyle = C.ink2;
  y = paragraph(ctx, t.theory, PAD, y + 52, CW, 38) + 24;

  /* 05 建议 */
  y = sectionHead(ctx, '05', '三条可执行建议', y + 26);
  setFont(ctx, 400, 24, SANS);
  t.advice.forEach((a, i) => {
    const cy = y + 20;
    ctx.beginPath(); ctx.arc(PAD + 15, cy - 8, 15, 0, Math.PI * 2);
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.stroke();
    setFont(ctx, 400, 16, SANS); ctx.fillStyle = C.ink3;
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), PAD + 15, cy - 2);
    ctx.textAlign = 'left';

    setFont(ctx, 400, 23, SANS); ctx.fillStyle = C.ink2;
    y = paragraph(ctx, a, PAD + 48, cy, CW - 48, 38) + 34;
  });

  /* 页脚 */
  y += 24;
  ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(IW - PAD, y);
  ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.stroke();

  y += 38;
  setFont(ctx, 400, 18, SANS); ctx.fillStyle = C.ink3;
  y = paragraph(ctx, '本测评基于自评，结果反映你此刻的关系模式倾向，会随处境变化；不构成心理诊断或医疗建议，也不替代专业心理咨询。', PAD, y, CW, 32);
  y += 16;
  setFont(ctx, 600, 18, SANS); ctx.fillStyle = C.green;
  y = paragraph(ctx, '关系诊断 · 把说不清的关系，说清楚一点。', PAD, y, CW, 32);

  y += 18;
  setFont(ctx, 400, 16, SANS); ctx.fillStyle = C.ink3;
  ctx.fillText(`${d.reportNo} · ${d.date} · 由 关系诊断 生成`, PAD, y);

  return y + 74;
}

function sectionHead(ctx, num, title, y) {
  setFont(ctx, 600, 19, SANS);
  ctx.fillStyle = C.clay;
  ctx.fillText(num, PAD, y);
  setFont(ctx, 600, 32, SERIF);
  ctx.fillStyle = C.ink;
  ctx.fillText(title, PAD + 46, y + 1);
  y += 26;
  ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(IW - PAD, y);
  ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.stroke();
  return y + 46;
}

function buildReportData() {
  const r = state.result;
  const now = new Date();
  const date = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  let h = 0;
  state.answers.forEach((v, i) => { h = (h * 31 + v * (i + 3)) % 1679615; });
  const reportNo = h.toString(16).toUpperCase().padStart(6, '0').slice(-6);
  return {
    type: r.type, score: r.score, resilience: r.resilience,
    strengths: r.strengths, risks: r.risks,
    maxKey: r.maxKey, minKey: r.minKey,
    target: r.target, date, reportNo
  };
}

let currentImage = null;

async function generateImage() {
  const data = buildReportData();

  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = IW; measureCanvas.height = 10;
  const mctx = measureCanvas.getContext('2d');
  const height = Math.ceil(drawReport(mctx, data));

  const canvas = document.createElement('canvas');
  const scale = 1; /* 1080 宽已足够清晰，避免移动端内存过大 */
  canvas.width = IW * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, IW, height);
  drawReport(ctx, data);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (currentImage) URL.revokeObjectURL(currentImage);
      currentImage = URL.createObjectURL(blob);
      resolve({ blob, url: currentImage, width: canvas.width, height: canvas.height });
    }, 'image/png');
  });
}

const isMobile = /Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(navigator.userAgent);

$('#save-btn').addEventListener('click', async () => {
  const btn = $('#save-btn');
  const label = btn.querySelector('span');
  btn.disabled = true;
  label.textContent = '正在生成长图…';
  try {
    const img = await generateImage();
    const el = $('#result-img');
    el.src = img.url;
    $('#img-title').textContent = `结果长图已生成 · ${img.width}×${img.height}`;
    $('#img-tip').textContent = isMobile
      ? '长按图片选择「保存图片 / 保存到相册」；若长按无反应，点下方按钮下载。'
      : '点击下方按钮下载图片，或右键图片另存为。';
    $('#img-download').href = img.url;
    $('#img-download').textContent = isMobile ? '保存到相册 / 下载图片' : '下载图片（PNG）';
    openModal('modal-image');
  } catch (e) {
    console.error(e);
    toast('生成失败，请重试或截屏保存');
  } finally {
    btn.disabled = false;
    label.textContent = '保存测评结果';
  }
});

/* -------------------------------- 分享链接 -------------------------------- */

function resultURL() {
  const answers = state.answers.join('');
  const url = `${location.origin}${location.pathname}#r=${answers}&o=${state.target}`;
  return url;
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* 降级 */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-999px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (e) {
    return false;
  }
}

$('#copy-btn').addEventListener('click', async () => {
  const ok = await copyText(resultURL());
  if (ok) {
    toast('链接已复制，发给朋友即可直接查看这份结果');
  } else {
    const res = await note('复制失败', resultURL(), '关闭', '');
    res;
  }
});

/* 分享「测评本身」：裸链接，对方打开需输入访问密码 */
$('#invite-btn').addEventListener('click', async () => {
  const url = `${location.origin}${location.pathname}`;
  const ok = await copyText(url);
  toast(ok
    ? '邀请链接已复制。朋友打开后需输入访问密码才能开始'
    : '复制失败，请手动复制地址栏里的网址');
});

/* --------------------------------- 再测一次 -------------------------------- */

$('#retest-btn').addEventListener('click', async () => {
  if (!state.token) {
    note('看结果免费，自己测得先验证', '你正在看的是别人分享的结果。要开始自己的测评，需要输入访问密码（会消耗 1 次使用机会）。', '去输入密码', '').then(() => {
      state.shared = false;
      show('screen-gate');
      history.replaceState(null, '', location.pathname);
    });
    return;
  }
  const ok = await note('再测一次？', '这次的答案会被清空，可以换一个关系对象重新作答。', '重新开始', '取消');
  if (!ok) return;
  state.answers = new Array(30).fill(null);
  state.idx = 0;
  state.result = null;
  state.shared = false;
  sessionStorage.removeItem('gx_result');
  history.replaceState(null, '', location.pathname);
  show('screen-intro');
});

/* --------------------------------- 好评有礼 -------------------------------- */

$('#review-btn').addEventListener('click', () => openModal('modal-good'));

/* --------------------------------- 初始化 --------------------------------- */

function parseHash() {
  const m = location.hash.match(/r=([1-5]{30})/);
  if (!m) return null;
  const answers = m[1].split('').map(Number);
  const om = location.hash.match(/o=(partner|parent|friend|work)/);
  return { answers, target: om ? om[1] : 'partner' };
}

/* 打开一份被分享的结果 —— 免密码，直接渲染 */
function openShared(hashData) {
  state.answers = hashData.answers.slice();
  state.target = hashData.target;
  state.shared = true;
  const r = calc(state.answers);
  r.type = TYPES[r.typeKey];
  state.result = r;
  $('#shared-banner').hidden = false;
  renderResult();
  show('screen-result');
}

async function init() {
  const hashData = parseHash();

  /* 他人分享的结果链接：直接看，不验证、不扣次数 */
  if (hashData) {
    openShared(hashData);
    return;
  }

  /* 刷新恢复：已提交的结果 */
  const saved = sessionStorage.getItem('gx_result');
  if (saved && state.token) {
    try {
      const s = JSON.parse(saved);
      const sess = await API.checkSession(state.token);
      if (sess.ok) {
        state.answers = s.answers;
        state.target = s.target;
        const r = calc(state.answers);
        r.type = TYPES[r.typeKey];
        state.result = r;
        renderResult();
        show('screen-result');
        return;
      }
    } catch (e) { /* 忽略，回落到密码页 */ }
  }

  /* 刷新恢复：会话仍有效 */
  if (state.token) {
    try {
      const sess = await API.checkSession(state.token);
      if (sess.ok) {
        if (state.remaining >= 0) {
          $('#session-hint').textContent = `当前密码剩余 ${state.remaining} 次使用机会`;
        }
        show('screen-intro');
        return;
      }
    } catch (e) { /* 忽略 */ }
  }

  show('screen-gate');
}

init();

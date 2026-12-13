/**
 * 小说完全编写系统 V3 (QuickJS ES Module)
 * - 多平台搜书参考书架（起点/番茄/晋江/纵横/七猫/书旗/本地 TXT&MD）
 * - 沉浸阅读 + 结构化拆书参考卡 + 左右分屏参考写作
 * - 项目工作区 Markdown CAS 同步 + 新版 AI 多阶段审校流水线（input: "previous"）
 */

const PLATFORMS = [
  { id: 'qidian', name: '起点中文网', search_hint: 'site:qidian.com', style: '男频玄幻/科幻/悬疑/历史' },
  { id: 'fanqie', name: '番茄小说', search_hint: 'site:fanqienovel.com', style: '强钩子快节奏爽文/脑洞/都市' },
  { id: 'jjwxc', name: '晋江文学城', search_hint: 'site:jjwxc.net', style: '女频情感/古言/无限流/强人设' },
  { id: 'zongheng', name: '纵横中文网', search_hint: 'site:zongheng.com', style: '传统仙侠/历史架空/武侠' },
  { id: 'qimao', name: '七猫免费小说', search_hint: 'site:qimao.com', style: '下沉快节奏/都市逆袭/古风' },
  { id: 'shuqi', name: '书旗小说', search_hint: 'site:shuqi.com', style: '玄幻/都市/悬疑灵异' },
];

const EMPTY_NOVEL = () => ({
  book: {
    title: '未命名长篇作品',
    genre: '都市悬疑',
    logline: '',
    target_words: 300000,
    total_words: 0,
    chapters: [],
  },
  characters: [],
  lore: [],
  threads: [],
  ref_books: [],
  ref_cards: [],
  audit_latest: null,
});

function countWords(text) {
  return String(text || '').replace(/\s+/g, '').length;
}

async function loadState() {
  const r = await nmas.data.read({ collection: 'novel', key: 'state' });
  const base = EMPTY_NOVEL();
  const v = r.value && typeof r.value === 'object' ? r.value : base;
  const book = { ...base.book, ...(v.book || {}), chapters: Array.isArray(v.book?.chapters) ? v.book.chapters : [] };
  book.total_words = book.chapters.reduce((s, c) => s + (Number(c.word_count) || 0), 0);
  return {
    revision: r.revision,
    state: {
      book,
      characters: Array.isArray(v.characters) ? v.characters : [],
      lore: Array.isArray(v.lore) ? v.lore : [],
      threads: Array.isArray(v.threads) ? v.threads : [],
      ref_books: Array.isArray(v.ref_books) ? v.ref_books : [],
      ref_cards: Array.isArray(v.ref_cards) ? v.ref_cards : [],
      audit_latest: v.audit_latest ?? null,
    },
  };
}

function buildDemo() {
  const state = {
    book: {
      title: '长安夜行录',
      genre: '古风悬疑',
      logline: '开元盛世之下，大理寺贬官与胡商盲女在坊市奇案中揭开长安暗网。',
      target_words: 300000,
      total_words: 680,
      chapters: [
        {
          id: 'ch_1',
          volume: '第一卷 · 朱雀雨夜',
          order: 1,
          title: '第 1 章 钟鼓楼无头笺',
          status: 'revising',
          tension: 8,
          pov: '沈砚',
          word_count: 680,
          summary: '暮鼓停歇后，朱雀大街出现一封署名为三年前已故寺丞的密笺。',
          fs_path: null,
          fs_sha256: null,
        },
      ],
    },
    characters: [
      { id: 'c_1', name: '沈砚', role: 'protagonist', faction: '大理寺贬官', traits: '冷静、微表情敏锐', goal: '查明三年前旧案真相', secret: '曾亲手签发错误通缉令' },
      { id: 'c_2', name: '阿梨', role: 'supporting', faction: '西市香料铺', traits: '双目失明但嗅觉惊人', goal: '寻找失踪兄长', secret: '身上藏有西域秘药配方' },
    ],
    lore: [
      { id: 'l_1', category: 'location', title: '长安一百零八坊宵禁制', detail: '日落八百咚暮鼓闭坊门，夜行者唯持金吾卫符节方可通过。' },
    ],
    threads: [
      { id: 't_1', title: '密笺上的龙涎沉香余味', planted_ch: 1, payoff_ch: 6, status: 'planted', priority: 'critical', detail: '仅宫中尚药局与西市三家老号曾购入此批香料。' },
    ],
    ref_books: [
      {
        id: 'ref_demo_1',
        title: '【参考范例】高密度古风悬疑黄金三章拆解样本',
        author: '公开创作范例',
        platform: '起点中文网',
        genre: '古风悬疑',
        source_url: '',
        blurb: '演示如何在开篇 300 字内抛出反常意象、绑定主角缺陷并留下章末强钩子。',
        tags: ['黄金三章', '强钩子', '古风悬疑'],
        chapter_count: 2,
        updated_at: new Date().toISOString(),
      },
    ],
    ref_cards: [
      {
        id: 'card_1',
        source_book: '【参考范例】高密度古风悬疑黄金三章拆解样本',
        title: '开篇 200 字三要素：异常天气 + 反常物件 + 身份冲突',
        kind: 'hook',
        content: '1. 不做长段背景科普，直接切入宵禁雨夜；\n2. 用一封死人寄来的信建立悬念；\n3. 主角当下处境受制于人（贬官身份），天然放大阻力。',
        created_at: new Date().toISOString(),
      },
    ],
    audit_latest: null,
  };
  const ch1Body = {
    body: '暮鼓第八百声沉入长安的秋雨里时，朱雀大街最后一盏胡姬酒肆的灯笼熄了。\n\n沈砚立在坊门檐下，指尖捏着一卷微潮的麻纸。火漆印已经碎了，裂口处散出一丝极淡的龙涎香——那是三年前坠井身亡的大理寺丞陆明远生前最厌恶的熏香。\n\n“沈录事，金吾卫的巡夜队还有半刻钟过永兴坊。”门卒压低声音，眼神却往他袖口瞟，“这封信，接还是不接？”\n\n沈砚展开纸页。上面没有落款，只用朱砂画了一只断翅的墨雀，旁注一行小字：子时三刻，西市鬼秤开张。',
    beats: '1. 雨夜宵禁定调 -> 2. 死人密笺触发旧案钩子 -> 3. 门卒试探制造紧迫感 -> 4. 章末指向西市鬼秤',
    notes: '注意保留龙涎香伏笔，后续第 2 章由阿梨嗅出产地。',
  };
  const refChapters = [
    {
      id: 'rc_1',
      title: '样本第 1 章：反常开篇与主角立人设',
      body: '【结构示范段落】\n开篇第一句直接交待时间压力与空间封闭感（如暴雪客栈、宵禁坊门或停电列车），紧接着在第三段抛出打破日常秩序的核心物件。主角第一次开口必须暴露性格底色：克制、护短或斤斤计较，让读者在 500 字内记住“他是谁、怕什么、要什么”。\n\n章末不要把问题解决完，而是在主角刚刚踏出第一步时，抛出更大的信息差反转。',
    },
    {
      id: 'rc_2',
      title: '样本第 2 章：小爽点兑现与搭档出场',
      body: '【结构示范段落】\n第二章必须给读者一次小型“能力验证”——主角利用独特专业技能识破一个小陷阱，完成第一次情绪正反馈；同时让具备互补能力的搭档自然卷入事件，形成双人对话化学反应。',
    },
  ];
  return { state, ch1Body, refChapters };
}

export default async function ({ kind, contribution, input }) {
  // ---------------- Actions ----------------
  if (kind === 'action' && contribution === 'novel.bootstrap') {
    const { revision, state } = await loadState();
    return { revision, ...state, platforms: PLATFORMS };
  }

  if (kind === 'action' && contribution === 'novel.book.save') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const next = {
      ...state,
      book: { ...state.book, title: input.title.trim(), genre: input.genre.trim(), logline: input.logline.trim(), target_words: input.target_words },
    };
    const w = await nmas.data.write({ collection: 'novel', key: 'state', expected_revision: revision, value: next });
    return { status: 'saved', revision: w.revision };
  }

  if (kind === 'action' && contribution === 'novel.chapter.get') {
    const r = await nmas.data.read({ collection: 'chapters', key: `ch_${input.id}` });
    const v = r.value && typeof r.value === 'object' ? r.value : null;
    return {
      found: Boolean(v),
      revision: r.revision,
      body: v?.body || '',
      beats: v?.beats || '',
      notes: v?.notes || '',
      fs_path: v?.fs_path ?? null,
      fs_sha256: v?.fs_sha256 ?? null,
    };
  }

  if (kind === 'action' && contribution === 'novel.chapter.save') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, word_count: 0 };
    const wc = countWords(input.body);
    const existing = state.book.chapters.find(c => c.id === input.id);
    const meta = {
      id: input.id,
      volume: input.volume.trim() || '第一卷',
      order: existing ? existing.order : state.book.chapters.length + 1,
      title: input.title.trim(),
      status: input.status,
      tension: input.tension,
      pov: input.pov.trim(),
      word_count: wc,
      summary: input.summary.trim(),
      fs_path: existing?.fs_path ?? null,
      fs_sha256: existing?.fs_sha256 ?? null,
    };
    const nextChapters = existing
      ? state.book.chapters.map(c => (c.id === input.id ? meta : c))
      : [...state.book.chapters, meta];
    const w1 = await nmas.data.write({
      collection: 'chapters',
      key: `ch_${input.id}`,
      expected_revision: revision,
      value: { body: input.body, beats: input.beats, notes: input.notes, fs_path: meta.fs_path, fs_sha256: meta.fs_sha256 },
    });
    const nextBook = {
      ...state.book,
      chapters: nextChapters,
      total_words: nextChapters.reduce((s, c) => s + (Number(c.word_count) || 0), 0),
    };
    const w2 = await nmas.data.write({
      collection: 'novel',
      key: 'state',
      expected_revision: w1.revision,
      value: { ...state, book: nextBook },
    });
    return { status: 'saved', revision: w2.revision, word_count: wc };
  }

  if (kind === 'action' && contribution === 'novel.chapter.delete') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const nextChapters = state.book.chapters.filter(c => c.id !== input.id);
    if (nextChapters.length === state.book.chapters.length) return { status: 'not_found', revision };
    const w1 = await nmas.data.delete({ collection: 'chapters', key: `ch_${input.id}`, expected_revision: revision });
    const nextBook = { ...state.book, chapters: nextChapters, total_words: nextChapters.reduce((s, c) => s + (Number(c.word_count) || 0), 0) };
    const w2 = await nmas.data.write({ collection: 'novel', key: 'state', expected_revision: w1.revision, value: { ...state, book: nextBook } });
    return { status: 'deleted', revision: w2.revision };
  }

  if (kind === 'action' && contribution === 'novel.refbook.save') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, book_id: '', chapter_count: 0 };
    const bookId = (input.id || `ref_${Date.now()}`).trim();
    const existingChRes = await nmas.data.read({ collection: 'refbooks', key: `rb_${bookId}` });
    const chapters = Array.isArray(existingChRes.value) ? [...existingChRes.value] : [];
    if (input.chapter_body && input.chapter_body.trim()) {
      chapters.push({
        id: `rc_${chapters.length + 1}`,
        title: (input.chapter_title || `第 ${chapters.length + 1} 章`).trim(),
        body: input.chapter_body,
      });
    }
    const w1 = await nmas.data.write({
      collection: 'refbooks',
      key: `rb_${bookId}`,
      expected_revision: revision,
      value: chapters.slice(0, 30),
    });
    const prevMeta = state.ref_books.find(b => b.id === bookId);
    const meta = {
      id: bookId,
      title: input.title.trim(),
      author: String(input.author || prevMeta?.author || '佚名').trim().slice(0, 64),
      platform: input.platform.trim(),
      genre: String(input.genre || prevMeta?.genre || '网文').trim().slice(0, 48),
      source_url: String(input.source_url || prevMeta?.source_url || '').trim().slice(0, 400),
      blurb: String(input.blurb || prevMeta?.blurb || '').trim().slice(0, 800),
      tags: Array.isArray(input.tags) ? input.tags : prevMeta?.tags || [],
      chapter_count: chapters.length,
      updated_at: new Date().toISOString(),
    };
    const nextRefBooks = [meta, ...state.ref_books.filter(b => b.id !== bookId)].slice(0, 50);
    const w2 = await nmas.data.write({
      collection: 'novel',
      key: 'state',
      expected_revision: w1.revision,
      value: { ...state, ref_books: nextRefBooks },
    });
    return { status: 'saved', revision: w2.revision, book_id: bookId, chapter_count: chapters.length };
  }

  if (kind === 'action' && contribution === 'novel.refbook.get') {
    const { state } = await loadState();
    const book = state.ref_books.find(b => b.id === input.book_id) || null;
    if (!book) return { found: false, book: null, chapters: [] };
    const r = await nmas.data.read({ collection: 'refbooks', key: `rb_${input.book_id}` });
    return { found: true, book, chapters: Array.isArray(r.value) ? r.value : [] };
  }

  if (kind === 'action' && contribution === 'novel.refbook.delete') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const next = state.ref_books.filter(b => b.id !== input.book_id);
    if (next.length === state.ref_books.length) return { status: 'not_found', revision };
    const w1 = await nmas.data.delete({ collection: 'refbooks', key: `rb_${input.book_id}`, expected_revision: revision });
    const w2 = await nmas.data.write({ collection: 'novel', key: 'state', expected_revision: w1.revision, value: { ...state, ref_books: next } });
    return { status: 'deleted', revision: w2.revision };
  }

  if (kind === 'action' && contribution === 'novel.refcard.save') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, id: '' };
    const id = `card_${Date.now()}`;
    const card = {
      id,
      source_book: String(input.source_book || '自由拆书').trim().slice(0, 120),
      title: input.title.trim(),
      kind: input.kind,
      content: input.content.trim(),
      created_at: new Date().toISOString(),
    };
    const w = await nmas.data.write({
      collection: 'novel',
      key: 'state',
      expected_revision: revision,
      value: { ...state, ref_cards: [card, ...state.ref_cards].slice(0, 80) },
    });
    return { status: 'saved', revision: w.revision, id };
  }

  if (kind === 'action' && contribution === 'novel.world.save') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const w = await nmas.data.write({
      collection: 'novel',
      key: 'state',
      expected_revision: revision,
      value: { ...state, characters: input.characters, lore: input.lore, threads: input.threads },
    });
    return { status: 'saved', revision: w.revision };
  }

  if (kind === 'action' && contribution === 'novel.fs.import_ref') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, book_id: '', word_count: 0 };
    const file = await nmas.fs.readText({ path: input.path });
    const text = file.content.slice(0, 75000);
    const bookId = `ref_fs_${Date.now()}`;
    const title = (input.title || input.path.split('/').pop() || '工作区参考小说').trim().slice(0, 120);
    const chapters = [{ id: 'rc_1', title: `正文节选（${input.path}）`, body: text }];
    const w1 = await nmas.data.write({ collection: 'refbooks', key: `rb_${bookId}`, expected_revision: revision, value: chapters });
    const meta = {
      id: bookId,
      title,
      author: '本地工作区导入',
      platform: String(input.platform || '本地文件').slice(0, 48),
      genre: '参考阅读',
      source_url: '',
      blurb: `导入自项目工作区 ${input.path}`,
      tags: ['本地导入'],
      chapter_count: 1,
      updated_at: new Date().toISOString(),
    };
    const w2 = await nmas.data.write({
      collection: 'novel',
      key: 'state',
      expected_revision: w1.revision,
      value: { ...state, ref_books: [meta, ...state.ref_books].slice(0, 50) },
    });
    return { status: 'imported', revision: w2.revision, book_id: bookId, word_count: countWords(text) };
  }

  if (kind === 'action' && contribution === 'novel.fs.export_chapter') {
    const { state } = await loadState();
    const ch = state.book.chapters.find(c => c.id === input.id);
    if (!ch) return { status: 'not_found', path: input.path, sha256: null };
    const bodyRes = await nmas.data.read({ collection: 'chapters', key: `ch_${input.id}` });
    const md = `# ${ch.title}\n\n> 卷：${ch.volume} | 视角：${ch.pov || '未设'} | 张力：${ch.tension}/10\n\n${bodyRes.value?.body || ''}\n`;
    const writeReq = { path: input.path, content: md };
    if (input.expected_sha256) writeReq.expected_sha256 = input.expected_sha256;
    else writeReq.create_only = input.create_only !== false;
    try {
      const wr = await nmas.fs.writeText(writeReq);
      return { status: 'exported', path: input.path, sha256: wr.sha256 };
    } catch (e) {
      if (e?.code === 'conflict') return { status: 'conflict', path: input.path, sha256: null };
      throw e;
    }
  }

  if (kind === 'action' && contribution === 'novel.ai.write_with_ref') {
    const { state } = await loadState();
    const role = input.mode;
    const sysMap = {
      draft: '你是网文大神级主笔。请结合本书设定、人物与用户提供的参考拆书结构（只学节奏、张力与叙事技法，严禁抄袭原文句段）起草高质量中文小说正文。',
      breakdown: '你是专业网文主编与拆书专家。请把参考章节提炼成可复用的结构化拆书卡：包含开篇钩子、冲突节拍、爽点/情绪转折、人设技巧与可借鉴写法。',
      review: '你是苛刻的红队审稿主编。请对照本书设定与伏笔，指出草稿中的节奏拖沓、人设偏移、动机不足或逻辑漏洞，并给出具体改写方案。',
    };
    const ctx = `【本书】${state.book.title}（${state.book.genre}）：${state.book.logline}\n【主要人物】${state.characters.map(c => `${c.name}(${c.role}/${c.traits})`).join('；')}\n【未回收伏笔】${state.threads.filter(t => t.status !== 'payoff').map(t => t.title).join('；')}`;
    const userMsg = [
      ctx,
      input.reference_excerpt ? `\n【参考资料/拆书片段】\n${input.reference_excerpt}` : '',
      input.current_draft ? `\n【当前草稿】\n${input.current_draft}` : '',
      `\n【创作指令】\n${input.prompt}`,
    ].join('\n');
    const res = await nmas.ai.complete({
      request_id: input.request_id,
      role,
      system: sysMap[role],
      messages: [{ role: 'user', content: userMsg }],
      temperature: role === 'draft' ? 0.75 : 0.25,
    });
    return {
      request_id: input.request_id,
      status: res?.text ? 'ok' : 'invalid_output',
      role,
      text: String(res?.text || '').slice(0, 20000),
    };
  }

  if (kind === 'action' && contribution === 'novel.seed_demo') {
    const { revision } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const demo = buildDemo();
    const w1 = await nmas.data.write({ collection: 'chapters', key: 'ch_ch_1', expected_revision: revision, value: demo.ch1Body });
    const w2 = await nmas.data.write({ collection: 'refbooks', key: 'rb_ref_demo_1', expected_revision: w1.revision, value: demo.refChapters });
    const w3 = await nmas.data.write({ collection: 'novel', key: 'state', expected_revision: w2.revision, value: demo.state });
    return { status: 'seeded', revision: w3.revision };
  }

  // ---------------- Workbench Job Stages ----------------
  if (kind === 'action' && contribution === 'novel.job.scan_canon') {
    const { revision, state } = await loadState();
    const warnings = [];
    if (state.book.chapters.length === 0) warnings.push('尚无任何章节');
    const openThreads = state.threads.filter(t => t.status !== 'payoff' && t.status !== 'abandoned');
    if (openThreads.length > 5) warnings.push(`存在 ${openThreads.length} 条未回收伏笔，建议规划回收节点`);
    for (const ch of state.book.chapters) {
      if (!ch.summary) warnings.push(`《${ch.title}》缺少章节大纲摘要`);
      if ((ch.word_count || 0) < 300) warnings.push(`《${ch.title}》字数偏短（${ch.word_count} 字）`);
    }
    const health = Math.max(20, 100 - warnings.length * 12);
    const reportPath = input.report_path || 'novel-audit-report.md';
    const audit = { health_score: health, warnings: warnings.slice(0, 12), report_path: reportPath, scanned_at: new Date().toISOString() };
    await nmas.data.write({ collection: 'novel', key: 'state', expected_revision: revision, value: { ...state, audit_latest: audit } });
    return { ok: true, health_score: health, warnings: audit.warnings, report_path: reportPath, summary: `全书体检完成：健康分 ${health}，发现 ${warnings.length} 条提示` };
  }

  if (kind === 'action' && contribution === 'novel.job.export_report') {
    const { state } = await loadState();
    const path = input.report_path || state.audit_latest?.report_path || 'novel-audit-report.md';
    const audit = state.audit_latest || { health_score: 100, warnings: [], scanned_at: new Date().toISOString() };
    const md = `# 《${state.book.title}》全书一致性体检报告\n\n- 健康评分：${audit.health_score}/100\n- 总字数：${state.book.total_words}\n- 扫描时间：${audit.scanned_at}\n\n## 检查提示\n${audit.warnings.length ? audit.warnings.map(w => `- ${w}`).join('\n') : '- 全部设定与伏笔状态正常'}\n`;
    try {
      await nmas.fs.writeText({ path, content: md, create_only: true });
    } catch {
      // 若文件已存在则通过 stat 取最新 sha256 原子覆写
      const st = await nmas.fs.stat({ path });
      if (st?.sha256) await nmas.fs.writeText({ path, content: md, expected_sha256: st.sha256 });
    }
    return { exported: true, path, summary: `体检报告已写入 ${path}` };
  }

  if (kind === 'action' && contribution === 'novel.job.ai_review') {
    const schema = {
      type: 'object',
      additionalProperties: false,
      required: ['score', 'feedback'],
      properties: {
        score: { type: 'integer', minimum: 0, maximum: 100 },
        feedback: { type: 'string', maxLength: 3800 },
      },
    };
    const res = await nmas.ai.complete({
      request_id: input.request_id,
      system: '你是专业长篇小说主编。请对输入章节片段进行节奏、画面感与钩子强度的结构化审校，并给出可落地的改写建议。',
      messages: [{ role: 'user', content: `章节：${input.chapter_title}\n\n正文节选：\n${input.draft_excerpt}` }],
      json_schema: schema,
      temperature: 0.2,
    });
    const obj = res?.json;
    if (!obj || typeof obj.feedback !== 'string') {
      return { request_id: input.request_id, status: 'invalid_output', chapter_title: input.chapter_title, score: 0, feedback: '' };
    }
    return {
      request_id: input.request_id,
      status: 'ok',
      chapter_title: input.chapter_title,
      score: obj.score ?? 80,
      feedback: obj.feedback.slice(0, 4000),
    };
  }

  if (kind === 'action' && contribution === 'novel.job.save_review') {
    const { revision, state } = await loadState();
    const id = `job_card_${Date.now()}`;
    const card = {
      id,
      source_book: state.book.title,
      title: `[AI审校 ${input.score}分] ${input.chapter_title}`.slice(0, 120),
      kind: 'pacing',
      content: input.feedback,
      created_at: new Date().toISOString(),
    };
    await nmas.data.write({
      collection: 'novel',
      key: 'state',
      expected_revision: revision,
      value: { ...state, ref_cards: [card, ...state.ref_cards].slice(0, 80) },
    });
    return { saved: true, card_id: id, summary: `已归档《${input.chapter_title}》AI 审校建议（${input.score} 分）` };
  }

  // ---------------- Agent Tools ----------------
  if (kind === 'tool' && contribution === 'novel.get_story_context') {
    const { state } = await loadState();
    return {
      success: true,
      status: 'ready',
      book: state.book,
      characters: state.characters,
      threads: state.threads,
      ref_books_summary: state.ref_books,
      ref_cards: state.ref_cards.slice(0, 20),
    };
  }

  if (kind === 'tool' && contribution === 'novel.save_reference_book') {
    const { revision, state } = await loadState();
    const bookId = `ref_${Date.now()}`;
    const chapters = (input.chapters || []).map((c, idx) => ({
      id: `rc_${idx + 1}`,
      title: c.title.trim(),
      body: c.body,
    }));
    const w1 = await nmas.data.write({ collection: 'refbooks', key: `rb_${bookId}`, expected_revision: revision, value: chapters });
    const meta = {
      id: bookId,
      title: input.title.trim(),
      author: String(input.author || '佚名').trim().slice(0, 64),
      platform: input.platform.trim(),
      genre: String(input.genre || '网文').trim().slice(0, 48),
      source_url: String(input.source_url || '').trim().slice(0, 400),
      blurb: String(input.blurb || '').trim().slice(0, 800),
      tags: Array.isArray(input.tags) ? input.tags : [],
      chapter_count: chapters.length,
      updated_at: new Date().toISOString(),
    };
    await nmas.data.write({
      collection: 'novel',
      key: 'state',
      expected_revision: w1.revision,
      value: { ...state, ref_books: [meta, ...state.ref_books].slice(0, 50) },
    });
    return { success: true, status: 'saved', book_id: bookId, chapter_count: chapters.length };
  }

  if (kind === 'tool' && contribution === 'novel.upsert_chapter_draft') {
    const { revision, state } = await loadState();
    const id = (input.id || `ch_${Date.now()}`).trim();
    const wc = countWords(input.body);
    const existing = state.book.chapters.find(c => c.id === id);
    const meta = {
      id,
      volume: (input.volume || existing?.volume || '第一卷').trim(),
      order: existing ? existing.order : state.book.chapters.length + 1,
      title: input.title.trim(),
      status: existing?.status || 'draft',
      tension: existing?.tension || 7,
      pov: existing?.pov || '',
      word_count: wc,
      summary: (input.summary || existing?.summary || '').trim().slice(0, 240),
      fs_path: existing?.fs_path ?? null,
      fs_sha256: existing?.fs_sha256 ?? null,
    };
    const nextChapters = existing ? state.book.chapters.map(c => (c.id === id ? meta : c)) : [...state.book.chapters, meta];
    const w1 = await nmas.data.write({
      collection: 'chapters',
      key: `ch_${id}`,
      expected_revision: revision,
      value: { body: input.body, beats: '', notes: '', fs_path: meta.fs_path, fs_sha256: meta.fs_sha256 },
    });
    const nextBook = { ...state.book, chapters: nextChapters, total_words: nextChapters.reduce((s, c) => s + (Number(c.word_count) || 0), 0) };
    await nmas.data.write({ collection: 'novel', key: 'state', expected_revision: w1.revision, value: { ...state, book: nextBook } });
    return { success: true, status: 'saved', id, word_count: wc };
  }

  throw new Error(`未知入口: ${kind}/${contribution}`);
}

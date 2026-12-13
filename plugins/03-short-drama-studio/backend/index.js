/**
 * 短剧开发与视频工作台联动系统 (QuickJS ES Module)
 * - 多平台短剧参考库 + 工作区视频扫描（内置播放经前端 host.media.open 实现）
 * - 秒级拉片拆解 + 一键沉淀提示词工坊
 * - 60~90 秒竖屏分集剧本编写 + AI 编剧与卡点诊断作业
 * - 一键导出标准立项包到工作区，直通 Velai Pro 视频工作台（video-production）
 */

const PLATFORMS = [
  { id: 'hongguo', name: '红果短剧', hint: '红果免费短剧 热门榜', style: '女频甜宠 / 逆袭打脸 / 强情绪爽点' },
  { id: 'douyin', name: '抖音短剧', hint: '抖音星图短剧 爆款榜', style: '黄金3秒强冲击 / 悬疑反转 / 都市微剧' },
  { id: 'kuaishou', name: '快手星芒', hint: '快手星芒短剧 热播', style: '强下沉共鸣 / 家庭伦理 / 古风权谋' },
  { id: 'wechat', name: '微信短剧', hint: '微信小游戏/短剧 热榜', style: '中老年爽剧 / 职场逆袭 / 银发情感' },
  { id: 'bilibili', name: '哔哩哔哩', hint: 'B站 精品微短剧', style: '脑洞科幻 / 动漫感叙事 / 高质量制作' },
  { id: 'overseas', name: 'ReelShort / 出海', hint: 'ReelShort DramaBox 爆款', style: '狼人 / 亿万富翁 / 契约婚姻强戏剧冲突' },
];

const DEFAULT_PROMPTS = () => [
  {
    id: 'pr_hook_3s',
    title: '黄金 3 秒开篇强钩子公式',
    category: 'hook',
    enabled: true,
    content: '第 1 镜必须在 3 秒内制造视觉或身份反差（如当众退婚/绝境反杀/巨额账单特写），禁止空镜铺垫和慢热寒暄，第一句台词直接抛出核心冲突。',
  },
  {
    id: 'pr_pacing_90s',
    title: '60-90 秒竖屏短剧三段卡点节奏',
    category: 'pacing',
    enabled: true,
    content: '单集控制在 300-420 字（约 70-90 秒）：0-10 秒抛危机，25-45 秒反派施压到极点，55-75 秒主角亮出底牌完成反转，最后 5 秒必须停在“下一秒要出大事”的强悬念台词或特写上。',
  },
  {
    id: 'pr_visual_916',
    title: '9:16 竖屏分镜与视频工作台对齐格式',
    category: 'visual',
    enabled: true,
    content: '每个场景明确标注【场景/时段】、【景别与运镜】（特写/近景/推镜）、【动作】与【台词（含情绪标注）】，方便导出后直接在视频工作台拆分成角色定妆、干声配音与分镜镜头。',
  },
];

const EMPTY_STATE = () => ({
  project: {
    title: '未命名竖屏短剧',
    genre: '都市逆袭',
    aspect_ratio: '9:16',
    target_episodes: 60,
    episode_seconds: 80,
    logline: '',
  },
  ref_dramas: [],
  prompts: DEFAULT_PROMPTS(),
  episodes: [],
  characters: [],
  scenes: [],
  props: [],
  handoff_latest: null,
});

function estimateSeconds(scriptText) {
  const chars = String(scriptText || '').replace(/\s+/g, '').length;
  return chars === 0 ? 0 : Math.max(10, Math.round(chars / 4.2));
}

async function loadState() {
  const r = await nmas.data.read({ collection: 'drama', key: 'state' });
  const base = EMPTY_STATE();
  const v = r.value && typeof r.value === 'object' ? r.value : base;
  return {
    revision: r.revision,
    state: {
      project: { ...base.project, ...(v.project || {}) },
      ref_dramas: Array.isArray(v.ref_dramas) ? v.ref_dramas : [],
      prompts: Array.isArray(v.prompts) && v.prompts.length > 0 ? v.prompts : DEFAULT_PROMPTS(),
      episodes: Array.isArray(v.episodes) ? v.episodes : [],
      characters: Array.isArray(v.characters) ? v.characters : [],
      scenes: Array.isArray(v.scenes) ? v.scenes : [],
      props: Array.isArray(v.props) ? v.props : [],
      handoff_latest: v.handoff_latest ?? null,
    },
  };
}

async function writeTextOverwrite(path, content) {
  try {
    await nmas.fs.writeText({ path, content, create_only: true });
  } catch {
    const st = await nmas.fs.stat({ path });
    if (st?.sha256) {
      await nmas.fs.writeText({ path, content, expected_sha256: st.sha256 });
    } else {
      throw new Error(`无法写入 ${path}`);
    }
  }
}

async function buildAndExportHandoff(state, revision, { briefPath = 'drama-video-brief.json', scriptPath = 'drama-script-bundle.md', doctorReport = null } = {}) {
  const fullEpisodes = [];
  for (const ep of [...state.episodes].sort((a, b) => a.ep_no - b.ep_no)) {
    const er = await nmas.data.read({ collection: 'episodes', key: `ep_${ep.id}` });
    fullEpisodes.push({
      ...ep,
      script: er.value?.script || '',
      shot_notes: er.value?.shot_notes || '',
    });
  }

  const briefObj = {
    schema: 'velai-short-drama-handoff/v1',
    exported_at: new Date().toISOString(),
    project: state.project,
    characters: state.characters,
    scenes: state.scenes,
    props: state.props,
    active_prompts: state.prompts.filter(p => p.enabled !== false).map(p => ({ title: p.title, category: p.category, content: p.content })),
    episodes_meta: fullEpisodes.map(e => ({
      ep_no: e.ep_no,
      title: e.title,
      est_seconds: e.est_seconds,
      hook_open: e.hook_open,
      climax: e.climax,
      cliffhanger: e.cliffhanger,
    })),
    doctor_report: doctorReport,
    script_bundle_file: scriptPath,
  };

  const mdLines = [
    `# 《${state.project.title}》短剧剧本与视频工作台立项包`,
    '',
    `- 题材：${state.project.genre} | 画幅：${state.project.aspect_ratio} | 目标集数：${state.project.target_episodes} 集（单集约 ${state.project.episode_seconds} 秒）`,
    `- 核心梗概：${state.project.logline || '待补充'}`,
    '',
    '## 角色定妆与配音声线表',
    ...(state.characters.length
      ? state.characters.map(c => `- **${c.name}**（${c.role || '角色'}）｜声线：${c.voice_style || '待定'}｜视觉特征：${c.visual_prompt || '待定'}`)
      : ['- 暂无角色']),
    '',
    '## 场景与道具表',
    ...(state.scenes.length ? state.scenes.map(s => `- [场景] **${s.name}**（${s.lighting || '日'}）：${s.detail || ''}`) : ['- 暂无场景']),
    ...(state.props.length ? state.props.map(p => `- [道具] **${p.name}**：${p.detail || ''}`) : []),
    '',
    ...(doctorReport ? [`## AI 卡点诊断（钩子分 ${doctorReport.hook_score}/100）`, doctorReport.pacing_notes, '', `### 视频制作建议`, doctorReport.video_ready_tips, ''] : []),
    '## 分集剧本正文',
    ...fullEpisodes.flatMap(e => [
      `### 第 ${e.ep_no} 集：${e.title}（约 ${e.est_seconds} 秒）`,
      `> 开篇钩子：${e.hook_open || '-'} ｜ 高潮：${e.climax || '-'} ｜ 尾钩：${e.cliffhanger || '-'}`,
      '',
      e.script || '（暂无正文）',
      e.shot_notes ? `\n**镜头/音效提示**：${e.shot_notes}` : '',
      '',
    ]),
  ];

  await writeTextOverwrite(briefPath, JSON.stringify(briefObj, null, 2) + '\n');
  await writeTextOverwrite(scriptPath, mdLines.join('\n'));

  const handoffLatest = {
    brief_path: briefPath,
    script_path: scriptPath,
    episode_count: fullEpisodes.length,
    exported_at: briefObj.exported_at,
    doctor_score: doctorReport?.hook_score ?? null,
  };
  await nmas.data.write({
    collection: 'drama',
    key: 'state',
    expected_revision: revision,
    value: { ...state, handoff_latest: handoffLatest },
  });
  return handoffLatest;
}

function buildDemo() {
  const ep1Script = `【场景 1 · 沈氏集团股东大会 · 日 · 内】
[特写·推镜] 一份烫金股权转让书狠狠拍在大理石长桌上。
沈浩（冷笑，居高临下）：林晚，你一个替身秘书，真以为签了三年卖身契，沈家就有你说话的份？
[近景·反打] 林晚低头整理袖口，嘴角缓缓勾起一抹冷意。
林晚（声音清冷，不疾不徐）：沈副总，您看清楚——您手里那份，是三年前的作废副本。
[中景·急摇] 大门轰然推开，两名律师护着投影大屏亮起红印公章。
林晚（起身直视镜头）：就在十分钟前，海外离岸基金已全额收购沈氏 51% 控股权。从现在起，开除谁，我说了算。
[特写·定格卡点] 沈浩脸色煞白，手机突然疯狂震动，来电显示：老爷子急电。`;

  const state = {
    project: {
      title: '逆光千金：十分钟控盘',
      genre: '都市逆袭',
      aspect_ratio: '9:16',
      target_episodes: 60,
      episode_seconds: 75,
      logline: '被当成弃子驱逐的隐忍女秘书，在股东大会当场亮出海外控股底牌，十分钟逆转百亿家族棋局。',
    },
    ref_dramas: [
      {
        id: 'rd_demo_1',
        title: '【参考拉片】都市女强股东大会逆转样本',
        platform: '红果短剧',
        genre: '都市逆袭',
        hook_3s: '0:02 股权书甩脸特写 + 当众羞辱台词直接拉满情绪',
        summary: '标准红果高转化开篇结构：压抑仅持续 20 秒，35 秒亮底牌，65 秒引入更高层级反派悬念。',
        source_url: '',
        video_path: '',
        beats: [
          { timecode: '0:03', kind: 'hook', note: '特写拍桌+身份羞辱，3秒内建立敌我阵营' },
          { timecode: '0:32', kind: 'reversal', note: '律师团推门入场，亮出 51% 控股权完成第一波爽点' },
          { timecode: '1:08', kind: 'cliffhanger', note: '幕后老爷子来电，为第 2 集更大冲突埋钩' },
        ],
      },
    ],
    prompts: DEFAULT_PROMPTS(),
    episodes: [
      {
        id: 'ep_1',
        ep_no: 1,
        title: '第 1 集：股东大会十分钟翻盘',
        status: 'draft',
        hook_open: '股权书甩桌特写，反派当众羞辱女主是替身秘书',
        climax: '海外离岸基金 51% 控股权当众公示，反派哑口无言',
        cliffhanger: '沈浩手机狂震，显示失踪三年的老爷子来电',
        est_seconds: estimateSeconds(ep1Script),
      },
    ],
    characters: [
      { id: 'dc_1', name: '林晚', role: '女主', voice_style: '清冷御姐音，语速沉稳克制，反转时略带压迫感', visual_prompt: '26岁东方女性，黑直微卷长发，剪裁利落的深墨绿西装套装，眼神冷静锐利' },
      { id: 'dc_2', name: '沈浩', role: '前期反派', voice_style: '傲慢轻佻青年男声，受挫后语调急促破音', visual_prompt: '30岁精英男，亮面深蓝西装，金色袖扣，神态倨傲' },
    ],
    scenes: [
      { id: 'ds_1', name: '沈氏集团顶层会议室', lighting: '冷色调落地窗日光', detail: '长条黑色大理石会议桌、巨幅落地玻璃窗、LED 股权投影大屏' },
    ],
    props: [
      { id: 'dp_1', name: '烫金股权转让书', detail: '封面印有沈氏徽章，内页盖有鲜红公章' },
    ],
    handoff_latest: null,
  };

  return { state, ep1Body: { script: ep1Script, shot_notes: '镜头1用低机位仰拍增强压迫感；大门推开配重低音转场音效。' } };
}

export default async function ({ kind, contribution, input }) {
  // ---------------- Actions ----------------
  if (kind === 'action' && contribution === 'drama.bootstrap') {
    const { revision, state } = await loadState();
    return { revision, platforms: PLATFORMS, ...state };
  }

  if (kind === 'action' && contribution === 'drama.project.save') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const nextProject = {
      title: input.title.trim(),
      genre: input.genre.trim(),
      aspect_ratio: input.aspect_ratio,
      target_episodes: input.target_episodes,
      episode_seconds: input.episode_seconds,
      logline: input.logline.trim(),
    };
    const w = await nmas.data.write({ collection: 'drama', key: 'state', expected_revision: revision, value: { ...state, project: nextProject } });
    return { status: 'saved', revision: w.revision };
  }

  if (kind === 'action' && contribution === 'drama.ref.save') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, id: '' };
    const id = (input.id || `rd_${Date.now()}`).trim();
    const prev = state.ref_dramas.find(d => d.id === id);
    const item = {
      id,
      title: input.title.trim(),
      platform: input.platform.trim(),
      genre: String(input.genre || prev?.genre || '都市').trim().slice(0, 48),
      hook_3s: String(input.hook_3s ?? prev?.hook_3s ?? '').trim().slice(0, 300),
      summary: String(input.summary ?? prev?.summary ?? '').trim().slice(0, 800),
      source_url: String(input.source_url ?? prev?.source_url ?? '').trim().slice(0, 400),
      video_path: String(input.video_path ?? prev?.video_path ?? '').trim().slice(0, 512),
      beats: Array.isArray(input.beats) ? input.beats : prev?.beats || [],
    };
    const next = [item, ...state.ref_dramas.filter(d => d.id !== id)].slice(0, 60);
    const w = await nmas.data.write({ collection: 'drama', key: 'state', expected_revision: revision, value: { ...state, ref_dramas: next } });
    return { status: 'saved', revision: w.revision, id };
  }

  if (kind === 'action' && contribution === 'drama.ref.add_beat') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const found = state.ref_dramas.find(d => d.id === input.drama_id);
    if (!found) return { status: 'not_found', revision };
    const beat = { timecode: input.timecode.trim(), kind: input.kind, note: input.note.trim() };
    const nextDramas = state.ref_dramas.map(d =>
      d.id === input.drama_id ? { ...d, beats: [...(d.beats || []), beat].slice(0, 40) } : d
    );
    const w = await nmas.data.write({ collection: 'drama', key: 'state', expected_revision: revision, value: { ...state, ref_dramas: nextDramas } });
    return { status: 'saved', revision: w.revision };
  }

  if (kind === 'action' && contribution === 'drama.ref.delete') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const next = state.ref_dramas.filter(d => d.id !== input.id);
    if (next.length === state.ref_dramas.length) return { status: 'not_found', revision };
    const w = await nmas.data.write({ collection: 'drama', key: 'state', expected_revision: revision, value: { ...state, ref_dramas: next } });
    return { status: 'deleted', revision: w.revision };
  }

  if (kind === 'action' && contribution === 'drama.fs.list_videos') {
    const dir = String(input.dir || '').trim();
    const res = await nmas.fs.listDir({ path: dir, limit: 100 });
    const exts = ['.mp4', '.mov', '.webm', '.mkv', '.m4v'];
    const videos = (res.entries || [])
      .filter(e => e.kind === 'file' && exts.some(ext => e.name.toLowerCase().endsWith(ext)))
      .map(e => ({
        name: e.name,
        path: dir ? `${dir}/${e.name}` : e.name,
        size_bytes: e.size_bytes ?? 0,
      }));
    return { dir, videos };
  }

  if (kind === 'action' && contribution === 'drama.prompt.save') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, id: '' };
    const id = (input.id || `pr_${Date.now()}`).trim();
    const prev = state.prompts.find(p => p.id === id);
    const card = {
      id,
      title: input.title.trim(),
      category: input.category,
      content: input.content.trim(),
      enabled: input.enabled !== undefined ? Boolean(input.enabled) : (prev ? prev.enabled !== false : true),
    };
    const next = prev ? state.prompts.map(p => (p.id === id ? card : p)) : [card, ...state.prompts].slice(0, 80);
    const w = await nmas.data.write({ collection: 'drama', key: 'state', expected_revision: revision, value: { ...state, prompts: next } });
    return { status: 'saved', revision: w.revision, id };
  }

  if (kind === 'action' && contribution === 'drama.prompt.delete') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const next = state.prompts.filter(p => p.id !== input.id);
    if (next.length === state.prompts.length) return { status: 'not_found', revision };
    const w = await nmas.data.write({ collection: 'drama', key: 'state', expected_revision: revision, value: { ...state, prompts: next } });
    return { status: 'deleted', revision: w.revision };
  }

  if (kind === 'action' && contribution === 'drama.episode.get') {
    const r = await nmas.data.read({ collection: 'episodes', key: `ep_${input.id}` });
    const v = r.value && typeof r.value === 'object' ? r.value : null;
    return { found: Boolean(v), script: v?.script || '', shot_notes: v?.shot_notes || '' };
  }

  if (kind === 'action' && contribution === 'drama.episode.save') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, est_seconds: 0 };
    const est = estimateSeconds(input.script);
    const meta = {
      id: input.id,
      ep_no: input.ep_no,
      title: input.title.trim(),
      status: input.status || 'draft',
      hook_open: input.hook_open.trim(),
      climax: input.climax.trim(),
      cliffhanger: input.cliffhanger.trim(),
      est_seconds: est,
    };
    const w1 = await nmas.data.write({
      collection: 'episodes',
      key: `ep_${input.id}`,
      expected_revision: revision,
      value: { script: input.script, shot_notes: input.shot_notes || '' },
    });
    const exists = state.episodes.some(e => e.id === input.id);
    const nextEps = (exists ? state.episodes.map(e => (e.id === input.id ? meta : e)) : [...state.episodes, meta]).sort((a, b) => a.ep_no - b.ep_no);
    const w2 = await nmas.data.write({
      collection: 'drama',
      key: 'state',
      expected_revision: w1.revision,
      value: { ...state, episodes: nextEps },
    });
    return { status: 'saved', revision: w2.revision, est_seconds: est };
  }

  if (kind === 'action' && contribution === 'drama.episode.delete') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const next = state.episodes.filter(e => e.id !== input.id);
    if (next.length === state.episodes.length) return { status: 'not_found', revision };
    const w1 = await nmas.data.delete({ collection: 'episodes', key: `ep_${input.id}`, expected_revision: revision });
    const w2 = await nmas.data.write({ collection: 'drama', key: 'state', expected_revision: w1.revision, value: { ...state, episodes: next } });
    return { status: 'deleted', revision: w2.revision };
  }

  if (kind === 'action' && contribution === 'drama.bible.save') {
    const { revision, state } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const w = await nmas.data.write({
      collection: 'drama',
      key: 'state',
      expected_revision: revision,
      value: { ...state, characters: input.characters, scenes: input.scenes, props: input.props },
    });
    return { status: 'saved', revision: w.revision };
  }

  if (kind === 'action' && contribution === 'drama.ai.script') {
    const { state } = await loadState();
    const pickedIds = Array.isArray(input.prompt_ids) && input.prompt_ids.length > 0 ? new Set(input.prompt_ids) : null;
    const activePrompts = state.prompts.filter(p => (pickedIds ? pickedIds.has(p.id) : p.enabled !== false));
    const sysMap = {
      showrunner: '你是爆款竖屏短剧总编剧。严格执行已选提示词公式，输出可直接拍摄分镜的中文短剧剧本（含景别、运镜、情绪台词与强尾钩）。',
      script_doctor: '你是短剧卡点节奏医生。精准诊断前3秒钩子力度、冲突密度、台词废话和结尾留钩问题，并给出改写示范。',
      prompt_crafter: '你是短剧爆款提示词提炼师。把用户的参考短剧拉片记录或想法，提炼成结构清晰、可重复套用的短剧编剧提示词模板。',
    };
    const userPrompt = [
      `【短剧立项】《${state.project.title}》（${state.project.genre} / ${state.project.aspect_ratio} / 单集约 ${state.project.episode_seconds} 秒）\n梗概：${state.project.logline}`,
      activePrompts.length ? `\n【已套用提示词卡片】\n${activePrompts.map((p, i) => `${i + 1}. [${p.title}] ${p.content}`).join('\n')}` : '',
      state.characters.length ? `\n【主要角色】\n${state.characters.map(c => `- ${c.name}(${c.role}): ${c.voice_style || ''} / ${c.visual_prompt || ''}`).join('\n')}` : '',
      input.current_script ? `\n【当前剧本草稿】\n${input.current_script}` : '',
      `\n【本次任务】\n${input.instruction}`,
    ].join('\n');

    const res = await nmas.ai.complete({
      request_id: input.request_id,
      role: input.role,
      system: sysMap[input.role],
      messages: [{ role: 'user', content: userPrompt }],
      temperature: input.role === 'showrunner' ? 0.72 : 0.25,
    });
    return {
      request_id: input.request_id,
      status: res?.text ? 'ok' : 'invalid_output',
      role: input.role,
      text: String(res?.text || '').slice(0, 20000),
    };
  }

  if (kind === 'action' && contribution === 'drama.fs.export_handoff') {
    const { revision, state } = await loadState();
    const briefPath = (input.brief_path || 'drama-video-brief.json').trim();
    const scriptPath = (input.script_path || 'drama-script-bundle.md').trim();
    const info = await buildAndExportHandoff(state, revision, { briefPath, scriptPath });
    return {
      exported: true,
      brief_path: info.brief_path,
      script_path: info.script_path,
      episode_count: info.episode_count,
      summary: `已导出 ${info.episode_count} 集短剧立项包（${info.brief_path} & ${info.script_path}），可一键去视频工作台开发。`,
    };
  }

  if (kind === 'action' && contribution === 'drama.seed_demo') {
    const { revision } = await loadState();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const demo = buildDemo();
    const w1 = await nmas.data.write({ collection: 'episodes', key: 'ep_ep_1', expected_revision: revision, value: demo.ep1Body });
    const w2 = await nmas.data.write({ collection: 'drama', key: 'state', expected_revision: w1.revision, value: demo.state });
    return { status: 'seeded', revision: w2.revision };
  }

  // ---------------- Workbench Job Stages ----------------
  if (kind === 'action' && contribution === 'drama.job.ai_doctor') {
    const schema = {
      type: 'object',
      additionalProperties: false,
      required: ['hook_score', 'pacing_notes', 'video_ready_tips'],
      properties: {
        hook_score: { type: 'integer', minimum: 0, maximum: 100 },
        pacing_notes: { type: 'string', maxLength: 2800 },
        video_ready_tips: { type: 'string', maxLength: 1800 },
      },
    };
    const res = await nmas.ai.complete({
      request_id: input.request_id,
      system: '你是专业竖屏短剧监制。请评估剧本的黄金3秒钩子强度、60-90秒节奏密度，并给出进入视频工作台制作分镜与配音的关键注意事项。',
      messages: [{ role: 'user', content: `短剧：《${input.project_title}》\n\n剧本节选：\n${input.script_excerpt}` }],
      json_schema: schema,
      temperature: 0.2,
    });
    const obj = res?.json;
    if (!obj || typeof obj.pacing_notes !== 'string') {
      return { request_id: input.request_id, status: 'invalid_output', hook_score: 0, pacing_notes: '', video_ready_tips: '' };
    }
    return {
      request_id: input.request_id,
      status: 'ok',
      hook_score: obj.hook_score ?? 80,
      pacing_notes: obj.pacing_notes.slice(0, 3000),
      video_ready_tips: String(obj.video_ready_tips || '建议按角色声线表完成定妆干声后再拆镜。').slice(0, 2000),
    };
  }

  if (kind === 'action' && contribution === 'drama.job.export_package') {
    const { revision, state } = await loadState();
    const info = await buildAndExportHandoff(state, revision, {
      doctorReport: {
        hook_score: input.hook_score,
        pacing_notes: input.pacing_notes,
        video_ready_tips: input.video_ready_tips,
      },
    });
    return {
      exported: true,
      brief_path: info.brief_path,
      summary: `AI 钩子评分 ${input.hook_score}/100，已写入立项包 ${info.brief_path}`,
    };
  }

  // ---------------- Agent Tools ----------------
  if (kind === 'tool' && contribution === 'drama.get_project_context') {
    const { state } = await loadState();
    return {
      success: true,
      status: 'ready',
      project: state.project,
      enabled_prompts: state.prompts.filter(p => p.enabled !== false),
      ref_dramas: state.ref_dramas.slice(0, 20),
      episodes: state.episodes,
      characters: state.characters,
      scenes: state.scenes,
    };
  }

  if (kind === 'tool' && contribution === 'drama.save_reference_drama') {
    const { revision, state } = await loadState();
    const id = `rd_${Date.now()}`;
    const item = {
      id,
      title: input.title.trim(),
      platform: input.platform.trim(),
      genre: String(input.genre || '短剧').trim().slice(0, 48),
      hook_3s: String(input.hook_3s || '').trim().slice(0, 300),
      summary: String(input.summary || '').trim().slice(0, 800),
      source_url: String(input.source_url || '').trim().slice(0, 400),
      video_path: String(input.video_path || '').trim().slice(0, 512),
      beats: [],
    };
    await nmas.data.write({
      collection: 'drama',
      key: 'state',
      expected_revision: revision,
      value: { ...state, ref_dramas: [item, ...state.ref_dramas].slice(0, 60) },
    });
    return { success: true, status: 'saved', id };
  }

  if (kind === 'tool' && contribution === 'drama.add_prompt_card') {
    const { revision, state } = await loadState();
    const id = `pr_${Date.now()}`;
    const card = {
      id,
      title: input.title.trim(),
      category: input.category,
      content: input.content.trim(),
      enabled: true,
    };
    await nmas.data.write({
      collection: 'drama',
      key: 'state',
      expected_revision: revision,
      value: { ...state, prompts: [card, ...state.prompts].slice(0, 80) },
    });
    return { success: true, status: 'saved', id };
  }

  if (kind === 'tool' && contribution === 'drama.upsert_episode_script') {
    const { revision, state } = await loadState();
    const id = (input.id || `ep_${input.ep_no}_${Date.now()}`).trim();
    const est = estimateSeconds(input.script);
    const meta = {
      id,
      ep_no: input.ep_no,
      title: input.title.trim(),
      status: 'draft',
      hook_open: String(input.hook_open || '').trim().slice(0, 300),
      climax: String(input.climax || '').trim().slice(0, 300),
      cliffhanger: String(input.cliffhanger || '').trim().slice(0, 300),
      est_seconds: est,
    };
    const w1 = await nmas.data.write({
      collection: 'episodes',
      key: `ep_${id}`,
      expected_revision: revision,
      value: { script: input.script, shot_notes: '' },
    });
    const exists = state.episodes.some(e => e.id === id);
    const nextEps = (exists ? state.episodes.map(e => (e.id === id ? meta : e)) : [...state.episodes, meta]).sort((a, b) => a.ep_no - b.ep_no);
    await nmas.data.write({ collection: 'drama', key: 'state', expected_revision: w1.revision, value: { ...state, episodes: nextEps } });
    return { success: true, status: 'saved', id, est_seconds: est };
  }

  throw new Error(`未知入口: ${kind}/${contribution}`);
}

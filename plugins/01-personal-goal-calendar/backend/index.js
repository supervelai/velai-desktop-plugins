/**
 * 个人目标规划与日历提醒助手 (QuickJS ES Module)
 * - 免费用户零门槛完整本地使用（目标 OKR / 月历排程 / 周期提醒 / 习惯打卡 / 周期复盘）
 * - Pro 用户深度联动小澜助手与 IM 通道（飞书/钉钉/QQ），支持自然语言建日程、打卡与早晚报推送
 */

const DEFAULT_IM_CONFIG = {
  channel_hint: '飞书 / 钉钉 / QQ（小澜通道）',
  morning_brief_time: '08:30',
  evening_review_time: '21:30',
  remind_before_minutes: 15,
};

const EMPTY_DOC = () => ({
  goals: [],
  events: [],
  reminders: [],
  reviews: [],
  im_config: { ...DEFAULT_IM_CONFIG },
});

function todayStr(override) {
  if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) return override;
  return new Date().toISOString().slice(0, 10);
}

function addDays(dateIso, delta) {
  const d = new Date(`${dateIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

async function loadDoc() {
  const r = await nmas.data.read({ collection: 'planner', key: 'state' });
  const base = EMPTY_DOC();
  const v = r.value && typeof r.value === 'object' ? r.value : base;
  return {
    revision: r.revision,
    doc: {
      goals: Array.isArray(v.goals) ? v.goals : [],
      events: Array.isArray(v.events) ? v.events : [],
      reminders: Array.isArray(v.reminders) ? v.reminders : [],
      reviews: Array.isArray(v.reviews) ? v.reviews : [],
      im_config: { ...DEFAULT_IM_CONFIG, ...(v.im_config || {}) },
    },
  };
}

function computeStats(doc, today) {
  const activeGoals = doc.goals.filter(g => g.status === 'active' || g.status === 'at_risk');
  const avg = activeGoals.length
    ? Math.round((activeGoals.reduce((s, g) => s + (Number(g.progress) || 0), 0) / activeGoals.length) * 10) / 10
    : 0;
  const todayEvents = doc.events.filter(e => e.date === today);
  const overdueTasks = doc.events.filter(e => !e.done && e.date < today).length;
  const doneToday = todayEvents.filter(e => e.done).length;
  const activeReminders = doc.reminders.filter(r => r.enabled !== false).length;
  return {
    active_goals: activeGoals.length,
    avg_goal_progress: avg,
    today_events: todayEvents.length,
    overdue_tasks: overdueTasks,
    done_today: doneToday,
    active_reminders: activeReminders,
  };
}

function buildDemoDoc(today) {
  const tomorrow = addDays(today, 1);
  const in3 = addDays(today, 3);
  const in7 = addDays(today, 7);
  return {
    goals: [
      {
        id: 'goal_q1',
        title: '完成个人副业产品 V1 上线与首批 100 位种子用户',
        horizon: 'quarter',
        category: '事业成长',
        target_date: addDays(today, 45),
        progress: 62,
        status: 'active',
        key_results: 'KR1: 完成核心功能并发布开源版\nKR2: 产出 10 篇实战教程\nKR3: 收集 30 条真实用户反馈',
      },
      {
        id: 'goal_health',
        title: '建立规律运动与早睡习惯（每周运动 4 次）',
        horizon: 'month',
        category: '健康生活',
        target_date: addDays(today, 20),
        progress: 75,
        status: 'active',
        key_results: 'KR1: 每周跑步或力量训练 ≥ 4 次\nKR2: 23:30 前入睡达标率 ≥ 80%',
      },
    ],
    events: [
      { id: 'ev_1', title: '梳理本周关键交付清单与优先级', date: today, start_time: '09:30', end_time: '10:30', kind: 'task', priority: 'high', goal_id: 'goal_q1', done: false, remind_im: true, note: '优先推进阻塞项' },
      { id: 'ev_2', title: '产品评审与用户反馈同步会', date: today, start_time: '15:00', end_time: '16:00', kind: 'event', priority: 'high', goal_id: 'goal_q1', done: false, remind_im: true, note: '提前 15 分钟发 IM 提醒' },
      { id: 'ev_3', title: '晚间 5 公里慢跑', date: today, start_time: '19:30', end_time: '20:15', kind: 'task', priority: 'medium', goal_id: 'goal_health', done: false, remind_im: false, note: '' },
      { id: 'ev_4', title: '发布新版开源插件与更新文档', date: tomorrow, start_time: '14:00', end_time: '16:00', kind: 'milestone', priority: 'high', goal_id: 'goal_q1', done: false, remind_im: true, note: '' },
      { id: 'ev_5', title: '整理月度复盘与下月目标', date: in3, start_time: '20:00', end_time: '21:00', kind: 'event', priority: 'medium', goal_id: null, done: false, remind_im: true, note: '' },
      { id: 'ev_6', title: '种子用户访谈（第 2 批）', date: in7, start_time: '10:00', end_time: '11:30', kind: 'event', priority: 'medium', goal_id: 'goal_q1', done: false, remind_im: true, note: '' },
    ],
    reminders: [
      { id: 'rem_1', title: '每日晨报：核对今日 3 件核心大事', time: '08:30', repeat: 'daily', im_push: true, enabled: true, streak: 6, last_checkin: addDays(today, -1) },
      { id: 'rem_2', title: '英语精读 / 技术阅读 30 分钟', time: '21:00', repeat: 'daily', im_push: true, enabled: true, streak: 4, last_checkin: addDays(today, -1) },
      { id: 'rem_3', title: '周日晚上 8 点做周复盘与下周排期', time: '20:00', repeat: 'weekly', im_push: true, enabled: true, streak: 3, last_checkin: null },
    ],
    reviews: [
      { id: 'rev_demo', title: '上周执行复盘', content: '核心交付推进顺利；下周需减少碎片会议，把上午 9:00-11:30 固定为深度工作块。', created_at: new Date().toISOString() },
    ],
    im_config: { ...DEFAULT_IM_CONFIG },
  };
}

export default async function ({ kind, contribution, input }) {
  // ---------------- Actions ----------------
  if (kind === 'action' && contribution === 'planner.bootstrap') {
    const { revision, doc } = await loadDoc();
    const today = todayStr(input?.today);
    return {
      revision,
      today,
      goals: doc.goals,
      events: doc.events.slice().sort((a, b) => `${a.date} ${a.start_time || '99:99'}`.localeCompare(`${b.date} ${b.start_time || '99:99'}`)),
      reminders: doc.reminders,
      reviews: doc.reviews,
      im_config: doc.im_config,
      stats: computeStats(doc, today),
    };
  }

  if (kind === 'action' && contribution === 'planner.goal.save') {
    const { revision, doc } = await loadDoc();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, id: input.id || '' };
    const id = (input.id || `goal_${Date.now()}`).trim();
    const item = {
      id,
      title: input.title.trim(),
      horizon: input.horizon,
      category: String(input.category || '个人成长').trim().slice(0, 32),
      target_date: String(input.target_date || '').trim().slice(0, 16),
      progress: input.progress,
      status: input.status,
      key_results: String(input.key_results || '').trim().slice(0, 800),
    };
    const nextGoals = doc.goals.filter(g => g.id !== id);
    nextGoals.unshift(item);
    const w = await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, goals: nextGoals.slice(0, 60) } });
    return { status: 'saved', revision: w.revision, id };
  }

  if (kind === 'action' && contribution === 'planner.goal.delete') {
    const { revision, doc } = await loadDoc();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const nextGoals = doc.goals.filter(g => g.id !== input.id);
    if (nextGoals.length === doc.goals.length) return { status: 'not_found', revision };
    const w = await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, goals: nextGoals } });
    return { status: 'deleted', revision: w.revision };
  }

  if (kind === 'action' && contribution === 'planner.event.save') {
    const { revision, doc } = await loadDoc();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, id: input.id || '' };
    const id = (input.id || `ev_${Date.now()}`).trim();
    const item = {
      id,
      title: input.title.trim(),
      date: input.date,
      start_time: String(input.start_time || '').trim().slice(0, 8),
      end_time: String(input.end_time || '').trim().slice(0, 8),
      kind: input.kind || 'task',
      priority: input.priority || 'medium',
      goal_id: input.goal_id ?? null,
      done: Boolean(input.done),
      remind_im: Boolean(input.remind_im),
      note: String(input.note || '').trim().slice(0, 400),
    };
    const nextEvents = doc.events.filter(e => e.id !== id);
    nextEvents.push(item);
    const w = await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, events: nextEvents.slice(-400) } });
    return { status: 'saved', revision: w.revision, id };
  }

  if (kind === 'action' && contribution === 'planner.event.toggle') {
    const { revision, doc } = await loadDoc();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, done: false };
    let found = false;
    let done = false;
    const nextEvents = doc.events.map(e => {
      if (e.id === input.id) {
        found = true;
        done = !e.done;
        return { ...e, done };
      }
      return e;
    });
    if (!found) return { status: 'not_found', revision, done: false };
    const w = await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, events: nextEvents } });
    return { status: 'updated', revision: w.revision, done };
  }

  if (kind === 'action' && contribution === 'planner.event.delete') {
    const { revision, doc } = await loadDoc();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const nextEvents = doc.events.filter(e => e.id !== input.id);
    if (nextEvents.length === doc.events.length) return { status: 'not_found', revision };
    const w = await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, events: nextEvents } });
    return { status: 'deleted', revision: w.revision };
  }

  if (kind === 'action' && contribution === 'planner.reminder.save') {
    const { revision, doc } = await loadDoc();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, id: input.id || '' };
    const id = (input.id || `rem_${Date.now()}`).trim();
    const prev = doc.reminders.find(r => r.id === id);
    const item = {
      id,
      title: input.title.trim(),
      time: input.time.trim(),
      repeat: input.repeat,
      im_push: input.im_push !== undefined ? Boolean(input.im_push) : true,
      enabled: input.enabled !== undefined ? Boolean(input.enabled) : true,
      streak: prev?.streak ?? 0,
      last_checkin: prev?.last_checkin ?? null,
    };
    const nextReminders = doc.reminders.filter(r => r.id !== id);
    nextReminders.unshift(item);
    const w = await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, reminders: nextReminders.slice(0, 60) } });
    return { status: 'saved', revision: w.revision, id };
  }

  if (kind === 'action' && contribution === 'planner.reminder.checkin') {
    const { revision, doc } = await loadDoc();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, streak: 0 };
    const target = doc.reminders.find(r => r.id === input.id);
    if (!target) return { status: 'not_found', revision, streak: 0 };
    if (target.last_checkin === input.date) {
      return { status: 'already_done', revision, streak: target.streak || 0 };
    }
    const nextStreak = (target.streak || 0) + 1;
    const nextReminders = doc.reminders.map(r => (r.id === input.id ? { ...r, streak: nextStreak, last_checkin: input.date } : r));
    const w = await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, reminders: nextReminders } });
    return { status: 'checked_in', revision: w.revision, streak: nextStreak };
  }

  if (kind === 'action' && contribution === 'planner.im_config.save') {
    const { revision, doc } = await loadDoc();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const im_config = {
      channel_hint: input.channel_hint.trim() || DEFAULT_IM_CONFIG.channel_hint,
      morning_brief_time: input.morning_brief_time.trim() || '08:30',
      evening_review_time: input.evening_review_time.trim() || '21:30',
      remind_before_minutes: input.remind_before_minutes,
    };
    const w = await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, im_config } });
    return { status: 'saved', revision: w.revision };
  }

  if (kind === 'action' && contribution === 'planner.review.save') {
    const { revision, doc } = await loadDoc();
    if (input.expected_revision !== revision) return { status: 'conflict', revision, affected: 0 };
    if (input.mode === 'rollover_overdue') {
      const today = todayStr();
      const targetDate = input.target_date || addDays(today, 1);
      let affected = 0;
      const nextEvents = doc.events.map(e => {
        if (!e.done && e.date < today) {
          affected += 1;
          return { ...e, date: targetDate };
        }
        return e;
      });
      const w = await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, events: nextEvents } });
      return { status: 'rolled_over', revision: w.revision, affected };
    }
    const title = String(input.title || '').trim();
    const content = String(input.content || '').trim();
    if (!title || !content) return { status: 'invalid_input', revision, affected: 0 };
    const nextReviews = [{ id: `rev_${Date.now()}`, title, content, created_at: new Date().toISOString() }, ...doc.reviews].slice(0, 50);
    const w = await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, reviews: nextReviews } });
    return { status: 'saved', revision: w.revision, affected: 1 };
  }

  if (kind === 'action' && contribution === 'planner.seed_demo') {
    const { revision } = await loadDoc();
    if (input.expected_revision !== revision) return { status: 'conflict', revision };
    const demo = buildDemoDoc(todayStr(input.today));
    const w = await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: demo });
    return { status: 'seeded', revision: w.revision };
  }

  // ---------------- Agent Tools (Velai Pro 小澜助手 / IM 双向联动) ----------------
  if (kind === 'tool' && contribution === 'planner.get_agenda') {
    const { doc } = await loadDoc();
    const start = todayStr(input?.date);
    const days = input?.days || 7;
    const end = addDays(start, days - 1);
    return {
      success: true,
      status: 'ready',
      date: start,
      goals: doc.goals,
      upcoming_events: doc.events
        .filter(e => e.date >= start && e.date <= end)
        .sort((a, b) => `${a.date} ${a.start_time || '99:99'}`.localeCompare(`${b.date} ${b.start_time || '99:99'}`)),
      overdue_events: doc.events.filter(e => !e.done && e.date < start),
      reminders: doc.reminders.filter(r => r.enabled !== false),
    };
  }

  if (kind === 'tool' && contribution === 'planner.quick_add') {
    const { revision, doc } = await loadDoc();
    const date = todayStr(input.date);
    if (input.entry_type === 'reminder') {
      const id = `rem_${Date.now()}`;
      const item = {
        id,
        title: input.title.trim(),
        time: String(input.time || '09:00').trim(),
        repeat: input.repeat || 'daily',
        im_push: input.im_push !== undefined ? Boolean(input.im_push) : true,
        enabled: true,
        streak: 0,
        last_checkin: null,
      };
      await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, reminders: [item, ...doc.reminders].slice(0, 60) } });
      return { success: true, status: 'created', id, summary: `已添加${item.repeat}提醒「${item.title}」（${item.time}）` };
    }
    const id = `ev_${Date.now()}`;
    const item = {
      id,
      title: input.title.trim(),
      date,
      start_time: String(input.time || '').trim().slice(0, 8),
      end_time: '',
      kind: input.entry_type === 'event' ? 'event' : 'task',
      priority: input.priority || 'medium',
      goal_id: input.goal_id ?? null,
      done: false,
      remind_im: input.im_push !== undefined ? Boolean(input.im_push) : true,
      note: String(input.note || '').trim().slice(0, 400),
    };
    await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, events: [...doc.events, item].slice(-400) } });
    return { success: true, status: 'created', id, summary: `已添加 ${date} ${item.start_time || '全天'}「${item.title}」` };
  }

  if (kind === 'tool' && contribution === 'planner.checkin') {
    const { revision, doc } = await loadDoc();
    const q = input.query.trim().toLowerCase();
    const date = todayStr(input.date);
    if (input.target_type === 'event') {
      const target = doc.events.find(e => e.id === input.query || e.title.toLowerCase().includes(q));
      if (!target) return { success: false, status: 'not_found', matched: false, message: `未找到匹配「${input.query}」的日程或待办` };
      const nextEvents = doc.events.map(e => (e.id === target.id ? { ...e, done: true } : e));
      await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, events: nextEvents } });
      return { success: true, status: 'ok', matched: true, message: `已完成「${target.title}」` };
    }
    if (input.target_type === 'reminder') {
      const target = doc.reminders.find(r => r.id === input.query || r.title.toLowerCase().includes(q));
      if (!target) return { success: false, status: 'not_found', matched: false, message: `未找到匹配「${input.query}」的提醒/习惯` };
      const nextStreak = target.last_checkin === date ? target.streak || 0 : (target.streak || 0) + 1;
      const nextReminders = doc.reminders.map(r => (r.id === target.id ? { ...r, streak: nextStreak, last_checkin: date } : r));
      await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, reminders: nextReminders } });
      return { success: true, status: 'ok', matched: true, message: `已打卡「${target.title}」，当前连续 ${nextStreak} 次` };
    }
    const target = doc.goals.find(g => g.id === input.query || g.title.toLowerCase().includes(q));
    if (!target) return { success: false, status: 'not_found', matched: false, message: `未找到匹配「${input.query}」的目标` };
    const progress = input.progress !== undefined ? input.progress : Math.min(100, (Number(target.progress) || 0) + 10);
    const nextGoals = doc.goals.map(g => (g.id === target.id ? { ...g, progress, status: progress >= 100 ? 'completed' : g.status } : g));
    await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, goals: nextGoals } });
    return { success: true, status: 'ok', matched: true, message: `目标「${target.title}」进度已更新为 ${progress}%` };
  }

  if (kind === 'tool' && contribution === 'planner.reschedule') {
    const { revision, doc } = await loadDoc();
    const q = input.query.trim().toLowerCase();
    const target = doc.events.find(e => e.id === input.query || e.title.toLowerCase().includes(q));
    if (!target) return { success: false, status: 'not_found', matched: false, message: `未找到匹配「${input.query}」的日程` };
    const nextEvents = doc.events.map(e =>
      e.id === target.id ? { ...e, date: input.new_date, start_time: input.new_time !== undefined ? input.new_time : e.start_time } : e,
    );
    await nmas.data.write({ collection: 'planner', key: 'state', expected_revision: revision, value: { ...doc, events: nextEvents } });
    return { success: true, status: 'ok', matched: true, message: `已将「${target.title}」改期至 ${input.new_date} ${input.new_time || target.start_time || ''}`.trim() };
  }

  if (kind === 'tool' && contribution === 'planner.get_im_digest') {
    const { doc } = await loadDoc();
    const date = todayStr(input?.date);
    const mode = input?.kind || 'morning';
    const todayItems = doc.events
      .filter(e => e.date === date)
      .sort((a, b) => (a.start_time || '99:99').localeCompare(b.start_time || '99:99'));
    const overdue = doc.events.filter(e => !e.done && e.date < date);
    const activeGoals = doc.goals.filter(g => g.status === 'active' || g.status === 'at_risk');
    const activeRems = doc.reminders.filter(r => r.enabled !== false && r.im_push);
    const lines = [
      mode === 'morning' ? `### 📅 ${date} 个人早报与日程提醒` : `### 🌙 ${date} 晚间进度复盘`,
      '',
      `**今日日程与待办（${todayItems.length} 项）**`,
      ...(todayItems.length
        ? todayItems.map(e => `- [${e.done ? 'x' : ' '}] ${e.start_time ? `${e.start_time} ` : ''}${e.title}${e.priority === 'high' ? ' 🔥' : ''}`)
        : ['- 今日暂无排期']),
      '',
      ...(overdue.length ? [`**⚠️ 逾期未完成（${overdue.length} 项）**`, ...overdue.slice(0, 5).map(e => `- (${e.date}) ${e.title}`), ''] : []),
      `**🎯 核心目标进展（${activeGoals.length} 项）**`,
      ...(activeGoals.length ? activeGoals.map(g => `- ${g.title}：**${g.progress}%**`) : ['- 暂无活跃目标']),
      '',
      `**⏰ 启用 IM 推送的周期提醒（${activeRems.length} 项）**`,
      ...(activeRems.length ? activeRems.map(r => `- ${r.time}（${r.repeat}）${r.title} · 连续 ${r.streak || 0} 次`) : ['- 暂无']),
    ];
    return {
      success: true,
      status: 'ready',
      date,
      channel_hint: doc.im_config.channel_hint,
      markdown: lines.join('\n').slice(0, 4000),
    };
  }

  throw new Error(`未知入口: ${kind}/${contribution}`);
}

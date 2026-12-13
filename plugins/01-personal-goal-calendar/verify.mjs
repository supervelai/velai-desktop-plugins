import assert from 'node:assert/strict';

export async function verify({ createHarness }) {
  const h = await createHarness();
  const today = '2026-12-13';

  const init = await h.action('planner.bootstrap', { today });
  assert.equal(init.goals.length, 0);

  const seeded = await h.action('planner.seed_demo', { expected_revision: init.revision, today });
  assert.equal(seeded.status, 'seeded');

  const b1 = await h.action('planner.bootstrap', { today });
  assert.equal(b1.goals.length, 2);
  assert.ok(b1.events.length >= 4);

  // Add event via Agent Tool (IM quick capture)
  const qa = await h.tool('planner.quick_add', {
    entry_type: 'event',
    title: '给客户发 Q1 方案',
    date: '2026-12-14',
    time: '15:00',
    priority: 'high',
    im_push: true,
  });
  assert.equal(qa.status, 'created');

  // Reschedule via Agent Tool
  const resched = await h.tool('planner.reschedule', {
    query: '客户发 Q1 方案',
    new_date: '2026-12-15',
    new_time: '10:00',
  });
  assert.equal(resched.matched, true);

  // Check-in reminder via Agent Tool
  const ci = await h.tool('planner.checkin', {
    target_type: 'reminder',
    query: '英语精读',
    date: today,
  });
  assert.equal(ci.matched, true);
  assert.ok(ci.message.includes('5'));

  // IM Digest for 小澜助手推送
  const digest = await h.tool('planner.get_im_digest', { date: today, kind: 'morning' });
  assert.ok(digest.markdown.includes(today));
  assert.ok(digest.markdown.includes('核心目标进展'));
}

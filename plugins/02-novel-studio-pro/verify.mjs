import assert from 'node:assert/strict';

export async function verify({ createHarness }) {
  const aiReq1 = '33333333-3333-4333-8333-333333333333';
  const aiReq2 = '44444444-4444-4444-8444-444444444444';
  const h = await createHarness({
    fsInitial: {
      'ref-sample.txt': '第一章 雨夜客栈\n风雪封门，一位背负黑匣的剑客推开了客栈木门。',
    },
    aiMock: {
      complete(req) {
        if (req.request_id === aiReq2) {
          return {
            model: 'mock/reasoning',
            text: null,
            json: { score: 88, feedback: '开篇悬念感极强，建议在第 3 段增加人物生理细节。' },
            input_tokens: 150,
            output_tokens: 90,
            cost_microcredits: 10,
          };
        }
        return {
          model: 'mock/balanced',
          text: '【拆书结构卡】开篇 150 字即用封闭空间与反常物件建立强悬念，节奏干净利落。',
          json: null,
          input_tokens: 120,
          output_tokens: 60,
          cost_microcredits: 8,
        };
      },
    },
  });

  const init = await h.action('novel.bootstrap', {});
  assert.ok(init.platforms.length >= 6);
  const seeded = await h.action('novel.seed_demo', { expected_revision: init.revision });
  assert.equal(seeded.status, 'seeded');

  // Import local reference novel from project workspace (no MCP needed)
  const b1 = await h.action('novel.bootstrap', {});
  const imp = await h.action('novel.fs.import_ref', {
    expected_revision: b1.revision,
    path: 'ref-sample.txt',
    platform: '番茄小说',
  });
  assert.equal(imp.status, 'imported');
  assert.ok(imp.word_count > 10);

  // Save reference book via Agent Tool (assistant web search -> shelf)
  const refTool = await h.tool('novel.save_reference_book', {
    title: '夜行诡事录',
    author: '测试作者',
    platform: '起点中文网',
    genre: '悬疑',
    chapters: [{ title: '第 1 章 纸人敲门', body: '子时刚过，门环连响三声。' }],
  });
  assert.equal(refTool.status, 'saved');
  assert.equal(refTool.chapter_count, 1);

  const rb = await h.action('novel.refbook.get', { book_id: refTool.book_id });
  assert.equal(rb.found, true);
  assert.equal(rb.chapters.length, 1);

  // Foreground AI breakdown (velaiWorkflow)
  const aiRes = await h.action('novel.ai.write_with_ref', {
    request_id: aiReq1,
    mode: 'breakdown',
    prompt: '提炼这段开篇的钩子结构',
    reference_excerpt: rb.chapters[0].body,
  });
  assert.equal(aiRes.status, 'ok');

  // Export chapter to workspace Markdown
  const exp = await h.action('novel.fs.export_chapter', { id: 'ch_1', path: 'ch01.md', create_only: true });
  assert.equal(exp.status, 'exported');
  assert.ok(h.getFsFile('ch01.md').includes('钟鼓楼无头笺'));

  // Run local audit pipeline + new AI review pipeline with input:"previous"
  const s1 = await h.jobStage('novel.job.scan_canon', {});
  assert.equal(s1.ok, true);
  const s2 = await h.jobStage('novel.job.export_report', {});
  assert.equal(s2.exported, true);

  const aiStage1 = await h.jobStage(
    'novel.job.ai_review',
    { request_id: aiReq2, chapter_title: '第 1 章 钟鼓楼无头笺', draft_excerpt: '暮鼓第八百声沉入长安的秋雨里...' },
    { ai: true },
  );
  assert.equal(aiStage1.status, 'ok');
  const aiStage2 = await h.jobStage('novel.job.save_review', aiStage1);
  assert.equal(aiStage2.saved, true);
}

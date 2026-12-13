import assert from 'node:assert/strict';

export async function verify({ createHarness }) {
  const aiReq1 = '44444444-4444-4444-8444-444444444444';
  const aiReq2 = '55555555-5555-4555-8555-555555555555';
  const h = await createHarness({
    fsInitial: {
      'refs/sample_hook.mp4': 'mock-mp4-binary-placeholder',
    },
    aiMock: {
      complete(req) {
        if (req.request_id === aiReq2) {
          return {
            model: 'mock/reasoning',
            text: null,
            json: {
              hook_score: 91,
              pacing_notes: '前3秒拍桌特写冲突到位，35秒控股权反转干脆。',
              video_ready_tips: '建议优先在视频工作台锁定林晚与沈浩两套角色立绘与清冷御姐干声。',
            },
            input_tokens: 160,
            output_tokens: 95,
            cost_microcredits: 12,
          };
        }
        return {
          model: 'mock/balanced',
          text: '【场景 1】\n[特写] 林晚将合同反扣桌面。\n林晚：游戏现在才开始。',
          json: null,
          input_tokens: 120,
          output_tokens: 70,
          cost_microcredits: 9,
        };
      },
    },
  });

  // 1. Seed demo & bootstrap
  const init = await h.action('drama.bootstrap', {});
  assert.equal(init.platforms.length, 6);
  const seeded = await h.action('drama.seed_demo', { expected_revision: init.revision });
  assert.equal(seeded.status, 'seeded');

  // 2. Scan workspace local videos for built-in playback
  const vids = await h.action('drama.fs.list_videos', { dir: 'refs' });
  assert.equal(vids.videos.length, 1);
  assert.equal(vids.videos[0].path, 'refs/sample_hook.mp4');

  // 3. Add beat & prompt card via action + tool
  const b1 = await h.action('drama.bootstrap', {});
  const beatRes = await h.action('drama.ref.add_beat', {
    expected_revision: b1.revision,
    drama_id: 'rd_demo_1',
    timecode: '0:45',
    kind: 'visual',
    note: '律师团逆光入场推镜',
  });
  assert.equal(beatRes.status, 'saved');

  const prRes = await h.tool('drama.add_prompt_card', {
    title: '逆光出场镜头公式',
    category: 'visual',
    content: '关键人物亮底牌时使用低机位逆光推镜配重低音转场。',
  });
  assert.equal(prRes.status, 'saved');
  assert.equal(prRes.success, true);

  // 4. AI script generation
  const aiRes = await h.action('drama.ai.script', {
    request_id: aiReq1,
    role: 'showrunner',
    instruction: '续写第 2 集开篇 15 秒强反转',
  });
  assert.equal(aiRes.status, 'ok');
  assert.ok(aiRes.text.includes('林晚'));

  // 5. Export handoff package to workspace
  const exp = await h.action('drama.fs.export_handoff', {});
  assert.equal(exp.exported, true);
  assert.equal(exp.episode_count, 1);
  assert.ok(h.getFsFile('drama-video-brief.json').includes('velai-short-drama-handoff/v1'));
  assert.ok(h.getFsFile('drama-script-bundle.md').includes('逆光千金'));

  // 6. Two-stage AI workbench job (ai: true -> input: "previous")
  const stage1 = await h.jobStage(
    'drama.job.ai_doctor',
    {
      request_id: aiReq2,
      project_title: '逆光千金：十分钟控盘',
      script_excerpt: '林晚在股东大会十分钟逆转控股权。',
    },
    { ai: true },
  );
  assert.equal(stage1.status, 'ok');
  assert.equal(stage1.hook_score, 91);

  const stage2 = await h.jobStage('drama.job.export_package', stage1);
  assert.equal(stage2.exported, true);
  assert.ok(h.getFsFile('drama-video-brief.json').includes('91'));
}

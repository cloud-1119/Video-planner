import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject, refreshClipInfo } from './projectCommands';
import { createFromTemplate } from './storyboardCommands';

describe('node summaries follow the .md files', () => {
  // spectra-scenario: storyboard-flowchart / External edit appears after focus
  it('picks up an external edit on refresh', async () => {
    const s = new MemoryStorage();
    const r = await createProject(s, 't');
    if (!r.ok) throw new Error(r.error);
    await createFromTemplate(r.store);
    const id = r.store.state.project.clips[0].id;
    expect(r.store.state.clipInfo[id].summary.effect).toBeNull();
    await s.writeText('storyboards/S01.md', '### 特效\n粒子爆散\n');
    await refreshClipInfo(r.store);
    expect(r.store.state.clipInfo[id].summary.effect).toBe('粒子爆散');
  });
});

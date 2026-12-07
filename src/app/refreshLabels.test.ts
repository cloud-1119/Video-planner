import { describe, it, expect } from 'vitest';
import { MemoryStorage } from '../storage/memoryStorage';
import { createProject, refreshClipInfo } from './projectCommands';
import { createFromTemplate } from './storyboardCommands';
import { writeMd } from '../md/frontmatter';

describe('refreshClipInfo', () => {
  // spectra-scenario: storyboard-tracks / External edit updates the label
  it('picks up a title changed by another tool and a deleted file', async () => {
    const s = new MemoryStorage();
    const r = await createProject(s, 't');
    if (!r.ok) throw new Error(r.error);
    const store = r.store;
    const id = (await createFromTemplate(store, { trackId: store.state.project.tracks[0].id, start: 0 }))!;
    const path = store.state.project.clips[0].mdPath;
    await s.writeText(path, writeMd(await s.readText(path), { title: '副歌爆發', body: '# x\n' }));
    await refreshClipInfo(store);
    expect(store.state.clipInfo[id]).toEqual({ label: 'S01 副歌爆發', missing: false, summary: { scene: null, effect: null, transition: null } });
    (s as unknown as { files: Map<string, unknown> }).files.delete(path);
    await refreshClipInfo(store);
    expect(store.state.clipInfo[id].missing).toBe(true);
  });
});

import type { NodeInfo } from '../flowchart/model';
import type { Project } from '../model/project';
import type { Peak } from '../audio/peaks';
import type { ProjectStorage } from '../storage/storage';

/** Label, missing mark and flowchart summary read from a clip's .md file. */
export type ClipRuntime = NodeInfo;

export interface AppState {
  project: Project;
  unsaved: boolean;
  playhead: number;
  selectedClipIds: string[];
  selectedTrackId: string | null;
  pixelsPerSecond: number;
  scrollLeft: number;
  clipInfo: Record<string, ClipRuntime>;
  /** Transient user-facing message (errors and notices). */
  message: string | null;
  /** Bumped whenever decoded audio changes, so the timeline repaints the waveform. */
  audioVersion: number;
}

type Listener = () => void;

export const HISTORY_LIMIT = 100;

export class AppStore {
  state: AppState;
  /** Waveform base peaks of the decoded audio (not saved in the project). */
  peaks: Peak[] | null = null;
  private listeners = new Set<Listener>();
  /** Project snapshots; they live as long as this store, so another project starts empty. */
  private past: Project[] = [];
  private future: Project[] = [];

  /** True while the project lives only in memory (not yet saved to a folder). */
  draft = false;

  constructor(public storage: ProjectStorage, project: Project) {
    this.state = {
      project,
      unsaved: false,
      playhead: 0,
      selectedClipIds: [],
      selectedTrackId: null,
      pixelsPerSecond: 40,
      scrollLeft: 0,
      clipInfo: {},
      message: null,
      audioVersion: 0,
    };
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(): void {
    for (const l of [...this.listeners]) l();
  }

  patch(p: Partial<AppState>): void {
    Object.assign(this.state, p);
    this.emit();
  }

  /** Mutates the project, marks it unsaved and records one undo step. */
  mutateProject(fn: (p: Project) => void): void {
    const before = structuredClone(this.state.project);
    fn(this.state.project);
    this.state.unsaved = true;
    if (JSON.stringify(before) !== JSON.stringify(this.state.project)) {
      this.past.push(before);
      if (this.past.length > HISTORY_LIMIT) this.past.shift();
      this.future = [];
    }
    this.emit();
  }

  /** The project that undo (or redo) would restore, without applying it. */
  peek(direction: 'undo' | 'redo'): Project | null {
    return (direction === 'undo' ? this.past : this.future).at(-1) ?? null;
  }

  undo(): boolean {
    return this.step(this.past, this.future);
  }

  redo(): boolean {
    return this.step(this.future, this.past);
  }

  private step(from: Project[], to: Project[]): boolean {
    const next = from.pop();
    if (!next) return false;
    to.push(this.state.project);
    const { selectedClipIds, selectedTrackId } = this.state;
    this.patch({
      project: next,
      unsaved: true,
      selectedClipIds: selectedClipIds.filter((id) => next.clips.some((c) => c.id === id)),
      selectedTrackId: next.tracks.some((t) => t.id === selectedTrackId) ? selectedTrackId : (next.tracks[0]?.id ?? null),
    });
    return true;
  }

  notify(message: string | null): void {
    this.patch({ message });
  }
}

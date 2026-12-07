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
  selectedClipId: string | null;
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

export class AppStore {
  state: AppState;
  /** Waveform base peaks of the decoded audio (not saved in the project). */
  peaks: Peak[] | null = null;
  private listeners = new Set<Listener>();

  /** True while the project lives only in memory (not yet saved to a folder). */
  draft = false;

  constructor(public storage: ProjectStorage, project: Project) {
    this.state = {
      project,
      unsaved: false,
      playhead: 0,
      selectedClipId: null,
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

  /** Mutates the project and marks it unsaved. */
  mutateProject(fn: (p: Project) => void): void {
    fn(this.state.project);
    this.state.unsaved = true;
    this.emit();
  }

  notify(message: string | null): void {
    this.patch({ message });
  }
}

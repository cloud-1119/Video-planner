import { importMdFiles, timelineLimit } from '../app/storyboardCommands';
import type { AppStore } from '../app/store';
import { computeDrag, exceedsDragThreshold, type DragKind } from './clipDrag';
import type { Timeline } from './timeline';

export interface ClipInteractionHooks {
  openClip(clipId: string): void;
}

/** Attaches select / drag / resize / double-click / .md drop behaviour to freshly rendered clips and lanes. */
export function attachClipInteractions(tl: Timeline, store: AppStore, hooks: ClipInteractionHooks): void {
  // drop .md files onto a storyboard lane
  tl.content.querySelectorAll<HTMLElement>('.lane--track').forEach((lane) => {
    lane.addEventListener('dragover', (e) => {
      e.preventDefault();
      lane.classList.add('lane--drop');
    });
    lane.addEventListener('dragleave', () => lane.classList.remove('lane--drop'));
    lane.addEventListener('drop', (e) => {
      e.preventDefault();
      lane.classList.remove('lane--drop');
      const files = [...(e.dataTransfer?.files ?? [])];
      if (files.length) void importMdFiles(store, files, { trackId: lane.dataset.trackId!, start: tl.timeAtClientX(e.clientX) });
    });
  });

  tl.content.querySelectorAll<HTMLElement>('.clip').forEach((el) => {
    const clipId = el.dataset.clipId!;
    el.addEventListener('dblclick', () => hooks.openClip(clipId));
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const clip = store.state.project.clips.find((c) => c.id === clipId);
      if (!clip) return;
      if (store.state.selectedClipId !== clipId) {
        // select without a full re-render so the drag keeps its element
        store.state.selectedClipId = clipId;
        store.state.selectedTrackId = clip.trackId;
        tl.content.querySelectorAll('.clip--selected').forEach((n) => n.classList.remove('clip--selected'));
        el.classList.add('clip--selected');
      }
      const edge = (e.target as HTMLElement).dataset?.edge;
      const kind: DragKind = edge === 'start' ? 'resize-start' : edge === 'end' ? 'resize-end' : 'move';
      const startX = e.clientX;
      const startY = e.clientY;
      let dragging = false;
      let last = { trackId: clip.trackId, start: clip.start, end: clip.end };
      const pps = store.state.pixelsPerSecond;
      el.setPointerCapture(e.pointerId);

      const compute = (ev: PointerEvent) => {
        let targetTrackId = clip.trackId;
        if (kind === 'move') {
          const under = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('.lane--track');
          if (under?.dataset.trackId) targetTrackId = under.dataset.trackId;
        }
        return computeDrag({
          kind,
          clips: store.state.project.clips,
          clipId,
          dxPx: ev.clientX - startX,
          targetTrackId,
          pixelsPerSecond: pps,
          playhead: store.state.playhead,
          timelineLimit: timelineLimit(store),
          alt: ev.altKey,
        });
      };

      const onMove = (ev: PointerEvent) => {
        if (!dragging && !exceedsDragThreshold(ev.clientX - startX, ev.clientY - startY)) return;
        dragging = true;
        el.classList.add('clip--dragging');
        last = compute(ev);
        el.style.left = `${last.start * pps}px`;
        el.style.width = `${(last.end - last.start) * pps}px`;
        const lane = tl.laneEl(last.trackId);
        if (lane && el.parentElement !== lane) lane.append(el);
      };
      const onUp = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
        if (dragging) {
          const changed = last.trackId !== clip.trackId || last.start !== clip.start || last.end !== clip.end;
          if (changed) {
            store.mutateProject((p) => {
              const c = p.clips.find((x) => x.id === clipId)!;
              c.trackId = last.trackId;
              c.start = last.start;
              c.end = last.end;
            });
          }
        }
        // restore the canonical DOM (also undoes previews that ended unchanged); a plain click keeps
        // its element so a following double-click still lands on it
        if (dragging) tl.render();
      };
      // listen on the document: re-parenting the element during a cross-track drag can drop pointer capture
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
    });
  });
}

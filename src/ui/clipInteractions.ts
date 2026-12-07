import { importMdFiles, timelineLimit } from '../app/storyboardCommands';
import type { AppStore } from '../app/store';
import { duplicateClips, type ClipEditor, type CopyPlacement } from '../app/clipOps';
import { canPlace } from '../timeline/ops';
import { computeDrag, computeGroupDrag, exceedsDragThreshold, groupOffsets, type DragKind } from './clipDrag';
import type { Timeline } from './timeline';
import { clipsInMarquee, toggleId } from './marquee';
import { markAltUsed } from './keys';

export interface ClipInteractionHooks {
  openClip(clipId: string): void;
  editor: ClipEditor;
}

/** Attaches select / drag / resize / double-click / .md drop behaviour to freshly rendered clips and lanes. */
export function attachClipInteractions(tl: Timeline, store: AppStore, hooks: ClipInteractionHooks): void {
  // changes the selection without a full re-render, so the pressed element survives for drag and double-click
  const select = (ids: string[]) => {
    store.state.selectedClipIds = ids;
    tl.content.querySelectorAll<HTMLElement>('.clip').forEach((n) => {
      n.classList.toggle('clip--selected', ids.includes(n.dataset.clipId!));
    });
  };

  // same reason as `select`: mark the current track in place instead of re-rendering
  const selectTrack = (trackId: string) => {
    store.state.selectedTrackId = trackId;
    tl.content.querySelectorAll<HTMLElement>('.lane--track').forEach((l) => {
      l.parentElement!.classList.toggle('row--selected', l.dataset.trackId === trackId);
    });
  };

  // drag a rectangle from empty track space
  tl.content.querySelectorAll<HTMLElement>('.lane--track').forEach((lane) => {
    lane.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target !== lane) return;
      e.preventDefault(); // no text selection while dragging, which also keeps focus where it was
      (document.activeElement as HTMLElement | null)?.blur();
      const origin = () => tl.content.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const t0 = tl.timeAtClientX(e.clientX);
      const left0 = e.clientX - origin().left;
      const y0 = e.clientY - origin().top;
      let box: HTMLElement | null = null;
      const onMove = (ev: PointerEvent) => {
        if (!box && !exceedsDragThreshold(ev.clientX - startX, ev.clientY - startY)) return;
        if (!box) {
          box = document.createElement('div');
          box.className = 'marquee';
        }
        // playback can re-render the timeline mid-drag, which drops the rectangle
        if (box.parentElement !== tl.content) tl.content.append(box);
        const left = ev.clientX - origin().left;
        const y1 = ev.clientY - origin().top;
        box.style.left = `${Math.min(left0, left)}px`;
        box.style.top = `${Math.min(y0, y1)}px`;
        box.style.width = `${Math.abs(left - left0)}px`;
        box.style.height = `${Math.abs(y1 - y0)}px`;
        const lanes = [...tl.content.querySelectorAll<HTMLElement>('.lane--track')].map((l) => {
          const r = l.getBoundingClientRect();
          return { trackId: l.dataset.trackId!, top: r.top - origin().top, bottom: r.bottom - origin().top };
        });
        select(clipsInMarquee(store.state.project.clips, lanes, { t0, y0, t1: tl.timeAtClientX(ev.clientX), y1 }));
      };
      const onUp = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
        if (box) box.remove();
        else select([]);
        store.emit();
      };
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
    });
  });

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
      if (e.ctrlKey || e.metaKey) {
        select(toggleId(store.state.selectedClipIds, clipId));
        return;
      }
      const edge = (e.target as HTMLElement).dataset?.edge;
      const kind: DragKind = edge === 'start' ? 'resize-start' : edge === 'end' ? 'resize-end' : 'move';
      // a resize always acts on the grabbed clip alone
      if (kind !== 'move' || !store.state.selectedClipIds.includes(clipId)) {
        select([clipId]);
        store.state.selectedTrackId = clip.trackId;
      }
      const ids = [...store.state.selectedClipIds];
      // Alt already held when the body is pressed means copy; pressed later it only stops snapping
      const copying = kind === 'move' && e.altKey;
      if (copying) markAltUsed();
      const startX = e.clientX;
      const startY = e.clientY;
      let dragging = false;
      let last = [{ id: clipId, trackId: clip.trackId, start: clip.start, end: clip.end }];
      const pps = store.state.pixelsPerSecond;
      el.setPointerCapture(e.pointerId);

      const compute = (ev: PointerEvent) => {
        let targetTrackId = clip.trackId;
        if (kind === 'move') {
          const under = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('.lane--track');
          if (under?.dataset.trackId) targetTrackId = under.dataset.trackId;
        }
        const common = {
          clips: store.state.project.clips,
          dxPx: ev.clientX - startX,
          targetTrackId,
          pixelsPerSecond: pps,
          playhead: store.state.playhead,
          timelineLimit: timelineLimit(store),
          alt: ev.altKey,
        };
        if (ids.length > 1) {
          const trackIds = store.state.project.tracks.map((t) => t.id);
          return computeGroupDrag({ ...common, ids, grabbedId: clipId, trackIds });
        }
        return [{ id: clipId, ...computeDrag({ ...common, kind, clipId }) }];
      };
      const clipEl = (id: string) => tl.content.querySelector<HTMLElement>(`.clip[data-clip-id="${id}"]`);

      let copies: CopyPlacement[] = [];
      const ghosts = new Map<string, HTMLElement>();
      const previewCopy = (ev: PointerEvent) => {
        const under = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('.lane--track');
        const { clips, tracks } = store.state.project;
        const trackIds = tracks.map((t) => t.id);
        // every clip, the originals included, is a snap target for the copy
        const { dt, trackOffset } = groupOffsets({
          clips, ids: [], grabbedId: clipId, trackIds, dxPx: ev.clientX - startX,
          targetTrackId: under?.dataset.trackId ?? clip.trackId,
          pixelsPerSecond: pps, playhead: store.state.playhead, timelineLimit: timelineLimit(store), alt: false,
        });
        copies = clips
          .filter((c) => ids.includes(c.id))
          .map((c) => ({
            sourceId: c.id,
            trackId: trackIds[trackIds.indexOf(c.trackId) + trackOffset],
            start: c.start + dt,
            end: c.end + dt,
          }));
        const blocked = !canPlace(clips, copies, timelineLimit(store));
        for (const p of copies) {
          let ghost = ghosts.get(p.sourceId);
          if (!ghost) {
            ghost = clipEl(p.sourceId)!.cloneNode(true) as HTMLElement;
            ghost.classList.add('clip--ghost', 'clip--dragging');
            delete ghost.dataset.clipId;
            ghosts.set(p.sourceId, ghost);
          }
          ghost.classList.toggle('clip--blocked', blocked);
          ghost.style.left = `${p.start * pps}px`;
          const lane = tl.laneEl(p.trackId ?? clips.find((c) => c.id === p.sourceId)!.trackId);
          if (lane && ghost.parentElement !== lane) lane.append(ghost);
        }
      };

      const onMove = (ev: PointerEvent) => {
        if (!dragging && !exceedsDragThreshold(ev.clientX - startX, ev.clientY - startY)) return;
        dragging = true;
        if (ev.altKey) markAltUsed();
        if (copying) return previewCopy(ev);
        last = compute(ev);
        for (const m of last) {
          const node = clipEl(m.id);
          if (!node) continue;
          node.classList.add('clip--dragging');
          node.style.left = `${m.start * pps}px`;
          node.style.width = `${(m.end - m.start) * pps}px`;
          const lane = tl.laneEl(m.trackId);
          if (lane && node.parentElement !== lane) lane.append(node);
        }
      };
      const onUp = (ev: PointerEvent) => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
        if (copying && dragging) {
          ghosts.forEach((g) => g.remove());
          if (ev.type !== 'pointercancel') void duplicateClips(store, hooks.editor, copies);
          tl.render();
          return;
        }
        const changed = last.some((m) => {
          const c = store.state.project.clips.find((x) => x.id === m.id);
          return !!c && (c.trackId !== m.trackId || c.start !== m.start || c.end !== m.end);
        });
        if (dragging && changed) {
          store.mutateProject((p) => {
            for (const m of last) {
              const c = p.clips.find((x) => x.id === m.id);
              if (!c) continue;
              c.trackId = m.trackId;
              c.start = m.start;
              c.end = m.end;
            }
          });
        }
        // restore the canonical DOM (also undoes previews that ended unchanged); a plain click keeps
        // its element so a following double-click still lands on it
        if (dragging) tl.render();
        else if (store.state.selectedClipIds.length > 1) {
          select([clipId]);
          selectTrack(clip.trackId);
        }
      };
      // listen on the document: re-parenting the element during a cross-track drag can drop pointer capture
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
    });
  });
}

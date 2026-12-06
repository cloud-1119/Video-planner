import { describe, it, expect } from 'vitest';
// @ts-expect-error plain JS module without types
import { findExternalRefs } from './check-single-file.mjs';

describe('findExternalRefs', () => {
  // spectra-scenario: project-workspace / Build output is self-contained
  it('flags external scripts, links, url() files and @import', () => {
    expect(findExternalRefs('<script src="a.js"></script>')).toEqual(['<script src=…>']);
    expect(findExternalRefs('<link rel="stylesheet" href="a.css">')).toEqual(['<link href=…>']);
    expect(findExternalRefs('<style>a{background:url(img.png)}</style>')).toEqual(['url(img.png)']);
    expect(findExternalRefs("<style>@import 'x.css';</style>")).toEqual(['@import']);
  });
  it('ignores url( text inside script code', () => {
    expect(findExternalRefs('<script>const s="url("+x+")";</script>')).toEqual([]);
  });
  it('accepts inline scripts and data: urls', () => {
    expect(findExternalRefs('<script>var a=1</script><style>a{src:url(data:font/woff2;base64,AAAA)}</style>')).toEqual([]);
  });
});

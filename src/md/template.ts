import { setFrontmatterValue } from './frontmatter';

export const TEMPLATE_PATH = 'templates/storyboard.md';

const section = (level: 2 | 3, title: string, hint: string) =>
  `${'#'.repeat(level)} ${title}\n<!-- ${hint} -->\n`;

export const DEFAULT_TEMPLATE =
  '---\nid: ""\ntitle: ""\ntags: []\n---\n\n' +
  [
    section(2, '要素', '文字、文字排版、物件、場景、構圖、光線與氛圍、素材與參考'),
    section(3, '文字', '旁白、歌詞、台詞'),
    section(3, '文字排版', '字型、位置、出場動畫'),
    section(3, '物件', '色彩、2D／3D 形狀色塊、實際物體'),
    section(3, '場景', '色彩、渲染方式：2D 或 3D（three.js）'),
    section(3, '構圖', '景別、角度、圖層：前景／中景／背景'),
    section(3, '光線與氛圍', '光源方向、調色、情緒關鍵字'),
    section(3, '素材與參考', '圖片、影片、字型路徑、風格參考'),
    section(2, '行為', '特效、轉場、強度、音樂對齊'),
    section(3, '特效', '動態特效方式、加入的元素、鏡頭移動方式'),
    section(3, '轉場', '進場、出場'),
    section(3, '強度', '時間、比例、緩動曲線、節拍反應'),
    section(3, '音樂對齊', '段落、節拍點'),
  ].join('\n');

export function instantiateTemplate(template: string, id: string): string {
  return setFrontmatterValue(template, 'id', id);
}

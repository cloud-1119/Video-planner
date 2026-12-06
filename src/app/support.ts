export const UNSUPPORTED_MESSAGE = '此瀏覽器不支援資料夾存取，需要 Chrome 或 Edge 122 以上版本';

export function isFsAccessSupported(win: Window): boolean {
  return typeof (win as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function';
}

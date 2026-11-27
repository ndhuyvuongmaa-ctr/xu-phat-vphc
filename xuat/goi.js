// XP-S4 — tiện ích chung cho xuất tệp: nạp JSZip, XML an toàn, tải xuống. Không gọi mạng ngoài (JSZip nằm trong vendor/).
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

let jszipDaNap = null;

/** Trả về lớp JSZip: ở trình duyệt nạp ./vendor/jszip.min.js (kiểm mã băm nếu cau-hinh.json có), ở Node import từ node_modules. */
export async function taiJSZip() {
  if (jszipDaNap) return jszipDaNap;
  if (typeof window === 'undefined') { jszipDaNap = (await import('jszip')).default; return jszipDaNap; }
  if (window.JSZip) { jszipDaNap = window.JSZip; return jszipDaNap; }
  let bam = null;
  try { bam = (await (await fetch(new URL('../cau-hinh.json', import.meta.url), { cache: 'no-store' })).json()).jszip_sha384 || null; } catch { /* không có thì bỏ qua */ }
  const thu = async (duong) => new Promise((xong, loi) => {
    const s = document.createElement('script');
    s.src = duong;
    if (bam && duong.includes('/vendor/')) { s.integrity = `sha384-${bam}`; s.crossOrigin = 'anonymous'; }
    s.onload = xong; s.onerror = () => loi(new Error(`Không nạp được ${duong}`));
    document.head.append(s);
  });
  try { await thu(new URL('../vendor/jszip.min.js', import.meta.url).href); }
  catch { await thu('/node_modules/jszip/dist/jszip.min.js'); }   // bản chạy thử trên máy
  jszipDaNap = window.JSZip;
  return jszipDaNap;
}

/** Tải một tệp về máy người dùng (chỉ ở trình duyệt). */
export function taiXuong(ten, byte, mime) {
  const url = URL.createObjectURL(new Blob([byte], { type: mime }));
  const a = document.createElement('a');
  a.href = url; a.download = ten;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

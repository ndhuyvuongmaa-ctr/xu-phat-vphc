// XP-L1a — Máy chủ đặt ở đơn vị KHÔNG chạy 24/7: khi máy tắt, trang (vẫn mở được vì ở GitHub Pages) phải nói rõ, không hiện lỗi kỹ thuật.
// KHÔNG ghi tên người ở đây (trang công khai).
export const CHU_MAY_TAT = 'Máy chủ đang tắt — liên hệ quản trị để bật';
const MA_TAT = new Set([502, 503, 504, 521, 522, 523, 530]);   // đường hầm còn nhưng phần phía sau chưa chạy
export const HAN_THU_MS = 8000;

/** true = máy chủ trả lời được (kể cả 401/404); false = không nối được / quá hạn / cổng trung gian báo phía sau chưa chạy. */
export async function mayChuSong(url, khoa, { lay = fetch, hanMs = HAN_THU_MS } = {}) {
  const dung = new AbortController();
  const hen = setTimeout(() => dung.abort(), hanMs);
  try {
    const r = await lay(`${String(url).replace(/\/$/, '')}/auth/v1/health`, { headers: { apikey: khoa }, cache: 'no-store', signal: dung.signal });
    return !MA_TAT.has(r.status);
  } catch { return false; } finally { clearTimeout(hen); }
}

/** Lỗi do không nối được máy chủ (chữ khác nhau theo trình duyệt). */
export const laLoiMatNoi = (e) => !!e?.mayChuTat || /failed to fetch|networkerror|network request failed|load failed|fetch failed|AuthRetryableFetchError|ERR_CONNECTION/i.test(`${e?.name || ''} ${e?.message || e || ''}`);

export function loiMayTat() { const e = new Error(CHU_MAY_TAT); e.mayChuTat = true; return e; }

/** Màn hình "máy chủ đang tắt" + nút Thử lại. h/dat = công cụ DOM của app. */
export function manMayChuTat(h, thuLai) {
  return h('div', { class: 'the trang-dang-nhap', role: 'alert' },
    h('h2', {}, 'Máy chủ đang tắt'),
    h('p', {}, `${CHU_MAY_TAT}.`),
    h('p', { class: 'nhat' }, 'Máy chủ không chạy liên tục. Khi máy đã bật, chờ một vài phút rồi bấm "Thử lại". Dữ liệu đã nhập trước đó vẫn còn nguyên.'),
    h('button', { class: 'chinh', type: 'button', onclick: thuLai }, 'Thử lại'));
}

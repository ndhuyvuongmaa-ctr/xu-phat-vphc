// Dựng DOM an toàn (không dùng innerHTML => dữ liệu người nhập không thể chèn mã).
const THUOC_TINH_SAU = new Set(['value', 'checked', 'selected', 'disabled']);

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  const sau = [];
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (THUOC_TINH_SAU.has(k)) sau.push([k, v]);
    else if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  for (const [k, v] of sau) el[k] = v;   // đặt sau khi có <option> con
  return el;
}

export function xoa(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

/** Xoá rồi đặt nội dung mới; bỏ qua null/false và duỗi mảng lồng (khác với el.append: không in chữ "null"). */
export function dat(el, ...kids) {
  xoa(el);
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export const tienVN = (n) => Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const ngayVN = (iso) => (iso ? `${String(iso).slice(8, 10)}/${String(iso).slice(5, 7)}/${String(iso).slice(0, 4)}` : '');
export const gioVN = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Đầu trang kiểu biên tập: nhãn nhỏ phía trên + tiêu đề + mô tả ngắn. */
export function dauTrang(nhanTren, tieuDe, moTa) {
  return h('div', { class: 'dau-trang gian' }, nhanTren ? h('span', { class: 'nhan-tren' }, nhanTren) : null, h('h2', {}, tieuDe), moTa ? h('p', { class: 'nhat' }, moTa) : null);
}

// ---------- SVG (biểu tượng + biểu đồ) — dựng bằng DOM, không tải gì từ ngoài ----------
const NS = 'http://www.w3.org/2000/svg';
/** Tạo phần tử SVG: svg('path', { d: '…' }) */
export function svg(tag, props, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props || {})) if (v !== null && v !== undefined && v !== false) el.setAttribute(k, v);
  for (const kid of kids.flat(Infinity)) if (kid !== null && kid !== undefined && kid !== false && kid !== '') el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));   // số 0 vẫn hiện
  return el;
}
const DUONG = {
  nhap: ['M4 20h4l10.5-10.5a2.8 2.8 0 0 0-4-4L4 16v4z', 'M13.5 6.5l4 4'],
  tong: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  bao_cao: ['M6 2h9l5 5v15H6z', 'M14 2v6h6', 'M9 13h7', 'M9 17h7'],
  cai_dat: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'],
  vu: ['M3 7h18', 'M3 12h18', 'M3 17h12'],
  tien: ['M3 7h18v10H3z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
  qd: ['M5 4h14v16H5z', 'M9 9h6', 'M9 13h6', 'M9 17h3'],
  cho: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
  khoa: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  nhat_ky: ['M4 4h16v16H4z', 'M8 8h8', 'M8 12h8', 'M8 16h5'],
  nguoi: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 8 0 0 1 16 0'],
  in: ['M6 9V2h12v7', 'M6 18H4v-7h16v7h-2', 'M6 14h12v8H6z'],
  tai: ['M12 3v12', 'M7 10l5 5 5-5', 'M4 21h16'],
  loc: ['M3 5h18l-7 8v6l-4 2v-8z'],
  khien: ['M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z'],
};
/** Biểu tượng nét mảnh 24×24 (tô theo màu chữ). */
export const bieuTuong = (ten, co = 18) => svg('svg', { viewBox: '0 0 24 24', width: co, height: co, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'bt' },
  (DUONG[ten] || []).map((d) => svg('path', { d })));

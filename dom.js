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

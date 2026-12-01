// XP-UI6 — Kho thành phần: các hàm tương tác nhỏ cho lớp CSS "tp-*". Không thư viện ngoài, không innerHTML/outerHTML.
// Cách dùng: import { khoiTaoThanhPhan } from './thanh-phan/tuong-tac.js'; khoiTaoThanhPhan(phanTuGoc);
// Mọi hàm gắn sự kiện ỦY QUYỀN lên phần tử gốc, nên thêm thành phần mới vào trong gốc sau này vẫn chạy.
// Giá trị người dùng nhập CHỈ được đưa vào trang bằng textContent (an toàn trước chèn mã).

const phat = (el, ten, chiTiet) => el.dispatchEvent(new CustomEvent(ten, { bubbles: true, detail: chiTiet }));
const gan = (goc, loai, chon, xuLy) => goc.addEventListener(loai, (e) => { const m = e.target.closest(chon); if (m && goc.contains(m)) xuLy(m, e); });

/** Công tắc .tp-gat và ô vuông .tp-o-vuong: đảo aria-checked. Phát sự kiện "tp-doi" { dang }. */
export function congTac(goc) {
  gan(goc, 'click', '.tp-gat, .tp-o-vuong', (el) => {
    const dang = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(dang));
    phat(el, 'tp-doi', { dang });
  });
}

/** Điều khiển phân đoạn .tp-doan: chọn 1 nút (aria-pressed). Phát "tp-chon" { gia_tri }. Cũng dùng cho .tp-cong-cu .nhom (nút bật/tắt độc lập: thêm data-nhieu). */
export function phanDoan(goc) {
  gan(goc, 'click', '.tp-doan button, .tp-loc-nhom .tp-loc', (nut) => {
    const nhom = nut.parentElement;
    nhom.querySelectorAll(':scope > button').forEach((b) => b.setAttribute('aria-pressed', String(b === nut)));
    phat(nut, 'tp-chon', { gia_tri: nut.dataset.giaTri ?? nut.textContent.trim() });
  });
  gan(goc, 'click', '.tp-cong-cu .nhom[data-nhieu] button', (nut) => nut.setAttribute('aria-pressed', String(nut.getAttribute('aria-pressed') !== 'true')));
}

/** Tab ngang .tp-tab: đổi aria-selected. Nếu thanh tab có thuộc tính data-dieu-khien thì còn bật khung data-tab-khung="<data-tab>" trong phần tử [data-tab-goc]. Phát "tp-tab" { tab }. */
export function tabNgang(goc) {
  gan(goc, 'click', '.tp-tab button', (nut) => {
    nut.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b === nut)));
    const ten = nut.dataset.tab;
    if (nut.parentElement.hasAttribute('data-dieu-khien')) {
      const khoi = nut.closest('[data-tab-goc]') || goc;
      khoi.querySelectorAll('[data-tab-khung]').forEach((k) => { k.hidden = k.dataset.tabKhung !== ten; });
    }
    phat(nut, 'tp-tab', { tab: ten });
  });
}

/** Nhóm mã biến gập được .tp-nhom-bien (nút .tp-nhom-dau). */
export function nhomGap(goc) {
  gan(goc, 'click', '.tp-nhom-dau', (nut) => { const n = nut.closest('.tp-nhom-bien'); n.dataset.mo = n.dataset.mo === 'false' ? 'true' : 'false'; });
}

/** Thẻ chọn .tp-the-chon (radio-card) trong .tp-the-chon-nhom; và hai bên .tp-ben (giữ hiện tại / hoàn tác) trong .tp-muc-ht. */
export function theChon(goc) {
  gan(goc, 'click', '.tp-the-chon', (the) => {
    the.parentElement.querySelectorAll('.tp-the-chon').forEach((t) => t.setAttribute('aria-checked', String(t === the)));
    phat(the, 'tp-chon', { gia_tri: the.dataset.giaTri });
  });
  gan(goc, 'click', 'button.tp-ben', (ben) => {
    const muc = ben.closest('.tp-muc-ht');
    muc.querySelectorAll('button.tp-ben').forEach((b) => { const chon = b === ben; b.classList.toggle('chon', chon); b.classList.toggle('khong-chon', !chon); b.setAttribute('aria-pressed', String(chon)); });
    muc.dataset.chon = ben.dataset.huong || '';
    const goc2 = ben.closest('[data-hoan-tac-goc]');
    if (goc2) {
      const tong = goc2.querySelectorAll('.tp-muc-ht').length;
      const ht = goc2.querySelectorAll('.tp-muc-ht[data-chon="hoan_tac"]').length;
      const bar = goc2.querySelector('.tp-hoa-tron .thanh');
      if (bar) { bar.firstElementChild.style.width = `${Math.round((ht / tong) * 100)}%`; bar.lastElementChild.style.width = `${Math.round(((tong - ht) / tong) * 100)}%`; }
      const o = goc2.querySelector('[data-dem-hoan-tac]'); if (o) o.textContent = `${ht} / ${tong}`;
    }
  });
}

/** Bấm chip mã biến .tp-bien[data-bien] → chèn <span class="bien">{tên}</span> vào cuối đoạn có [data-chen] của tờ giấy gần nhất. */
export function chenBien(goc) {
  gan(goc, 'click', '.tp-bien[data-bien]', (chip) => {
    const vung = goc.querySelector('[data-chen]');
    if (!vung) return;
    const s = document.createElement('span');
    s.className = 'bien moi';
    s.textContent = `{${chip.dataset.bien}}`;
    vung.append(' ', s);
    phat(chip, 'tp-chen', { bien: chip.dataset.bien });
  });
}

/** Chế độ xem diff: .tp-doan[data-diff="<id>"] với nút data-gia-tri = tat-ca | chi-sua; ẩn dòng .giu trong .tp-diff#id. */
export function cheDoDiff(goc) {
  goc.addEventListener('tp-chon', (e) => {
    const nhom = e.target.closest('[data-diff]');
    if (!nhom) return;
    const d = goc.querySelector(`#${nhom.dataset.diff}`);
    if (d) d.querySelectorAll('.dong.giu').forEach((x) => x.classList.toggle('an', e.detail.gia_tri === 'chi-sua'));
  });
}

/** Công tắc điều khiển phần tử khác: .tp-gat[data-bat-tat="<selector>"] bật/tắt class "tat" của các phần tử đó (con dấu, tem ký số…). */
export function batTatPhanTu(goc) {
  goc.addEventListener('tp-doi', (e) => {
    const sel = e.target.dataset.batTat;
    if (sel) goc.querySelectorAll(sel).forEach((x) => x.classList.toggle('tat', !e.detail.dang));
  });
}

/** Vùng thả tệp .tp-tha-tep: hiện TÊN tệp (không đọc nội dung, không gửi đi đâu) thành chip. */
export function thaTep(goc) {
  const them = (vung, ds) => {
    const lst = vung.querySelector('.tp-tep-ds'); if (!lst) return;
    for (const f of ds) { const c = document.createElement('span'); c.className = 'tp-chip a'; c.textContent = `${f.name} · ${Math.max(1, Math.round(f.size / 1024))} KB`; lst.append(c); }
  };
  goc.addEventListener('change', (e) => { const i = e.target.closest('.tp-tha-tep input[type=file]'); if (i) them(i.closest('.tp-tha-tep'), i.files); });
  goc.addEventListener('dragover', (e) => { const v = e.target.closest('.tp-tha-tep'); if (v) { e.preventDefault(); v.classList.add('keo-vao'); } });
  goc.addEventListener('dragleave', (e) => { const v = e.target.closest('.tp-tha-tep'); if (v) v.classList.remove('keo-vao'); });
  goc.addEventListener('drop', (e) => { const v = e.target.closest('.tp-tha-tep'); if (v) { e.preventDefault(); v.classList.remove('keo-vao'); them(v, e.dataTransfer.files); } });
}

/** Chọn 1 dòng bảng .tp-bang tbody tr[data-id]: thêm class "chon"/"dang-xem". Phát "tp-dong" { id }. */
export function chonDongBang(goc) {
  gan(goc, 'click', '.tp-bang tbody tr[data-id]', (tr) => {
    tr.parentElement.querySelectorAll('tr').forEach((r) => r.classList.toggle('dang-xem', r === tr));
    phat(tr, 'tp-dong', { id: tr.dataset.id });
  });
}

/** Gọi tất cả. */
export function khoiTaoThanhPhan(goc) {
  [congTac, phanDoan, tabNgang, nhomGap, theChon, chenBien, cheDoDiff, batTatPhanTu, thaTep, chonDongBang].forEach((f) => f(goc));
}

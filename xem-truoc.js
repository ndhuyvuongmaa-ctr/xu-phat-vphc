// XP-R2-4 — Khung "Xem trước trang in" kiểu Stitch: trang trước/sau + "Trang x / n", thu phóng 50–200%,
// vừa khổ ngang, toàn màn hình, in. Phím: ←/→ chuyển trang; Ctrl + / Ctrl − / Ctrl 0 thu phóng ngay trong khung
// (khi con trỏ/tiêu điểm đang ở khung — không đổi cỡ cả trang web). Ctrl + lăn chuột cũng thu phóng.
import { h, xoa, bieuTuong } from './dom.js';

const MUC = [0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];

export function taoKhungXem({ tieuDe = 'Xem trước trang in' } = {}) {
  let zoom = 1;
  let tuVua = true;   // còn tự "vừa khổ" khi khung đổi cỡ; người dùng tự thu phóng thì thôi
  let trangHienTai = 0;
  const noi = h('div', { class: 'giay-noi' });
  const cuon = h('div', { class: 'giay-in', tabindex: 0, 'aria-label': 'Các trang xem trước — dùng phím mũi tên trái/phải để chuyển trang' }, noi);
  const nhanMau = h('span', { class: 'nhat' });
  const soTrang = h('span', { class: 'so-trang', 'aria-live': 'polite' }, 'Trang 0 / 0');
  const nhanZoom = h('button', { type: 'button', class: 'nho muc-zoom', title: 'Về 100% (Ctrl 0)', onclick: () => { tuVua = false; datZoom(1); } }, '100%');
  const cacTrang = () => [...noi.querySelectorAll(':scope > .trang-giay, :scope > section')];

  const capNhatSo = () => {
    const ds = cacTrang();
    xoa(soTrang).append(h('span', { class: 'chu-trang' }, 'Trang '), `${ds.length ? trangHienTai + 1 : 0} / ${ds.length}`);   // điện thoại ẩn chữ "Trang" cho gọn
    nutTruoc.disabled = trangHienTai <= 0;
    nutSau.disabled = trangHienTai >= ds.length - 1;
  };
  const denTrang = (i) => {
    const ds = cacTrang();
    if (!ds.length) return;
    trangHienTai = Math.max(0, Math.min(ds.length - 1, i));
    cuon.scrollTop += ds[trangHienTai].getBoundingClientRect().top - cuon.getBoundingClientRect().top - 6;
    capNhatSo();
  };
  // Nút / phím: 50–200%. Riêng "Vừa khổ" được xuống tới 20% để trang vừa màn hình điện thoại.
  const datZoom = (z, min = 0.5) => {
    const giuTrang = trangHienTai;
    zoom = Math.max(min, Math.min(2, Math.round(z * 100) / 100));
    noi.style.zoom = String(zoom);
    nhanZoom.textContent = `${Math.round(zoom * 100)}%`;
    nutNho.disabled = zoom <= 0.5;
    nutLon.disabled = zoom >= 2;
    denTrang(giuTrang);
  };
  const buocZoom = (huong) => {
    tuVua = false;
    const ke = huong > 0 ? MUC.find((m) => m > zoom + 0.001) : [...MUC].reverse().find((m) => m < zoom - 0.001);
    datZoom(ke ?? (huong > 0 ? 2 : 0.5));
  };
  // Đo bằng kích thước HIỂN THỊ của cả khung và trang (cùng đơn vị, kể cả khi cả trang web đang phóng 125%)
  const vuaKho = () => {
    const rKhung = cuon.getBoundingClientRect().width;
    const rNoi = noi.getBoundingClientRect().width;
    if (!rKhung || !rNoi) return;
    datZoom(zoom * ((rKhung * (cuon.clientWidth - 14)) / cuon.clientWidth) / rNoi, 0.2);
  };
  /** Tự vừa khổ: chỉ thu nhỏ khi trang rộng hơn khung; khung đủ rộng thì về 100%. */
  const tuDongVua = () => {
    if (!tuVua || !cacTrang().length) return;
    const rKhung = cuon.getBoundingClientRect().width;
    const rNoi100 = noi.getBoundingClientRect().width / zoom;
    if (!rKhung || !rNoi100) return;
    if (rNoi100 > rKhung - 16) vuaKho(); else if (zoom !== 1) datZoom(1);
  };

  const nutTruoc = h('button', { type: 'button', class: 'nho', 'aria-label': 'Trang trước', title: 'Trang trước (←)', onclick: () => denTrang(trangHienTai - 1) }, '‹');
  const nutSau = h('button', { type: 'button', class: 'nho', 'aria-label': 'Trang sau', title: 'Trang sau (→)', onclick: () => denTrang(trangHienTai + 1) }, '›');
  const nutNho = h('button', { type: 'button', class: 'nho', 'aria-label': 'Thu nhỏ', title: 'Thu nhỏ (Ctrl −)', onclick: () => buocZoom(-1) }, '−');
  const nutLon = h('button', { type: 'button', class: 'nho', 'aria-label': 'Phóng to', title: 'Phóng to (Ctrl +)', onclick: () => buocZoom(1) }, '+');

  const khung = h('div', { class: 'bc-xem' },
    h('div', { class: 'thanh-xem' },
      h('div', { class: 'thanh-xem-trai' }, h('span', { class: 'nhan-so' }, tieuDe), nhanMau),
      h('div', { class: 'cong-cu-xem', role: 'toolbar', 'aria-label': 'Điều khiển xem trước' },
        h('div', { class: 'nhom-nut' }, nutTruoc, soTrang, nutSau),
        h('div', { class: 'nhom-nut' }, nutNho, nhanZoom, nutLon),
        h('button', { type: 'button', class: 'nho', title: 'Vừa khổ ngang khung', onclick: () => { tuVua = true; vuaKho(); } }, 'Vừa khổ'),
        // iPhone Safari không có toàn màn hình cho phần tử → không hiện nút
        document.fullscreenEnabled === false ? null : h('button', { type: 'button', class: 'nho nut-fs', title: 'Toàn màn hình (Esc để thoát)', onclick: () => {
          if (document.fullscreenElement) document.exitFullscreen?.();
          else khung.requestFullscreen?.().catch(() => {});
        } }, 'Toàn màn hình'),
        h('button', { type: 'button', class: 'nho', title: 'In các trang xem trước', onclick: () => window.print() }, bieuTuong('in', 14), 'In'))),
    cuon);

  // Trang hiện tại theo vị trí cuộn
  cuon.addEventListener('scroll', () => {
    const ds = cacTrang();
    const dinh = cuon.getBoundingClientRect().top + 40;
    let i = 0;
    ds.forEach((t, j) => { if (t.getBoundingClientRect().top <= dinh) i = j; });
    if (i !== trangHienTai) { trangHienTai = i; capNhatSo(); }
  }, { passive: true });
  // Phím trong khung
  khung.addEventListener('keydown', (e) => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (!e.ctrlKey && !e.metaKey && e.key === 'ArrowRight') { e.preventDefault(); denTrang(trangHienTai + 1); }
    else if (!e.ctrlKey && !e.metaKey && e.key === 'ArrowLeft') { e.preventDefault(); denTrang(trangHienTai - 1); }
    else if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=')) { e.preventDefault(); buocZoom(1); }
    else if ((e.ctrlKey || e.metaKey) && (e.key === '-' || e.key === '_')) { e.preventDefault(); buocZoom(-1); }
    else if ((e.ctrlKey || e.metaKey) && e.key === '0') { e.preventDefault(); datZoom(1); }
  });
  // Khung mới gắn vào trang / đổi cỡ cửa sổ / vào-ra toàn màn hình → tự vừa khổ lại (nếu người dùng chưa tự thu phóng)
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => tuDongVua()).observe(cuon);
  cuon.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); buocZoom(e.deltaY < 0 ? 1 : -1); } }, { passive: false });

  return {
    phanTu: khung,
    /** Đặt nội dung trang (mảng section .trang-giay hoặc một phần tử thông báo) + nhãn mẫu. */
    dat(trang, nhan = '') {
      xoa(noi).append(...[trang].flat().filter(Boolean));
      // Bảng trên trang giấy giữ nguyên dạng bảng (không đổi thành thẻ trên điện thoại như bảng dữ liệu thường)
      noi.querySelectorAll('table').forEach((t) => t.classList.add('giu'));
      nhanMau.textContent = nhan;
      trangHienTai = 0;
      cuon.scrollTop = 0;
      capNhatSo();
      tuDongVua();   // khung hẹp hơn khổ trang (cửa sổ nhỏ, điện thoại): tự vừa khổ để khỏi cuộn ngang
    },
  };
}

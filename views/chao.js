// XP-CHAO — Khối lời chào GỌN ở đầu màn "Tổng hợp số liệu". Người duyệt / quản trị: nhẹ nhàng (câu theo ngày, mặt trời / trăng).
// Đơn vị: trang trọng, không câu vui, không hình. Lời chào hiện ngay; số việc điền sau, tải lỗi thì ô hiện "—" (không làm đỏ trang).
// Hình vẽ bằng SVG trong code (không ảnh ngoài — CSP).
import { h, dat, svg, bieuTuong } from '../dom.js';
import { loiMoDau, oViec, hoSoTraLaiConMo, demVuHan } from '../chao.js';
import { danhSachHan, homNayISO } from '../bao-cao/han.js';

function hinhBuoi(b) {
  const hinhVe = b === 'toi'
    ? [svg('path', { d: 'M78 62A32 32 0 0 1 46 22a32 32 0 1 0 40 40 30 30 0 0 1-8 0z', class: 'chao-trang' }),
      [[82, 22], [94, 44], [70, 36]].map(([x, y]) => svg('circle', { cx: x, cy: y, r: 3, class: 'chao-sao' }))]
    : [svg('g', { class: 'chao-tia' }, [0, 45, 90, 135, 180, 225, 270, 315].map((g) => svg('line', { x1: 60, y1: 8, x2: 60, y2: 19, transform: `rotate(${g} 60 60)` }))),
      svg('circle', { cx: 60, cy: 60, r: b === 'sang' ? 26 : 29, class: 'chao-mat' }),
      svg('circle', { cx: 51, cy: 56, r: 3, class: 'chao-net-dac' }), svg('circle', { cx: 69, cy: 56, r: 3, class: 'chao-net-dac' }),
      svg('path', { d: 'M50 66q10 9 20 0', class: 'chao-net' })];
  return svg('svg', { viewBox: '0 0 120 120', width: 72, height: 72, class: `chao-hinh ${b}`, 'aria-hidden': 'true', focusable: 'false' }, hinhVe);   // trang trí: trình đọc màn hình bỏ qua
}

/** Trả ngay phần tử của khối; số việc tự điền khi tải xong. */
export function khoiChao(ctx) {
  const tenDonVi = ctx.donVi?.find((d) => d.ma === ctx.nguoi.don_vi)?.ten;
  const mo = loiMoDau(ctx.nguoi, new Date(), tenDonVi);
  const vung = h('div', { class: 'chao-viec', 'aria-live': 'polite' }, h('span', { class: 'nhat' }, 'Đang tải việc cần xử lý…'));
  const khoi = h('section', { class: `the chao${mo.hinh ? '' : ' trang-trong'}`, 'aria-label': mo.hinh ? 'Lời chào và việc hôm nay' : 'Việc cần xử lý' },
    h('div', { class: 'chao-dau' },
      h('div', { class: 'chao-chu' },
        h('h2', {}, mo.tieuDe),
        h('p', { class: 'nhat' }, mo.ngay),
        mo.cau ? h('p', { class: 'chao-cau' }, mo.cau) : null),
      mo.hinh ? hinhBuoi(mo.hinh) : null),
    vung);

  const thu = async (lam) => { try { return await lam(); } catch (e) { console.error(e); return null; } };
  Promise.all([
    thu(() => ctx.api.lay('de_nghi')),
    thu(async () => {
      const [dsVu, loai, nghi] = await Promise.all([ctx.api.lay('vu'), ctx.api.lay('loai_han'), ctx.api.lay('ngay_nghi')]);
      const ds = danhSachHan(dsVu.filter((v) => v.trang_thai === 'hieu_luc'), loai.filter((l) => l.dang_dung), nghi.map((n) => String(n.ngay).slice(0, 10)), homNayISO());
      return demVuHan(ds);
    }),
  ]).then(([dn, han]) => {
    const dem = (tt) => (dn ? dn.filter((d) => d.trang_thai === tt).length : null);
    const { o, thaLong, cauTrong } = oViec(ctx.nguoi.vai, { han, choDuyet: dem('cho'), traLai: dn ? hoSoTraLaiConMo(dn).length : null });
    dat(vung, thaLong
      ? h('p', { class: 'chao-thanh-thoi' }, cauTrong)
      : h('div', { class: 'chao-luoi' }, o.map((x) => h('a', { class: `chao-o${x.gap ? ' gap' : ''}`, href: `#/${x.man}`, 'aria-label': `${x.nhan}: ${x.so === null ? 'chưa tải được' : x.so}. ${x.phu}` },
        h('span', { class: 'o-icon', 'aria-hidden': 'true' }, bieuTuong(x.bt, 18)),
        h('span', { class: 'chao-so' }, x.so === null ? '—' : x.so),
        h('span', { class: 'chao-nhan' }, h('strong', {}, x.nhan), h('span', { class: 'nhat' }, x.phu))))));
  });
  return khoi;
}

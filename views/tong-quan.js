// Tổng hợp số liệu (màn mặc định) — kiểu dashboard theo bản Stitch: 4 thẻ số liệu, biểu đồ xu hướng 6 kỳ,
// phân bổ theo đơn vị, bộ lọc + danh sách hồ sơ trong kỳ, hoạt động gần đây.
// Chỉ tính từ dữ liệu đã đọc được + bao-cao/dem.js — không thêm bảng/hàm SQL, không số liệu trang trí.
import { khoiChao } from './chao.js';
import { hoSoTraLaiConMo } from '../chao.js';
import { thongKeLinhVuc } from '../linh-vuc.js';
import { h, xoa, dat, tienVN, gioVN, dauTrang, bieuTuong, svg } from '../dom.js';
import { chuanHoaVu, gopLanNop, kyThang, ngayVN, ngayXepKy, tinhBieu01, tongHopNhanh, dsDangXuLy, trongKy, taoKy, kyLienTruoc } from '../bao-cao/index.js';
import { NHAN_HANH_DONG, tomTatThayDoi } from '../lich-su.js';
import { LOAI_NHAN } from '../truong.js';

const hom = new Date();
/** Tháng báo cáo chứa ngày hôm nay (kỳ bắt đầu ngày 10 của tháng trước → từ ngày 10 trở đi là kỳ của tháng sau). */
function thangKyHienTai() {
  let t = hom.getMonth() + 1; let n = hom.getFullYear();
  if (hom.getDate() >= 10) { t += 1; if (t > 12) { t = 1; n += 1; } }
  return { n, t };
}
const lui = ({ n, t }, k = 1) => { let tt = t - k; let nn = n; while (tt < 1) { tt += 12; nn -= 1; } return { n: nn, t: tt }; };

/** So với kỳ trước: "+3 so với kỳ trước" / "+20%"… */
const soSanh = (nay, truoc, laTien = false) => {
  const d = nay - truoc;
  if (d === 0) return { chu: 'bằng kỳ trước', huong: '' };
  const v = laTien ? tienVN(Math.abs(d)) : String(Math.abs(d));
  const pt = truoc ? ` (${d > 0 ? '+' : '−'}${Math.round((Math.abs(d) / truoc) * 100)}%)` : '';
  return { chu: `${d > 0 ? '+' : '−'}${v}${pt} so với kỳ trước`, huong: d > 0 ? 'len' : 'xuong' };
};
const SO_DONG_TRANG = 10;

export async function hien(ctx, main) {
  const laNguoiNhap = ctx.nguoi.vai === 'nguoi_nhap';
  const [dsVuTho, dsLanNop, dsDN, nhatKy] = await Promise.all([
    ctx.api.lay('vu'), ctx.api.lay('lan_nop'), ctx.api.lay('de_nghi'),
    ctx.api.lay('nhat_ky', { sapXep: 'id', giamDan: true, gioiHan: 6 }),
  ]);
  const dsVu = gopLanNop(dsVuTho, dsLanNop);
  // XP-R6-B: thẻ "Sắp đến hạn" (đếm hạn quá + sắp đến; chưa cài loại hạn thì thẻ không hiện)
  let soHan = null;
  try {
    const [loaiHan, ngayNghi] = await Promise.all([ctx.api.lay('loai_han'), ctx.api.lay('ngay_nghi')]);
    if (loaiHan.some((l) => l.dang_dung)) { const { danhSachHan, homNayISO } = await import('../bao-cao/han.js'); const ds = danhSachHan(dsVuTho.filter((v) => v.trang_thai === 'hieu_luc'), loaiHan.filter((l) => l.dang_dung), ngayNghi.map((n) => String(n.ngay).slice(0, 10)), homNayISO()); soHan = { qua: ds.filter((x) => x.con < 0).length, sap: ds.filter((x) => x.con >= 0).length }; }
  } catch (e) { soHan = null; }
  const tenDV = Object.fromEntries(ctx.donVi.map((d) => [d.ma, d.ten]));

  // ----- chọn kỳ: 12 tháng gần nhất, mặc định kỳ hiện tại -----
  const hienTai = thangKyHienTai();
  const dsThang = Array.from({ length: 12 }, (_, k) => lui(hienTai, k));
  const chonKy = h('select', { 'aria-label': 'Chọn kỳ báo cáo' }, dsThang.map((x, i) => h('option', { value: String(i) }, `Tháng ${x.t}/${x.n}`)));
  const khung = h('div', {});
  // XP-TH1: khoảng tự chọn cạnh ô kỳ tháng; chọn lại kỳ tháng thì về như cũ
  const tuO = h('input', { type: 'date', 'aria-label': 'Từ ngày' });
  const denO = h('input', { type: 'date', 'aria-label': 'Đến ngày' });
  const chuThich = h('p', { class: 'nhat', role: 'status' });

  const tinh = (x) => tinhKy(kyThang(x.n, x.t), x);
  const tinhKy = (ky, x = null) => {
    const vuKy = dsVu.map(chuanHoaVu).filter((v) => v.trang_thai === 'hieu_luc' && trongKy(ngayXepKy(v), ky));
    const b = tinhBieu01(dsVu, ky);
    return { x, ky, vuKy, b, th: tongHopNhanh(dsVu, ky), soVu: vuKy.length, soQD: b.gui_di.cot[16], daThu: b.gui_di.cot[22] };
  };

  // ----- bộ lọc danh sách (giữ khi đổi kỳ) -----
  const timO = h('input', { type: 'search', placeholder: 'Số biên bản, số QĐ, tên đối tượng…', 'aria-label': 'Từ khoá tra cứu' });
  const dvO = h('select', { 'aria-label': 'Đơn vị' }, h('option', { value: '' }, 'Tất cả đơn vị'), ctx.donVi.map((d) => h('option', { value: d.ma }, `${d.ma} — ${d.ten}`)));
  const ttO = h('select', { 'aria-label': 'Tình trạng' }, [['', 'Tất cả tình trạng'], ['chua_qd', 'Chưa ra quyết định'], ['chua_xong', 'Có QĐ — chưa thi hành xong'], ['da_xong', 'Đã thi hành']].map(([g, n]) => h('option', { value: g }, n)));
  let trang = 0;

  const ve = () => {
    const x = dsThang[Number(chonKy.value)];
    let nay, truoc, khoang = null;
    if (tuO.value || denO.value) {
      try { khoang = taoKy(tuO.value, denO.value); }
      catch (e) {
        chuThich.textContent = '';
        xoa(khung).append(h('div', { class: 'hop loi', role: 'alert' }, !tuO.value || !denO.value ? 'Chọn cả "Từ ngày" và "Đến ngày".' : '"Từ ngày" đang sau "Đến ngày" — hãy chọn lại.'));
        return;
      }
      nay = tinhKy(khoang); truoc = tinhKy(kyLienTruoc(khoang));
    } else { nay = tinh(x); truoc = tinh(lui(x)); }
    chuThich.textContent = `Đang xem: ${khoang ? 'khoảng tự chọn' : `kỳ tháng ${x.t}/${x.n}`} từ ngày ${ngayVN(nay.ky.tu)} đến ngày ${ngayVN(nay.ky.den)}${khoang ? ` · so sánh với khoảng cùng độ dài liền trước (${ngayVN(truoc.ky.tu)} – ${ngayVN(truoc.ky.den)})` : ''}.`;
    const cho = dsDN.filter((d) => d.trang_thai === 'cho');
    const traLai = hoSoTraLaiConMo(dsDN);   // XP-CHAO-1: hồ sơ đã gửi lại thì không còn tính
    const dang = dsDangXuLy(dsVu, nay.ky);
    const tyLeThu = nay.th.tong.tong_phat ? Math.min(100, Math.round((nay.th.tong.da_thu / nay.th.tong.tong_phat) * 100)) : 0;

    // ---------- 4 thẻ số liệu ----------
    const theSo = (icon, nhan, so, donVi, phu, ss, them) => h('div', { class: 'the the-so' },
      h('div', { class: 'the-so-dau' }, h('span', { class: 'nhan-so' }, nhan), h('span', { class: 'o-icon' }, bieuTuong(icon, 18))),
      h('div', { class: 'the-so-gt' }, h('span', { class: 'so-lon' }, so), donVi ? h('span', { class: 'don-vi' }, donVi) : null),
      ss ? h('div', { class: `so-sanh ${ss.huong}` }, ss.chu) : null,
      them || null,
      phu ? h('div', { class: 'the-so-phu' }, phu) : null);
    const ss = (a, b, tien) => soSanh(a, b, tien);
    const theCho = laNguoiNhap
      ? h('a', { class: 'lien-the', href: '#/de_nghi' }, theSo('cho', 'Hồ sơ cần chú ý', cho.length + traLai.length, 'hồ sơ', `${cho.length} đã gửi, chờ nhận · ${traLai.length} cần bổ sung`))
      : h('a', { class: 'lien-the', href: '#/duyet' }, theSo('cho', 'Hồ sơ chờ duyệt', cho.length, 'hồ sơ', `${dang.length} vụ đang xử lý (đã lập biên bản, chưa ra quyết định)`));
    const theThu = theSo('tien', 'Tiền phạt đã thu', tienVN(nay.daThu), 'đồng', `Quyết định trong kỳ: ${tienVN(nay.th.tong.tong_phat)} đ · đã thu ${tyLeThu}%`, ss(nay.daThu, truoc.daThu, true),
      h('div', { class: 'thanh-tien-do', role: 'progressbar', 'aria-valuenow': String(tyLeThu), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': 'Tỷ lệ đã thu' }, h('span', { style: `width:${tyLeThu}%` })));
    const hang1 = h('div', { class: 'luoi-so' },
      theSo('vu', 'Tổng số vụ vi phạm', nay.soVu, 'vụ', `Kỳ ${ngayVN(nay.ky.tu)} – ${ngayVN(nay.ky.den)}`, ss(nay.soVu, truoc.soVu)),
      theThu,
      theSo('qd', 'Quyết định xử phạt', nay.soQD, 'quyết định', `Đã thi hành ${nay.b.gui_di.cot[17]} · chưa xong ${nay.b.gui_di.cot[18]}`, ss(nay.soQD, truoc.soQD)),
      theCho,
      soHan ? h('a', { class: 'lien-the', href: '#/sap_han' }, theSo('cho', 'Sắp đến hạn', soHan.qua + soHan.sap, 'hạn', `${soHan.qua} quá hạn · ${soHan.sap} sắp đến`)) : null);

    // ---------- biểu đồ xu hướng 6 kỳ ----------
    // 6 điểm: 6 kỳ tháng, hoặc 6 khoảng cùng độ dài liền nhau kết thúc ở khoảng đang chọn
    const sauKy = khoang
      ? [1, 2, 3, 4, 5].reduce((ds) => [tinhKy(kyLienTruoc(ds[0].ky)), ...ds], [nay])
      : [5, 4, 3, 2, 1, 0].map((k) => tinh(lui(x, k)));
    const tenDiem = (k) => (k.x ? `tháng ${k.x.t}/${k.x.n}` : `${ngayVN(k.ky.tu)} – ${ngayVN(k.ky.den)}`);
    const nhanTruc = (k) => (k.x ? `T${k.x.t}` : `${k.ky.den.slice(8, 10)}/${k.ky.den.slice(5, 7)}`);
    // Màn hẹp (điện thoại): vẽ khung nhỏ hơn để chữ trục không bị thu còn vài px; nhãn trục rút gọn
    const hep = window.innerWidth < 640;
    const W = hep ? 360 : 640; const H = hep ? 210 : 230; const L = hep ? 30 : 36; const R = hep ? 20 : 40; const T = 18; const B = 34;
    const maxY = Math.max(4, ...sauKy.map((k) => Math.max(k.soVu, k.soQD)));
    const X = (i) => L + (i * (W - L - R)) / 5;
    const Y = (v) => T + (H - T - B) * (1 - v / maxY);
    const duong = (lay) => sauKy.map((k, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(lay(k)).toFixed(1)}`).join(' ');
    const luoi = [0, 0.5, 1].map((f) => { const v = Math.round(maxY * f); return [svg('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: 'bd-luoi' }), svg('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end', class: 'bd-chu' }, v)]; });
    const bieuDo = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: `bieu-do${hep ? ' hep' : ''}`, role: 'img', 'aria-label': `Số vụ và số quyết định 6 kỳ gần nhất: ${sauKy.map((k) => `${tenDiem(k)}: ${k.soVu} vụ, ${k.soQD} QĐ`).join('; ')}` },
      luoi,
      svg('path', { d: `${duong((k) => k.soVu)} L${X(5)} ${Y(0)} L${X(0)} ${Y(0)} Z`, class: 'bd-nen' }),
      svg('path', { d: duong((k) => k.soQD), class: 'bd-duong-phu' }),
      svg('path', { d: duong((k) => k.soVu), class: 'bd-duong' }),
      sauKy.map((k, i) => [
        svg('circle', { cx: X(i), cy: Y(k.soVu), r: i === 5 ? 5 : 3.5, class: 'bd-diem' }, svg('title', {}, `${tenDiem(k)}: ${k.soVu} vụ, ${k.soQD} quyết định`)),
        svg('text', { x: X(i), y: H - 12, 'text-anchor': 'middle', class: `bd-chu${i === 5 ? ' dam' : ''}` }, hep ? nhanTruc(k) : k.x ? `T${k.x.t}/${String(k.x.n).slice(2)} (${k.soVu})` : `${nhanTruc(k)} (${k.soVu})`),
      ]));
    const theBieuDo = h('div', { class: 'the the-bieu-do' },
      h('div', { class: 'hang-dau' }, h('div', {}, h('h3', {}, 'Xu hướng vi phạm 6 kỳ gần nhất'), h('p', { class: 'nhat' }, 'Số vụ (theo ngày quyết định, vụ chưa có quyết định theo ngày biên bản) và số quyết định xử phạt.')),
        h('div', { class: 'chu-giai' }, h('span', { class: 'cg cg-chinh' }, 'Số vụ'), h('span', { class: 'cg cg-phu' }, 'Quyết định'))),
      bieuDo);

    // ---------- phân bổ ----------
    const phanBo = (() => {
      let dong;
      if (laNguoiNhap) {
        const qd = nay.vuKy.filter((v) => v.ket_qua_vu === 'da_ra_qd');
        dong = [['Đã ra quyết định', qd.length], ['Chưa ra quyết định', nay.vuKy.filter((v) => v.ket_qua_vu === 'chua_ra_qd').length],
          ['Đã thi hành xong', qd.filter((v) => v.thi_hanh === 'da_xong').length], ['Kết quả khác', nay.vuKy.filter((v) => !['da_ra_qd', 'chua_ra_qd'].includes(v.ket_qua_vu)).length]]
          .map(([ten, n]) => ({ ten, n, phu: '' }));
      } else {
        dong = ctx.donVi.map((d) => ({ ten: `${d.ten}`, ma: d.ma, n: nay.vuKy.filter((v) => v.don_vi === d.ma).length, phu: tienVN(nay.b.theo_don_vi_nhap.find((r) => r.don_vi === d.ma)?.cot[22] || 0) }))
          .filter((d) => d.n > 0).sort((a, b) => b.n - a.n);
      }
      const tong = laNguoiNhap ? nay.vuKy.length : dong.reduce((s, d) => s + d.n, 0);
      return h('div', { class: 'the the-phan-bo' },
        h('h3', {}, laNguoiNhap ? 'Tình trạng hồ sơ trong kỳ' : 'Phân bổ theo đơn vị'),
        h('p', { class: 'nhat' }, laNguoiNhap ? `Đơn vị ${ctx.nguoi.don_vi} · ${tong} vụ trong kỳ` : 'Đơn vị có vụ vi phạm trong kỳ, xếp theo số vụ.'),
        dong.length === 0 || tong === 0 ? h('p', { class: 'trong-rong' }, 'Chưa có vụ nào trong kỳ này.')
          : h('ul', { class: 'ds-phan-bo' }, dong.map((d) => {
            const pt = tong ? Math.round((d.n / tong) * 100) : 0;
            return h('li', {},
              h('div', { class: 'pb-dong' }, h('span', { class: 'pb-ten' }, d.ma ? h('strong', {}, d.ma) : null, d.ma ? ` ${d.ten}` : d.ten), h('span', { class: 'pb-so' }, `${d.n} vụ · ${pt}%`)),
              h('div', { class: 'thanh-tien-do mong' }, h('span', { style: `width:${pt}%` })),
              d.phu && d.phu !== '0' ? h('div', { class: 'nhat pb-phu' }, `Đã thu ${d.phu} đ`) : null);
          })),
        laNguoiNhap ? null : h('p', { class: 'nhat pb-chan' }, `Tổng: ${tong} vụ · đã thu trong kỳ ${tienVN(nay.daThu)} đ`));
    })();

    // ---------- danh sách hồ sơ trong kỳ ----------
    const khungDs = h('div', {});
    const veDs = () => {
      const tu = timO.value.trim().toLowerCase();
      const loc = nay.vuKy.filter((v) =>
        (!dvO.value || v.don_vi === dvO.value) &&
        (!ttO.value || (ttO.value === 'chua_qd' ? v.ket_qua_vu !== 'da_ra_qd' : v.ket_qua_vu === 'da_ra_qd' && v.thi_hanh === ttO.value)) &&
        (!tu || [v.ma_vu, v.so_bb, v.so_qd, v.ten_vi_pham, v.hanh_vi].some((s) => String(s || '').toLowerCase().includes(tu))))
        .sort((a, b) => String(b.ngay_bb).localeCompare(String(a.ngay_bb)));
      const soTrang = Math.max(1, Math.ceil(loc.length / SO_DONG_TRANG));
      if (trang >= soTrang) trang = soTrang - 1;
      const phan = loc.slice(trang * SO_DONG_TRANG, (trang + 1) * SO_DONG_TRANG);
      const tinhTrangTien = (v) => {
        if (!v.so_tien) return '';
        const daNop = (v.lan_nop || []).filter((l) => l.loai === 'tien_phat').reduce((s, l) => s + Number(l.so_tien), 0);
        return daNop >= v.so_tien ? 'Đã nộp đủ' : daNop ? `Đã nộp ${tienVN(daNop)}` : 'Chưa nộp';
      };
      dat(khungDs,
        h('div', { class: 'hang-dau' }, h('h3', {}, h('span', { class: 'cham-tim', 'aria-hidden': 'true' }), 'Danh sách biên bản & quyết định trong kỳ'), h('span', { class: 'nhan' }, `${loc.length} hồ sơ`)),
        loc.length === 0 ? h('p', { class: 'trong-rong' }, 'Không có hồ sơ nào khớp bộ lọc.') : h('div', { class: 'cuon' }, h('table', { class: 'bang-ho-so' },
          h('thead', {}, h('tr', {}, ['Số BB / Ngày lập', 'Số QĐ / Ngày', 'Đối tượng vi phạm', 'Đơn vị', 'Hành vi vi phạm', 'Tiền phạt (đồng)'].map((t, i) => h('th', { class: i === 5 ? 'so' : '' }, t)))),
          h('tbody', {}, phan.map((v) => h('tr', {},
            h('td', { class: 'ma' }, h('div', { class: 'ma-so' }, v.so_bb), h('div', { class: 'nhat so-mono' }, ngayVN(v.ngay_bb))),
            h('td', {}, v.so_qd ? [h('div', { class: 'so-mono' }, v.so_qd), h('div', { class: 'nhat so-mono' }, ngayVN(v.ngay_qd))] : h('span', { class: 'nhan cho' }, 'Chưa ra QĐ')),
            h('td', {}, h('div', {}, v.ten_vi_pham), h('span', { class: 'chip-nho' }, LOAI_NHAN[v.loai_doi_tuong] || 'Khác')),
            h('td', {}, h('div', {}, v.don_vi), h('div', { class: 'nhat' }, tenDV[v.don_vi] || '')),
            h('td', { class: 'dai' }, h('div', { class: 'cat-2' }, v.hanh_vi), v.can_cu ? h('div', { class: 'can-cu' }, v.can_cu) : null),
            h('td', { class: 'so' }, v.so_tien ? [h('div', { class: 'so-mono dam' }, tienVN(v.so_tien)), h('div', { class: `nhat ${tinhTrangTien(v) === 'Chưa nộp' ? 'chu-xau' : ''}` }, tinhTrangTien(v))] : '—')))))),
        loc.length > SO_DONG_TRANG ? h('div', { class: 'phan-trang' },
          h('span', { class: 'nhat' }, `Hiển thị ${trang * SO_DONG_TRANG + 1}–${Math.min(loc.length, (trang + 1) * SO_DONG_TRANG)} trên ${loc.length} hồ sơ`),
          h('div', { class: 'nut-trang' },
            h('button', { type: 'button', class: 'nho', disabled: trang === 0, 'aria-label': 'Trang trước', onclick: () => { trang--; veDs(); } }, '‹'),
            Array.from({ length: soTrang }, (_, i) => h('button', { type: 'button', class: `nho${i === trang ? ' dang' : ''}`, 'aria-current': i === trang ? 'page' : null, onclick: () => { trang = i; veDs(); } }, i + 1)),
            h('button', { type: 'button', class: 'nho', disabled: trang >= soTrang - 1, 'aria-label': 'Trang sau', onclick: () => { trang++; veDs(); } }, '›'))) : null);
    };
    const datLai = h('button', { type: 'button', onclick: () => { timO.value = ''; dvO.value = ''; ttO.value = ''; trang = 0; veDs(); } }, 'Đặt lại bộ lọc');
    const boLoc = h('div', { class: 'the the-loc' },
      h('div', { class: 'hang-dau' }, h('h3', {}, h('span', { class: 'o-icon nho' }, bieuTuong('loc', 16)), 'Bộ lọc & tra cứu hồ sơ trong kỳ'), datLai),
      h('div', { class: 'luoi-loc' },
        h('label', { class: 'o' }, 'Từ khoá tra cứu', timO),
        laNguoiNhap ? null : h('label', { class: 'o' }, 'Đơn vị', dvO),
        h('label', { class: 'o' }, 'Tình trạng thi hành', ttO)));
    const theDs = h('div', { class: 'the the-ds' }, khungDs);

    // ---------- hoạt động gần đây ----------
    const viecMoi = h('div', { class: 'the' }, h('h3', {}, 'Hoạt động gần đây'),
      nhatKy.length === 0 ? h('p', { class: 'trong-rong' }, 'Chưa có hoạt động nào.')
        : h('ul', { class: 'viec-moi' }, nhatKy.map((r) => h('li', {},
          h('span', {}, h('strong', {}, NHAN_HANH_DONG[r.hanh_dong] || r.hanh_dong), r.ma_vu ? ` · ${r.ma_vu}` : ''),
          tomTatThayDoi(r)[0] ? h('span', { class: 'nhat' }, tomTatThayDoi(r)[0]) : null,
          h('span', { class: 'gio' }, `${gioVN(r.thoi_gian)}${r.nguoi ? ` · ${r.nguoi}` : ''}`)))));

    // XP-LV: thống kê theo lĩnh vực của kỳ đang xem (đơn vị: vụ của mình)
    const tkLV = thongKeLinhVuc(nay.vuKy);
    const theLinhVuc = h('div', { class: 'the' }, h('h3', {}, 'Theo lĩnh vực trong kỳ'),
      h('div', { class: 'cuon' }, h('table', {},
        h('thead', {}, h('tr', {}, ['Lĩnh vực', 'Số vụ', 'Số quyết định', 'Tiền phạt (đồng)'].map((t, i) => h('th', { class: i ? 'so' : '' }, t)))),
        h('tbody', {}, tkLV.dong.map((d) => h('tr', {}, h('td', {}, d.ten), h('td', { class: 'so' }, d.so_vu), h('td', { class: 'so' }, d.so_qd), h('td', { class: 'so' }, tienVN(d.tien)))),
          h('tr', { class: 'tong' }, h('td', {}, 'Cộng'), h('td', { class: 'so' }, tkLV.tong.so_vu), h('td', { class: 'so' }, tkLV.tong.so_qd), h('td', { class: 'so' }, tienVN(tkLV.tong.tien)))))));
    xoa(khung).append(hang1, h('div', { class: 'hang-the' }, theBieuDo, phanBo), theLinhVuc, boLoc, h('div', { class: 'hang-the' }, theDs, viecMoi));
    veDs();
    [timO, dvO, ttO].forEach((o) => { o.oninput = () => { trang = 0; veDs(); }; });
  };

  const xuatExcel = laNguoiNhap ? null : h('button', { type: 'button', onclick: async () => {
    try {
      const { taiXuong, MIME_XLSX } = await import('../xuat/goi.js');
      const { taoExcelToanSo } = await import('../xuat/xlsx.js');
      taiXuong(`So-theo-doi-xu-phat-${new Date().toISOString().slice(0, 10)}.xlsx`, await taoExcelToanSo(dsVu, dsLanNop), MIME_XLSX);
      ctx.thongBao('Đã tạo tệp Excel — xem trong thư mục Tải xuống.');
    } catch (e) { ctx.thongBao(`Không xuất được: ${e.message}`, 'loi'); }
  } }, bieuTuong('tai', 16), 'Xuất Excel toàn sổ');

  chonKy.addEventListener('change', () => { tuO.value = ''; denO.value = ''; trang = 0; ve(); });
  [tuO, denO].forEach((o) => o.addEventListener('change', () => { trang = 0; ve(); }));   // thiếu một ô thì nhắc chọn đủ, không giữ số của khoảng cũ
  main.append(
    khoiChao(ctx),   // XP-CHAO: lời chào + việc cần làm, giọng theo vai
    h('div', { class: 'dau-man' },
      dauTrang('Phòng Pháp chế · Cảng vụ HKMT', laNguoiNhap ? `Tổng hợp số liệu — đơn vị ${ctx.nguoi.don_vi}` : 'Tổng hợp số liệu vi phạm hành chính',
        'Số liệu tính trực tiếp từ sổ theo dõi; vụ đã huỷ không tính.'),
      h('div', { class: 'thao-tac-dau' },
        h('label', { class: 'o' }, 'Kỳ báo cáo', chonKy),
        h('label', { class: 'o' }, 'Từ ngày', tuO),
        h('label', { class: 'o' }, 'Đến ngày', denO),
        xuatExcel,
        laNguoiNhap ? null : h('a', { class: 'nut chinh', href: '#/bao_cao' }, bieuTuong('bao_cao', 16), 'Lập báo cáo theo mẫu'))),
    chuThich,
    khung);
  ve();
}

// Khung "Cài đặt hệ thống" (theo bản Stitch): đầu trang + thẻ trạng thái + tab con (Chốt số liệu kỳ / Nhật ký hệ thống /
// Danh mục hành vi / Tài khoản) + cột phải. XP-R2-7: Không gian làm việc (giao diện, cỡ chữ, mật độ bảng — lưu trên máy)
// và Cấu trúc mã hồ sơ (mẫu mã đổi được, chỉ quản trị, có nhật ký). Chỉ hiện thông tin THẬT của hệ, không số liệu trang trí.
import { h, xoa, ngayVN, dauTrang, bieuTuong } from '../dom.js';

const the = (icon, nhan, gt, phu) => h('div', { class: 'the the-trang-thai' },
  h('span', { class: 'o-icon' }, bieuTuong(icon, 18)),
  h('div', {}, h('div', { class: 'nhan-so' }, nhan), h('div', { class: 'gt-tt' }, gt), phu ? h('div', { class: 'nhat' }, phu) : null));

/** Nhóm nút chọn 1 trong n (segmented). */
const phanDoan = (nhan, ds, dangChon, khiChon) => h('div', { class: 'phan-doan', role: 'group', 'aria-label': nhan },
  ds.map(([gt, chu]) => h('button', {
    type: 'button', class: dangChon === gt ? 'dang' : '', 'aria-pressed': String(dangChon === gt),
    onclick: (e) => { khiChon(gt); e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => { b.classList.toggle('dang', b === e.currentTarget); b.setAttribute('aria-pressed', String(b === e.currentTarget)); }); },
  }, chu)));

// ----- Mẫu mã hồ sơ: dựng mã xem trước (cùng luật với hàm SQL xl_dung_ma / xl_kiem_mau_ma) -----
const KHOI = ['DV', 'YYYY', 'YY', 'MM', 'DD', 'YYMMDD', 'NN', 'NNN'];
export function kiemMauMa(mau) {
  const s = String(mau || '').trim();
  if (!s || s.length > 60) return 'Mẫu mã trống hoặc dài quá 60 ký tự';
  const khoi = [...s.matchAll(/\{([A-Z]+)\}/g)].map((m) => m[1]);
  if (!khoi.length) return 'Mẫu mã phải có các khối trong ngoặc nhọn, vd {DV}-{YYMMDD}-{NN}';
  if (khoi.some((k) => !KHOI.includes(k))) return 'Khối không cho phép: chỉ dùng {DV} {YYYY} {YY} {MM} {DD} {YYMMDD} {NN} {NNN}';
  if (!/^[-_./]*$/.test(s.replace(/\{[A-Z]+\}/g, ''))) return 'Giữa các khối chỉ được dùng ký tự nối - _ . /';
  if (!khoi.includes('DV')) return 'Mẫu mã phải có {DV} (mã đơn vị)';
  if (!khoi.includes('NN') && !khoi.includes('NNN')) return 'Mẫu mã phải có số thứ tự {NN} hoặc {NNN}';
  if (!(khoi.includes('YYMMDD') || ((khoi.includes('YY') || khoi.includes('YYYY')) && khoi.includes('MM') && khoi.includes('DD')))) return 'Mẫu mã phải có đủ ngày biên bản: {YYMMDD} hoặc năm ({YY}/{YYYY}) + {MM} + {DD}';
  if (new Set(khoi).size !== khoi.length) return 'Mỗi khối chỉ dùng một lần';
  return null;
}
export function dungMa(mau, dv, ngayISO, so) {
  const [y, m, d] = ngayISO.split('-');
  return mau.replace('{YYMMDD}', `${y.slice(2)}${m}${d}`).replace('{YYYY}', y).replace('{YY}', y.slice(2)).replace('{MM}', m).replace('{DD}', d)
    .replace('{DV}', dv).replace('{NNN}', so < 1000 ? String(so).padStart(3, '0') : String(so)).replace('{NN}', so < 100 ? String(so).padStart(2, '0') : String(so));
}

function theMauMa(ctx, mauHienTai) {
  const laQT = ctx.nguoi.vai === 'quan_tri';
  const o = h('input', { type: 'text', value: mauHienTai, maxlength: 60, 'aria-label': 'Mẫu mã hồ sơ', spellcheck: 'false', disabled: !laQT });
  const xem = h('code', { class: 'ma-mau' });
  const loi = h('div', {});
  const ve = () => {
    const e = kiemMauMa(o.value);
    xoa(loi);
    if (e) { xem.textContent = '—'; loi.append(h('div', { class: 'hop loi' }, e)); }
    else xem.textContent = `${dungMa(o.value.trim(), 'CXR', '2026-11-27', 1)} · ${dungMa(o.value.trim(), 'ATHK', '2026-11-27', 12)}`;
    nutLuu.disabled = !!e || o.value.trim() === mauHienTai;
  };
  const nutLuu = h('button', { type: 'button', class: 'chinh', disabled: true, onclick: async () => {
    if (!(await ctx.xacNhan('Đổi cấu trúc mã hồ sơ', `Áp mẫu "${o.value.trim()}" cho hồ sơ mới và hồ sơ đổi ngày biên bản? Mã cũ giữ nguyên; số đã cấp không bao giờ cấp lại. Thay đổi được ghi nhật ký.`, 'Áp mẫu mới'))) return;
    if (await ctx.thucHien(() => ctx.api.rpc('dat_mau_ma_vu', { p_mau: o.value.trim() })) !== undefined) { ctx.thongBao('Đã đổi cấu trúc mã hồ sơ.'); ctx.lamMoi(); }
  } }, 'Lưu mẫu mã');
  o.addEventListener('input', ve);
  ve();
  return h('div', { class: 'the' }, h('h3', {}, 'Cấu trúc mã hồ sơ'),
    h('label', { class: 'o' }, h('span', {}, 'Mẫu mã'), o),
    h('div', { class: 'nhat' }, 'Ví dụ: ', xem),
    h('p', { class: 'nhat' }, 'Khối: {DV} đơn vị · {YYYY}/{YY} năm · {MM} tháng · {DD} ngày · {YYMMDD} · {NN}/{NNN} số thứ tự; nối bằng - _ . /. Số thứ tự đếm theo đơn vị + ngày lập biên bản.'),
    loi,
    laQT ? nutLuu : h('p', { class: 'nhat' }, 'Chỉ quản trị đổi được mẫu mã.'));
}

export async function dungKhungCaiDat(ctx, main, tabCon, vung) {
  const [dsKhoa, dsDN, dsCH] = await Promise.all([ctx.api.lay('moc_khoa'), ctx.api.lay('de_nghi'), ctx.api.lay('cau_hinh').catch(() => [])]);
  const chot = dsKhoa.filter((m) => m.dang_khoa).reduce((a, m) => (m.den_ngay > a ? m.den_ngay : a), '');
  const cho = dsDN.filter((d) => d.trang_thai === 'cho').length;
  const thu = ctx.api.che_do === 'gia_lap';
  const mauMa = (dsCH.find((r) => r.khoa === 'mau_ma_vu')?.gia_tri) || '{DV}-{YYMMDD}-{NN}';
  const laPhapChe = ['nguoi_duyet', 'quan_tri'].includes(ctx.nguoi.vai);

  const kg = ctx.khongGian;
  const chonGD = h('select', { 'aria-label': 'Giao diện', onchange: (e) => kg.dat('giao_dien', e.target.value) },
    kg.giaoDien.map(([gt, chu]) => h('option', { value: gt, selected: kg.lay('giao_dien') === gt }, chu)));

  const ray = h('aside', { class: 'ray' },
    h('div', { class: 'the' }, h('h3', {}, 'Không gian làm việc'),
      h('label', { class: 'o' }, h('span', {}, 'Giao diện'), chonGD),
      h('div', { class: 'nhan-so' }, 'Cỡ chữ'),
      phanDoan('Cỡ chữ', [[1, '100%'], [1.25, '125%'], [1.5, '150%']], ctx.coHienThi.lay(), (co) => ctx.coHienThi.dat(co)),
      h('div', { class: 'nhan-so' }, 'Mật độ bảng'),
      phanDoan('Mật độ bảng', [['gon', 'Gọn'], ['thoang', 'Thoáng']], kg.lay('mat_do'), (v) => kg.dat('mat_do', v)),
      h('p', { class: 'nhat' }, 'Lưu trên máy này, mỗi người một kiểu. Cỡ chữ áp dụng trên màn hình rộng (từ 1024px); điện thoại giữ cỡ gốc.')),
    laPhapChe ? theMauMa(ctx, mauMa) : null,
    h('div', { class: 'the' }, h('h3', {}, 'Quy tắc đếm số liệu'),
      h('dl', { class: 'quy-tac' },
        h('dt', {}, 'Mã vụ'), h('dd', {}, h('code', {}, mauMa), ' — đổi ngày biên bản thì cấp mã mới; số đã cấp không cấp lại.'),
        h('dt', {}, 'Kỳ tháng'), h('dd', {}, 'Từ ngày 10 tháng trước đến ngày 09 tháng báo cáo (đổi được khi lập báo cáo).'),
        h('dt', {}, 'Xếp kỳ'), h('dd', {}, 'Theo ngày quyết định; vụ chưa có quyết định xếp theo ngày lập biên bản.'),
        h('dt', {}, 'Tiền đã thu'), h('dd', {}, 'Cộng theo ngày nộp của từng lần nộp nằm trong kỳ.'))),
    h('div', { class: 'the' }, h('h3', {}, 'An toàn dữ liệu'),
      h('ul', { class: 'ds-dau' },
        h('li', {}, 'Đơn vị gửi hồ sơ → pháp chế duyệt mới vào sổ.'),
        h('li', {}, 'Pháp chế sửa thẳng trên Sổ: bản cũ tự sao lưu thành "Đã huỷ (bản cũ)", không tính vào báo cáo.'),
        h('li', {}, 'Nhật ký chỉ thêm — không ai sửa hay xoá được, kể cả quản trị.'),
        h('li', {}, 'Không xoá hồ sơ, không xoá dòng danh mục: chỉ huỷ / đóng hiệu lực.'))));

  main.append(
    h('div', { class: 'dau-man' }, dauTrang('Quản trị & cấu hình tập trung', 'Cài đặt hệ thống & dữ liệu danh mục', 'Chốt số liệu kỳ báo cáo, nhật ký, danh mục hành vi và phân quyền tài khoản. Mọi thay đổi đều được ghi vào nhật ký.')),
    h('div', { class: 'luoi-tt' },
      the('khien', 'Nguồn dữ liệu', thu ? 'Giả lập trong trình duyệt' : 'Máy chủ Supabase', thu ? 'Dữ liệu giả để thử, không lưu lên mạng' : 'Đăng nhập bằng tài khoản Google'),
      the('khoa', 'Chốt số liệu', chot ? `Đến hết ngày ${ngayVN(chot)}` : 'Chưa chốt kỳ nào', chot ? 'Vụ có quyết định từ ngày này trở về trước thuộc kỳ đã chốt' : 'Có thể chốt ở mục "Chốt số liệu kỳ"'),
      the('cho', ctx.nguoi.vai === 'nguoi_nhap' ? 'Hồ sơ đã gửi, chờ nhận' : 'Hồ sơ chờ duyệt', String(cho), cho ? 'Xem ở Nhập liệu hồ sơ' : 'Không có hồ sơ nào đang chờ')),
    h('div', { class: 'hai-cot' }, h('div', { class: 'cot-chinh' }, tabCon || '', vung), ray));
}

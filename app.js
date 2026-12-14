// Khung ứng dụng: đăng nhập, thanh điều hướng theo vai, các tiện ích dùng chung (thông báo, hộp thoại).
import { datLinhVuc } from './linh-vuc.js';
import { manMayChuTat } from './may-chu-tat.js';
import { h, xoa, dat, bieuTuong } from './dom.js';
import { NHAN_VAI } from './truong.js';

// Mỗi màn thuộc 1 trong 4 nhóm trên thanh ngang; trong nhóm có tab con. Đường dẫn cũ (#/vu, #/duyet, #/khoa…) giữ nguyên.
// XP-R4: ĐƠN VỊ (nguoi_nhap) KHÔNG thấy nhóm "Báo cáo" và "Cài đặt hệ thống" — chỉ người duyệt + quản trị (ẩn tab nhờ
// nhomCuaVai, chặn đường dẫn ở dungManHinh). Đơn vị xem lịch sử từng vụ bằng nút "Lịch sử"; cỡ chữ/giao diện ở menu tài khoản.
const MAN_HINH = {
  vu:         { nhan: 'Hồ sơ vi phạm',           nhom: 'nhap',    vai: ['nguoi_nhap', 'nguoi_duyet', 'quan_tri'], tai: () => import('./views/vu.js') },
  de_nghi:    { nhan: 'Hồ sơ đã gửi',            nhom: 'nhap',    vai: ['nguoi_nhap'],                            tai: () => import('./views/de-nghi.js') },
  phu_luc:    { nhan: 'Phụ lục tháng',            nhom: 'nhap',    vai: ['nguoi_nhap', 'nguoi_duyet', 'quan_tri'], tai: () => import('./views/phu-luc.js') },   // XP-R5-3: đơn vị nhập, người duyệt tổng hợp
  duyet:      { nhan: 'Hồ sơ chờ duyệt',         nhom: 'nhap',    vai: ['nguoi_duyet', 'quan_tri'],               tai: () => import('./views/duyet.js') },
  tong_quan:  { nhan: 'Tổng hợp số liệu',        nhom: 'tong',    vai: ['nguoi_nhap', 'nguoi_duyet', 'quan_tri'], tai: () => import('./views/tong-quan.js') },
  sap_han:    { nhan: 'Sắp đến hạn',            nhom: 'tong',    vai: ['nguoi_nhap', 'nguoi_duyet', 'quan_tri'], tai: () => import('./views/sap-han.js') },   // XP-R6-B
  bao_cao:    { nhan: 'Báo cáo theo mẫu',        nhom: 'bao_cao', vai: ['nguoi_duyet', 'quan_tri'],               tai: () => import('./views/bao-cao.js') },
  bao_cao_yc: { nhan: 'Báo cáo theo yêu cầu',    nhom: 'bao_cao', vai: ['nguoi_duyet', 'quan_tri'],               tai: () => import('./views/bao-cao-yc.js') },
  khoa:       { nhan: 'Chốt số liệu kỳ',         nhom: 'cai_dat', vai: ['nguoi_duyet', 'quan_tri'],               tai: () => import('./views/khoa.js') },
  nhat_ky:    { nhan: 'Nhật ký hệ thống',        nhom: 'cai_dat', vai: ['nguoi_duyet', 'quan_tri'],               tai: () => import('./views/nhat-ky.js') },
  danh_muc:   { nhan: 'Danh mục hành vi',        nhom: 'cai_dat', vai: ['nguoi_duyet', 'quan_tri'],               tai: () => import('./views/danh-muc.js') },
  tai_khoan:  { nhan: 'Tài khoản & phân quyền',  nhom: 'cai_dat', vai: ['quan_tri'],                              tai: () => import('./views/tai-khoan.js') },
  han_cau_hinh: { nhan: 'Nhắc hạn',               nhom: 'cai_dat', vai: ['nguoi_duyet', 'quan_tri'],               tai: () => import('./views/han-cau-hinh.js') },   // XP-R6-B
  linh_vuc:   { nhan: 'Danh mục lĩnh vực',       nhom: 'cai_dat', vai: ['nguoi_duyet', 'quan_tri'],               tai: () => import('./views/linh-vuc.js') },   // XP-LV
  tinh_trang: { nhan: 'Tình trạng hệ thống',     nhom: 'cai_dat', vai: ['quan_tri'],                              tai: () => import('./views/tinh-trang.js') },   // XP-R6-A
  huong_dan:  { nhan: 'Hướng dẫn sử dụng',       nhom: 'tro_giup', vai: ['nguoi_nhap', 'nguoi_duyet', 'quan_tri'], tai: () => import('./views/huong-dan.js') },   // XP-R6-A: không hiện ở thanh chính, mở bằng nút "?"
  thanh_phan: { nhan: 'Kho thành phần',           nhom: 'cai_dat', vai: ['quan_tri'],                              tai: () => import('./views/thanh-phan.js') },   // XP-UI6: chỉ quản trị
};
const NHOM = [
  { ma: 'tong', nhan: 'Tổng hợp số liệu', ngan: 'Tổng hợp' },   // XP-CHAO: đứng đầu (màn này có lời chào)
  { ma: 'nhap', nhan: 'Nhập liệu hồ sơ', ngan: 'Nhập liệu' },
  { ma: 'bao_cao', nhan: 'Báo cáo', ngan: 'Báo cáo' },
  { ma: 'cai_dat', nhan: 'Cài đặt hệ thống', ngan: 'Cài đặt' },
];
const MAN_DAU_THEO_VAI = { nguoi_nhap: 'tong_quan', nguoi_duyet: 'tong_quan', quan_tri: 'tong_quan' };

/** Các màn (theo thứ tự) của 1 nhóm mà vai này được vào. */
const manCuaNhom = (nhom, vai) => Object.entries(MAN_HINH).filter(([, m]) => m.nhom === nhom && m.vai.includes(vai)).map(([ten]) => ten);
/** Các nhóm hiện trên thanh điều hướng của vai (nhóm không còn màn nào thì ẩn hẳn). */
const nhomCuaVai = (vai) => NHOM.map((n) => ({ ...n, man: manCuaNhom(n.ma, vai) })).filter((n) => n.man.length);

// ---------- Cỡ hiển thị (mặc định 125% trên màn hình rộng; điện thoại giữ 100%) ----------
const KHOA_CO = 'xp_co_hien_thi';
const layCoHienThi = () => Number(localStorage.getItem(KHOA_CO) || '1.25');
function apDungCo() {
  const co = layCoHienThi();
  document.documentElement.style.zoom = window.innerWidth >= 1024 ? String(co) : '';
}
apDungCo();
window.addEventListener('resize', apDungCo);

// ---------- Không gian làm việc (XP-R2-7): giao diện + mật độ bảng, lưu trên máy từng người ----------
// Giao diện = bộ biến CSS gắn theo html[data-giao-dien]; thêm giao diện mới chỉ cần thêm 1 khối biến trong styles.css + 1 dòng ở đây.
const GIAO_DIEN = [['giay-tim', 'Giấy – tím'], ['teal-mint', 'Teal – Mint'], ['pastel-blueberry', 'Pastel Blueberry'], ['pink-candy', 'Pink Candy'], ['teal-mint-toi', 'Teal – Mint tối'], ['pink-candy-toi', 'Pink Candy tối'], ['theo-may', 'Theo máy: Giấy–tím ↔ Teal–Mint tối'], ['theo-may-pink', 'Theo máy: Pink Candy ↔ Pink Candy tối']];
const KG = { giao_dien: ['xp_giao_dien', 'giay-tim'], mat_do: ['xp_mat_do', 'gon'] };
const layKG = (k) => localStorage.getItem(KG[k][0]) || KG[k][1];
/** "Theo máy" = chế độ tối của hệ điều hành → giao diện tối của CẶP; sáng → giao diện sáng của cặp. Mỗi lựa chọn là một cặp [sáng, tối]. */
const CAP_THEO_MAY = { 'theo-may': ['giay-tim', 'teal-mint-toi'], 'theo-may-pink': ['pink-candy', 'pink-candy-toi'] };
const mayToi = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function giaoDienHieuLuc() {
  const gd = GIAO_DIEN.some(([k]) => k === layKG('giao_dien')) ? layKG('giao_dien') : 'giay-tim';   // giá trị lạ trong máy → về mặc định
  const cap = CAP_THEO_MAY[gd];
  return cap ? (mayToi && mayToi.matches ? cap[1] : cap[0]) : gd;
}
function apDungKG() {
  const gd = giaoDienHieuLuc();
  document.documentElement.dataset.giaoDien = gd;
  document.documentElement.dataset.theme = gd;
  document.documentElement.dataset.matDo = layKG('mat_do');
}
if (mayToi && mayToi.addEventListener) mayToi.addEventListener('change', () => { if (CAP_THEO_MAY[layKG('giao_dien')]) apDungKG(); });
apDungKG();

const goc = document.getElementById('goc');
const ctx = { api: null, nguoi: null, donVi: [] };
ctx.coHienThi = { lay: layCoHienThi, dat: (co) => { localStorage.setItem(KHOA_CO, String(co)); apDungCo(); } };
ctx.khongGian = { lay: layKG, dat: (k, v) => { localStorage.setItem(KG[k][0], v); apDungKG(); }, giaoDien: GIAO_DIEN };

// ---------- Tiện ích dùng chung ----------
const khungThongBao = h('div', { id: 'thong-bao' });
document.body.append(khungThongBao);

ctx.thongBao = (noiDung, loai = 'ok') => {
  const el = h('div', { class: `hop ${loai}` }, noiDung);
  khungThongBao.append(el);
  setTimeout(() => el.remove(), loai === 'loi' ? 9000 : 5000);
};

/** Hộp thoại. Trả về { dong() }. */
ctx.hopThoai = ({ tieuDe, than, nut = [], lop = '' }) => {
  const dong = () => phu.remove();
  const phu = h('div', { class: 'phu' },
    h('div', { class: `hop-thoai ${lop}`, role: 'dialog', 'aria-label': tieuDe },
      h('header', {}, h('h3', {}, tieuDe), h('button', { class: 'nho', type: 'button', onclick: dong, 'aria-label': 'Đóng' }, '✕')),
      h('div', { class: 'than' }, than),
      nut.length ? h('footer', {}, nut) : null));
  document.body.append(phu);
  return { dong, phu };
};

/** Hỏi một dòng lý do (bắt buộc). Trả về chuỗi hoặc null nếu bỏ qua. */
ctx.hoiLyDo = (tieuDe, goiY = 'Lý do…') => new Promise((xong) => {
  const o = h('textarea', { placeholder: goiY, 'aria-label': tieuDe });
  const loi = h('div', {});
  const ht = ctx.hopThoai({
    tieuDe,
    than: [o, loi],
    nut: [
      h('button', { type: 'button', onclick: () => { ht.dong(); xong(null); } }, 'Bỏ qua'),
      h('button', { class: 'chinh', type: 'button', onclick: () => {
        if (!o.value.trim()) { xoa(loi).append(h('div', { class: 'hop loi' }, 'Phải ghi lý do')); return; }
        ht.dong(); xong(o.value.trim());
      } }, 'Xác nhận'),
    ],
  });
  o.focus();
});

/** Hộp xác nhận. Trả về true/false. */
ctx.xacNhan = (tieuDe, noiDung, nhanOk = 'Đồng ý') => new Promise((xong) => {
  const ht = ctx.hopThoai({
    tieuDe, than: h('p', {}, noiDung),
    nut: [h('button', { type: 'button', onclick: () => { ht.dong(); xong(false); } }, 'Không'),
          h('button', { class: 'chinh', type: 'button', onclick: () => { ht.dong(); xong(true); } }, nhanOk)],
  });
});

/** Chạy một thao tác ghi; lỗi hiện thành thông báo đỏ. Trả về kết quả hoặc undefined khi lỗi. */
ctx.thucHien = async (viec) => {
  try { return await viec(); } catch (e) { ctx.thongBao(e.message || String(e), 'loi'); return undefined; }
};

ctx.lamMoi = () => dungManHinh();
ctx.diDen = (ten) => { if (location.hash === `#/${ten}`) dungManHinh(); else location.hash = `#/${ten}`; };

// ---------- Khung ----------
let cheDangDung = null;

async function dungManHinh() {
  const ten = (location.hash.match(/^#\/([a-z_]+)/) || [])[1];
  const vai = ctx.nguoi?.vai;
  const man = MAN_HINH[ten];
  // Màn không có / không thuộc quyền vai này (vd đơn vị gõ thẳng #/bao_cao, #/khoa, #/cai_dat) → về màn mặc định, KHÔNG dựng khung màn đó
  if (!man || !man.vai.includes(vai)) { ctx.diDen(MAN_DAU_THEO_VAI[vai] || 'tong_quan'); return; }
  cheDangDung = ten;
  const main = document.getElementById('noi-dung');
  xoa(main).append(h('p', { class: 'dang-tai' }, 'Đang tải…'));
  try {
    ctx.donVi = await ctx.api.lay('don_vi', { sapXep: 'ma' });
    datLinhVuc(await ctx.api.lay('linh_vuc'));   // XP-LV: tên lĩnh vực dùng chung cho sổ, form, Excel, thống kê
    const mod = await man.tai();
    const cung = manCuaNhom(man.nhom, vai);
    const tabCon = cung.length > 1
      ? h('nav', { class: 'tab-con', 'aria-label': 'Mục con' }, cung.map((t) => h('a', { href: `#/${t}`, 'data-man': t, class: t === ten ? 'dang' : '' }, bieuTuong(t === 'vu' ? 'vu' : t === 'duyet' ? 'cho' : t === 'de_nghi' ? 'nhap' : t === 'danh_muc' ? 'qd' : t === 'bao_cao_yc' ? 'loc' : t === 'phu_luc' ? 'bao_cao' : t === 'linh_vuc' ? 'qd' : t === 'tinh_trang' ? 'khien' : t === 'sap_han' ? 'cho' : t === 'han_cau_hinh' ? 'cho' : t === 'thanh_phan' ? 'khien' : t, 16), MAN_HINH[t].nhan)))
      : null;
    const vung = h('div', { class: 'vung-man' });
    xoa(main);
    if (man.nhom === 'cai_dat') {
      const { dungKhungCaiDat } = await import('./views/cai-dat.js');
      await dungKhungCaiDat(ctx, main, tabCon, vung);
    } else {
      main.append(tabCon || '', vung);
    }
    await mod.hien(ctx, vung);
  } catch (e) {
    if (e?.mayChuTat) xoa(main).append(manMayChuTat(h, () => dungManHinh()));   // XP-L1a
    else xoa(main).append(h('div', { class: 'hop loi' }, `Lỗi: ${e.message}`));
    console.error(e);
  }
  capNhatTab();
}

/** Bảng → card trên điện thoại: mỗi ô mang nhãn cột (CSS hiện bằng ::before). Chạy lại mỗi khi nội dung đổi. */
function ganNhanBang(goc2) {
  goc2.querySelectorAll('table:not(.bieu01):not(.giu)').forEach((t) => {
    const nhan = [...t.querySelectorAll('thead th')].map((th) => th.textContent.trim());
    t.querySelectorAll('tbody tr').forEach((tr) => [...tr.children].forEach((td, i) => { if (td.tagName === 'TD' && !td.hasAttribute('data-nhan') && nhan[i] !== undefined) td.setAttribute('data-nhan', nhan[i]); }));
  });
}
let quanSat = null;
function batQuanSatBang() {
  const main = document.getElementById('noi-dung');
  if (!main) return;
  quanSat?.disconnect();
  quanSat = new MutationObserver(() => ganNhanBang(main));
  quanSat.observe(main, { childList: true, subtree: true });
  ganNhanBang(main);
}

function capNhatTab() {
  const nhom = MAN_HINH[cheDangDung]?.nhom;
  document.querySelectorAll('nav.tab a').forEach((a) => a.classList.toggle('dang', a.dataset.nhom === nhom));
  demChoDuyet();
}

async function demChoDuyet() {
  if (ctx.nguoi?.vai === 'nguoi_nhap') return;
  try {
    const ds = await ctx.api.lay('de_nghi');
    const n = ds.filter((d) => d.trang_thai === 'cho').length;
    for (const dau of document.querySelectorAll('nav.tab a[data-nhom=nhap], nav.tab-con a[data-man=duyet]')) {
      dau.querySelector('.dem')?.remove();
      if (n) dau.append(h('span', { class: 'dem' }, n));
    }
  } catch { /* bỏ qua */ }
}

function dungKhung() {
  const { nguoi, api } = ctx;
  const chonNguoi = api.che_do === 'gia_lap'
    ? h('select', { 'aria-label': 'Đăng nhập thử như', onchange: async (e) => { await api.dangNhap(e.target.value); await vaoPhien(); } },
        api.taiKhoanThu.map((t) => h('option', { value: t.email, selected: t.email === api.emailHienTai() }, t.ten)))
    : null;
  dat(goc,
    h('div', { class: 'khung-tren' },
    h('div', { class: 'dau' },
      h('div', { class: 'thuong-hieu' }, h('span', { class: 'logo', 'aria-hidden': 'true' }, bieuTuong('khien', 20)),
        h('div', {}, h('h1', {}, 'Sổ theo dõi xử phạt VPHC'), h('span', { class: 'nhat' }, 'Cảng vụ Hàng không miền Trung · Pháp chế'))),
      h('div', { class: 'nguoi' },
        chonNguoi ? ['Đăng nhập thử như:', chonNguoi] : null,
        h('span', { class: 'the-vai' }, NHAN_VAI[nguoi.vai] + (nguoi.don_vi ? ` · ${nguoi.don_vi}` : '')),
        h('a', { href: '#/huong_dan', class: 'nut-tro-giup', 'aria-label': 'Hướng dẫn sử dụng', title: 'Hướng dẫn sử dụng' }, '?'),
        h('button', { type: 'button', class: 'nut-tai-khoan', 'aria-label': `Tài khoản ${nguoi.email} — cỡ chữ, giao diện, đăng xuất`, 'aria-haspopup': 'dialog', onclick: moMenuTaiKhoan },
          h('span', { class: 'avatar', 'aria-hidden': 'true' }, (nguoi.ten || nguoi.email || '?').trim().charAt(0).toUpperCase())))),
    api.che_do === 'gia_lap'
      ? h('div', { class: 'banner-thu' }, 'CHẾ ĐỘ THỬ: dữ liệu giả, chạy ngay trong trình duyệt, chưa nối Supabase. Chọn người ở góc phải để thử từng vai.')
      : null,
    h('nav', { class: 'tab', 'aria-label': 'Chức năng chính' }, nhomCuaVai(nguoi.vai)
      .map((n) => h('a', { href: `#/${n.ma === 'tong' ? 'tong_quan' : n.man[0]}`, 'data-nhom': n.ma, 'aria-label': n.nhan }, bieuTuong(n.ma), h('span', { class: 'nhan-dai' }, n.nhan), h('span', { class: 'nhan-ngan', 'aria-hidden': 'true' }, n.ngan))))),
    h('main', { id: 'noi-dung' }));
  batQuanSatBang();
}

/** Menu tài khoản (avatar, mọi vai): email + vai, không gian làm việc (giao diện, cỡ chữ, mật độ bảng — lưu trên máy), đăng xuất. */
function moMenuTaiKhoan() {
  const { nguoi, api } = ctx;
  const phanDoan = (nhan, ds, dang, khiChon) => h('div', { class: 'phan-doan', role: 'group', 'aria-label': nhan },
    ds.map(([gt, chu]) => h('button', { type: 'button', class: dang === gt ? 'dang' : '', 'aria-pressed': String(dang === gt),
      onclick: (e) => { khiChon(gt); e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => { b.classList.toggle('dang', b === e.currentTarget); b.setAttribute('aria-pressed', String(b === e.currentTarget)); }); } }, chu)));
  const kg = ctx.khongGian;
  const chuDau = (nguoi.ten || nguoi.email || '?').trim().charAt(0).toUpperCase();
  const ht = ctx.hopThoai({
    tieuDe: 'Tài khoản', lop: 'menu-tk',
    than: [
      h('div', { class: 'tk-dau' }, h('span', { class: 'avatar lon', 'aria-hidden': 'true' }, chuDau),
        h('div', {}, h('strong', {}, nguoi.ten || nguoi.email), h('div', { class: 'nhat' }, nguoi.email), h('div', { class: 'nhat' }, NHAN_VAI[nguoi.vai] + (nguoi.don_vi ? ` · ${nguoi.don_vi}` : '')))),
      h('h3', {}, 'Không gian làm việc'),
      h('label', { class: 'o' }, h('span', {}, 'Giao diện'), h('select', { 'aria-label': 'Giao diện', onchange: (e) => kg.dat('giao_dien', e.target.value) },
        kg.giaoDien.map(([gt, chu]) => h('option', { value: gt, selected: kg.lay('giao_dien') === gt }, chu)))),
      h('div', { class: 'nhan-so' }, 'Cỡ chữ'),
      phanDoan('Cỡ chữ', [[1, '100%'], [1.25, '125%'], [1.5, '150%']], ctx.coHienThi.lay(), (co) => ctx.coHienThi.dat(co)),
      h('div', { class: 'nhan-so' }, 'Mật độ bảng'),
      phanDoan('Mật độ bảng', [['gon', 'Gọn'], ['thoang', 'Thoáng']], kg.lay('mat_do'), (v) => kg.dat('mat_do', v)),
      h('p', { class: 'nhat' }, 'Lưu trên máy này. Cỡ chữ áp dụng trên màn hình rộng (từ 1024px); điện thoại giữ cỡ gốc.'),
      api.che_do === 'gia_lap' ? h('p', { class: 'nhat' }, 'Chế độ thử: đổi người ở ô "Đăng nhập thử như".') : null],
    nut: [h('button', { type: 'button', onclick: () => ht.dong() }, 'Đóng'),
      api.che_do === 'gia_lap' ? null : h('button', { type: 'button', class: 'chinh', onclick: async () => {
        // signOut xoá phiên trên máy này rồi về trang đăng nhập (đăng nhập lại luôn cho chọn tài khoản Google)
        await ctx.thucHien(() => api.dangXuat());
        history.replaceState(null, '', location.pathname); location.reload();
      } }, 'Đăng xuất')],
  });
}

async function vaoPhien() {
  ctx.nguoi = await ctx.api.nguoiDung();
  if (!ctx.nguoi) {
    // Google luôn hiện màn chọn tài khoản (prompt=select_account) — đổi được tài khoản trên điện thoại (XP-R4)
    dat(goc, h('div', { class: 'the trang-dang-nhap' }, h('h2', {}, 'Chưa đăng nhập'),
      h('p', { class: 'nhat' }, 'Sổ theo dõi xử phạt VPHC — Cảng vụ Hàng không miền Trung.'),
      h('button', { class: 'chinh', onclick: () => ctx.thucHien(() => ctx.api.dangNhap()) }, 'Đăng nhập bằng Google'),
      h('p', {}, h('button', { type: 'button', class: 'lien-ket', onclick: () => ctx.thucHien(() => ctx.api.dangNhap()) }, 'Dùng tài khoản Google khác'))));
    return;
  }
  if (ctx.nguoi.dang_dung === false) {
    dat(goc, h('div', { class: 'the' }, h('h2', {}, 'Tài khoản đã bị tắt'),
      h('p', {}, `Tài khoản ${ctx.nguoi.email} đã bị tắt. Liên hệ quản trị nếu cần dùng lại.`),
      ctx.api.che_do === 'gia_lap' ? h('p', { class: 'nhat' }, 'Chế độ thử: đổi người ở danh sách bên dưới.') : null,
      ctx.api.che_do === 'gia_lap' ? h('select', { 'aria-label': 'Đăng nhập thử như', onchange: async (e) => { await ctx.api.dangNhap(e.target.value); await vaoPhien(); } }, ctx.api.taiKhoanThu.map((t) => h('option', { value: t.email, selected: t.email === ctx.api.emailHienTai() }, t.ten))) : null));
    return;
  }
  if (!ctx.nguoi.vai) {
    xoa(goc).append(h('div', { class: 'the' }, h('h2', {}, 'Tài khoản chưa được cấp quyền'),
      h('p', {}, `Email ${ctx.nguoi.email} chưa có trong danh sách. Liên hệ quản trị để được thêm.`)));
    return;
  }
  dungKhung();
  await dungManHinh();
}

async function khoiDong() {
  try {
    const { khoiTaoApi } = await import('./api.js');
    ctx.api = await khoiTaoApi();
    if (ctx.api.che_do === 'gia_lap' && !ctx.api.emailHienTai()) await ctx.api.dangNhap('quynh@thu.local');
    await vaoPhien();
  } catch (e) {
    if (e?.mayChuTat) { dat(goc, manMayChuTat(h, () => location.reload())); return; }   // XP-L1a
    xoa(goc).append(h('div', { class: 'hop loi' }, `Không khởi động được: ${e.message}`));
    console.error(e);
  }
}

window.addEventListener('hashchange', () => { if (ctx.nguoi?.vai) dungManHinh(); });
khoiDong();

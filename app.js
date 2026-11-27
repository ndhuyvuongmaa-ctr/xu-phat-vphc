// Khung ứng dụng: đăng nhập, thanh điều hướng theo vai, các tiện ích dùng chung (thông báo, hộp thoại).
import { h, xoa, dat } from './dom.js';
import { NHAN_VAI } from './truong.js';

const MAN_HINH = {
  vu:         { nhan: 'Danh sách vụ',      vai: ['nguoi_nhap', 'nguoi_duyet', 'quan_tri'], tai: () => import('./views/vu.js') },
  de_nghi:    { nhan: 'Đề nghị của tôi',   vai: ['nguoi_nhap'],                            tai: () => import('./views/de-nghi.js') },
  duyet:      { nhan: 'Chờ duyệt',         vai: ['nguoi_duyet', 'quan_tri'],               tai: () => import('./views/duyet.js') },
  khoa:       { nhan: 'Khoá kỳ',           vai: ['nguoi_duyet', 'quan_tri'],               tai: () => import('./views/khoa.js') },
  bao_cao:    { nhan: 'Báo cáo',           vai: ['nguoi_duyet', 'quan_tri'],               tai: () => import('./views/bao-cao.js') },
  nhat_ky:    { nhan: 'Nhật ký',           vai: ['nguoi_duyet', 'quan_tri', 'nguoi_nhap'], tai: () => import('./views/nhat-ky.js') },
  tai_khoan:  { nhan: 'Tài khoản',         vai: ['quan_tri'],                              tai: () => import('./views/tai-khoan.js') },
};
const MAN_DAU_THEO_VAI = { nguoi_nhap: 'vu', nguoi_duyet: 'duyet', quan_tri: 'duyet' };

const goc = document.getElementById('goc');
const ctx = { api: null, nguoi: null, donVi: [] };

// ---------- Tiện ích dùng chung ----------
const khungThongBao = h('div', { id: 'thong-bao' });
document.body.append(khungThongBao);

ctx.thongBao = (noiDung, loai = 'ok') => {
  const el = h('div', { class: `hop ${loai}` }, noiDung);
  khungThongBao.append(el);
  setTimeout(() => el.remove(), loai === 'loi' ? 9000 : 5000);
};

/** Hộp thoại. Trả về { dong() }. */
ctx.hopThoai = ({ tieuDe, than, nut = [] }) => {
  const dong = () => phu.remove();
  const phu = h('div', { class: 'phu' },
    h('div', { class: 'hop-thoai', role: 'dialog', 'aria-label': tieuDe },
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
  let man = MAN_HINH[ten];
  if (!man || !man.vai.includes(vai)) { ctx.diDen(MAN_DAU_THEO_VAI[vai] || 'vu'); return; }
  cheDangDung = ten;
  const main = document.getElementById('noi-dung');
  xoa(main).append(h('p', { class: 'dang-tai' }, 'Đang tải…'));
  try {
    ctx.donVi = await ctx.api.lay('don_vi', { sapXep: 'ma' });
    const mod = await man.tai();
    xoa(main);
    await mod.hien(ctx, main);
  } catch (e) {
    xoa(main).append(h('div', { class: 'hop loi' }, `Lỗi: ${e.message}`));
    console.error(e);
  }
  capNhatTab();
}

function capNhatTab() {
  document.querySelectorAll('nav.tab a').forEach((a) => a.classList.toggle('dang', a.dataset.man === cheDangDung));
  demChoDuyet();
}

async function demChoDuyet() {
  const dau = document.querySelector('nav.tab a[data-man=duyet]');
  if (!dau) return;
  try {
    const ds = await ctx.api.lay('de_nghi');
    const n = ds.filter((d) => d.trang_thai === 'cho').length;
    dau.querySelector('.dem')?.remove();
    if (n) dau.append(h('span', { class: 'dem' }, n));
  } catch { /* bỏ qua */ }
}

function dungKhung() {
  const { nguoi, api } = ctx;
  const tabs = Object.entries(MAN_HINH).filter(([, m]) => m.vai.includes(nguoi.vai));
  const chonNguoi = api.che_do === 'gia_lap'
    ? h('select', { 'aria-label': 'Đăng nhập thử như', onchange: async (e) => { await api.dangNhap(e.target.value); await vaoPhien(); } },
        api.taiKhoanThu.map((t) => h('option', { value: t.email, selected: t.email === api.emailHienTai() }, t.ten)))
    : null;
  dat(goc,
    h('div', { class: 'dau' },
      h('h1', {}, 'Sổ theo dõi xử phạt vi phạm hành chính — Cảng vụ HK miền Trung'),
      h('div', { class: 'nguoi' },
        chonNguoi ? ['Đăng nhập thử như:', chonNguoi] : h('span', {}, nguoi.email),
        h('span', { class: 'the-vai' }, NHAN_VAI[nguoi.vai] + (nguoi.don_vi ? ` · ${nguoi.don_vi}` : '')),
        chonNguoi ? null : h('button', { onclick: async () => { await api.dangXuat(); location.reload(); } }, 'Đăng xuất'))),
    api.che_do === 'gia_lap'
      ? h('div', { class: 'banner-thu' }, 'CHẾ ĐỘ THỬ: dữ liệu giả, chạy ngay trong trình duyệt, chưa nối Supabase. Chọn người ở góc phải để thử từng vai.')
      : null,
    h('nav', { class: 'tab' }, tabs.map(([ten, m]) => h('a', { href: `#/${ten}`, 'data-man': ten }, m.nhan))),
    h('main', { id: 'noi-dung' }));
}

async function vaoPhien() {
  ctx.nguoi = await ctx.api.nguoiDung();
  if (!ctx.nguoi) { xoa(goc).append(h('div', { class: 'the' }, h('h2', {}, 'Chưa đăng nhập'), h('button', { class: 'chinh', onclick: () => ctx.api.dangNhap() }, 'Đăng nhập bằng Google'))); return; }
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
    xoa(goc).append(h('div', { class: 'hop loi' }, `Không khởi động được: ${e.message}`));
    console.error(e);
  }
}

window.addEventListener('hashchange', () => { if (ctx.nguoi?.vai) dungManHinh(); });
khoiDong();

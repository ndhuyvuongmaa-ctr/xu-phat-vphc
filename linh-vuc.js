// XP-LV — Danh mục "Lĩnh vực": vụ lưu MÃ SỐ (đổi tên không phải sửa vụ); mọi chỗ hiển thị tra tên qua đây.
// App nạp danh mục một lần mỗi khi mở màn (datLinhVuc). Không có số Điều / khung tiền.
let danhMuc = [];

export function datLinhVuc(ds) {
  danhMuc = (ds || []).slice().sort((a, b) => (a.thu_tu ?? 0) - (b.thu_tu ?? 0) || a.id - b.id);
}
export const layLinhVuc = () => danhMuc;
export const coLinhVucDangDung = () => danhMuc.some((l) => l.dang_dung);
export const GOI_Y_TRONG = 'Chưa có danh mục lĩnh vực — người duyệt thêm ở Cài đặt';
const rong = (v) => v === null || v === undefined || v === '';
export function tenLinhVuc(id) {
  if (rong(id)) return '';
  return danhMuc.find((l) => l.id === Number(id))?.ten ?? `Lĩnh vực #${id}`;
}
/** Lựa chọn cho ô chọn: các mục đang dùng + giá trị hiện tại (kể cả đã đóng) → [[id, nhãn]]. */
export function luaChonLinhVuc(hienTai) {
  return danhMuc.filter((l) => l.dang_dung || l.id === Number(hienTai)).map((l) => [l.id, l.dang_dung ? l.ten : `${l.ten} (đã đóng)`]);
}
const chuanTen = (s) => String(s ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim().replace(/^\d{1,2}\s*[.)]\s*/, '');
/** Tên (gõ trong Excel) → mã của mục ĐANG DÙNG; không khớp → null. */
export function timLinhVuc(ten) {
  const t = chuanTen(ten);
  return t ? danhMuc.find((l) => l.dang_dung && chuanTen(l.ten) === t)?.id ?? null : null;
}

export const CHUA_PHAN = 'Chưa phân lĩnh vực';
/** Thống kê theo lĩnh vực của một danh sách vụ: số vụ, số quyết định, tiền phạt; luôn có dòng "Chưa phân lĩnh vực". */
export function thongKeLinhVuc(dsVu) {
  const nhom = new Map(danhMuc.map((l) => [l.id, { id: l.id, ten: l.ten, so_vu: 0, so_qd: 0, tien: 0, dang_dung: l.dang_dung }]));
  const chua = { id: null, ten: CHUA_PHAN, so_vu: 0, so_qd: 0, tien: 0 };
  for (const v of dsVu || []) {
    if (v.trang_thai === 'da_huy') continue;
    let d = chua;
    if (!rong(v.linh_vuc)) { if (!nhom.has(Number(v.linh_vuc))) nhom.set(Number(v.linh_vuc), { id: Number(v.linh_vuc), ten: tenLinhVuc(v.linh_vuc), so_vu: 0, so_qd: 0, tien: 0 }); d = nhom.get(Number(v.linh_vuc)); }
    d.so_vu++;
    if (String(v.so_qd ?? '').trim()) { d.so_qd++; d.tien += Number(v.so_tien) || 0; }
  }
  const dong = [...[...nhom.values()].filter((x) => x.so_vu > 0 || x.dang_dung), chua];
  const tong = dong.reduce((t, x) => ({ so_vu: t.so_vu + x.so_vu, so_qd: t.so_qd + x.so_qd, tien: t.tien + x.tien }), { so_vu: 0, so_qd: 0, tien: 0 });
  return { dong, tong };
}

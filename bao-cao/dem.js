// XP-S2 — Quy tắc đếm báo cáo. Module thuần, KHÔNG gọi mạng. Nguồn yêu cầu: work/Q XPVPHC/THIET-KE.md §6, §7
// và chú thích của Biểu mẫu số 01 (work/Q XPVPHC/Bieu so 1.docx).
//
// ============================ QUY TẮC ĐẾM — TẬP TRUNG Ở ĐÂY ============================
// PO dặn ghi lại. Chị Quỳnh có thể đổi cách hiểu: sửa giá trị trong QUY_TAC (hoặc truyền `quyTac` vào tinhBieu01),
// KHÔNG phải nhập lại dữ liệu. Danh sách chờ chị Quỳnh xác nhận: work/Q XPVPHC/CAN-CHI-QUYNH-XAC-NHAN.md
//  1. Báo cáo tính theo NGÀY QUYẾT ĐỊNH. Vụ chưa có quyết định (không ra QĐ / chưa ra QĐ / chuyển hình sự / nhắc nhở)
//     không có ngày QĐ nên xếp vào kỳ theo NGÀY BIÊN BẢN (vuChuaCoQDXepTheo).
//  2. Số vụ, số quyết định: quyết định BAN HÀNH trong kỳ.
//  3. "Đã thi hành / chưa xong" và các cờ hoãn-miễn-giảm, cưỡng chế, khiếu nại-khởi kiện: tình trạng TẠI NGÀY CUỐI KỲ,
//     theo ngày riêng của từng cờ (cờ chưa có ngày thì tạm tính là đã có từ trước và báo cảnh báo).
//  4. Tiền đã thu (cột 22–25): cộng theo NGÀY TỪNG LẦN NỘP nằm trong kỳ, kể cả quyết định ra từ kỳ trước.
//  5. Đối tượng bị xử phạt (cột 10–15) và quyết định (cột 16–21): CHỈ tính vụ có quyết định (kết quả "đã ra quyết định").
//  6. Kết quả vụ "khác": người nhập chọn thêm cột Biểu 01 để xếp vào (3, 5, 6, 7, 8 hoặc 9) để biểu luôn cân.
//  7. Biểu 01 tính TRONG KỲ, không cộng dồn. Vụ đã huỷ không tính.
//  9. XP-R5-1: Biểu 01 tách DÒNG THEO ĐƠN VỊ BAN HÀNH QUYẾT ĐỊNH (DAD, CXR, HUI…; chỉ đơn vị có số liệu trong kỳ) + dòng Tổng cộng;
//     vụ chưa có QĐ xếp theo don_vi_ra_qd nếu có, không thì theo đơn vị nhập (phòng ở Đà Nẵng → DAD). Tổng các dòng phải bằng tổng cũ (kiem_tong).
//  8. Kỳ quý/năm: lấy từ đầu kỳ của tháng đầu đến cuối kỳ của tháng cuối (ngayDauKy ở ky.js, mặc định 10).
// Trùng số QĐ (chặn lúc nhập) = cùng số + cùng đơn vị + cùng năm của ngày QĐ — xem migrations/002.

import { ngayISO, ngayVNBaoCao, trongKy } from './ky.js';
import { donViBanHanh } from '../don-vi-ra-qd.js';

/** Giá trị đổi được. Mọi hàm đếm đọc từ đây (hoặc từ tuỳ chọn `quyTac` truyền vào). */
export const QUY_TAC = {
  vuChuaCoQDXepTheo: 'ngay_bb',   // 'ngay_bb' | 'ngay_qd' (vụ không có QĐ thì ngay_qd trống => không vào kỳ nào)
};

/** Tên các cột Biểu 01 (số cột theo mẫu). Cột (1) STT, (2) tên cơ quan do lớp trình bày điền. */
export const TEN_COT = Object.freeze({
  3: 'Số vụ chuyển truy cứu trách nhiệm hình sự',
  4: 'Số vụ vi phạm hành chính — Tổng cộng',
  5: 'Số vụ bị xử phạt vi phạm hành chính',
  6: 'Số vụ không ra quyết định xử phạt',
  7: 'Số vụ đã lập biên bản nhưng chưa ra quyết định',
  8: 'Số vụ do cơ quan tố tụng hình sự chuyển đến',
  9: 'Số vụ áp dụng biện pháp thay thế nhắc nhở (chưa thành niên)',
  10: 'Tổng cộng số đối tượng bị xử phạt',
  11: 'Tổ chức',
  12: 'Tổng số đối tượng là cá nhân',
  13: 'Cá nhân dưới 18 tuổi',
  14: 'Cá nhân từ đủ 18 tuổi trở lên',
  15: 'Đối tượng khác (hộ gia đình, hộ kinh doanh...)',
  16: 'Tổng số quyết định xử phạt',
  17: 'Số quyết định đã thi hành',
  18: 'Số quyết định chưa thi hành xong',
  19: 'Số quyết định hoãn, miễn, giảm',
  20: 'Số quyết định bị cưỡng chế thi hành',
  21: 'Số quyết định bị khiếu nại, khởi kiện',
  22: 'Số tiền phạt đã thu được',
  23: 'Số tiền nộp do chậm thi hành quyết định xử phạt tiền',
  24: 'Số tiền thu từ bán, thanh lý tang vật, phương tiện bị tịch thu',
  25: 'Các khoản tiền khác thu từ xử phạt',
});
export const SO_COT = Object.keys(TEN_COT).map(Number);

const chuoiRong = (s) => s === null || s === undefined || String(s).trim() === '';
const so = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v));

/** Chuẩn hoá 1 dòng vụ (từ Supabase hoặc PGlite) về kiểu thuần: ngày ISO, số, boolean. */
export function chuanHoaVu(r) {
  return {
    ...r,
    ngay_bb: ngayISO(r.ngay_bb),
    ngay_qd: ngayISO(r.ngay_qd),
    ngay_thi_hanh: ngayISO(r.ngay_thi_hanh),
    ngay_giao_qd: ngayISO(r.ngay_giao_qd),
    ngay_hoan_mien_giam: ngayISO(r.ngay_hoan_mien_giam),
    ngay_cuong_che: ngayISO(r.ngay_cuong_che),
    ngay_khieu_nai: ngayISO(r.ngay_khieu_nai),
    so_tien: so(r.so_tien),
    hoan_mien_giam: !!r.hoan_mien_giam,
    cuong_che: !!r.cuong_che,
    khieu_nai: !!r.khieu_nai,
    ket_qua_khac_cot: r.ket_qua_khac_cot === null || r.ket_qua_khac_cot === undefined ? null : Number(r.ket_qua_khac_cot),
    // Các lần nộp tiền của vụ (nạp từ bảng lan_nop bằng gopLanNop)
    lan_nop: (r.lan_nop || []).map((x) => ({ loai: x.loai, so_tien: so(x.so_tien), ngay_nop: ngayISO(x.ngay_nop), so_bien_lai: x.so_bien_lai ?? null })),
    trang_thai: r.trang_thai || 'hieu_luc',
  };
}

/** Gắn các dòng bảng `lan_nop` vào từng vụ (theo vu_id) để các hàm đếm dùng. */
export function gopLanNop(dsVu, dsLanNop) {
  const theoVu = new Map();
  for (const l of dsLanNop || []) {
    if (!theoVu.has(l.vu_id)) theoVu.set(l.vu_id, []);
    theoVu.get(l.vu_id).push(l);
  }
  return dsVu.map((v) => ({ ...v, lan_nop: theoVu.get(v.id) || v.lan_nop || [] }));
}

const coQD = (v) => !chuoiRong(v.so_qd);
/** Ngày dùng để xếp vụ vào kỳ (quy tắc 1). */
export const ngayXepKy = (v, qt = QUY_TAC) => (coQD(v) ? v.ngay_qd : (qt.vuChuaCoQDXepTheo === 'ngay_qd' ? v.ngay_qd : v.ngay_bb));
/** Cờ có hiệu lực tại ngày cuối kỳ (quy tắc 3). */
const coTaiCuoiKy = (co, ngay, ky) => co && (ngay === null || ngay <= ky.den);

function cotRong() {
  const o = {};
  for (const c of SO_COT) o[c] = 0;
  return o;
}

/** Tính 25 cột cho một nhóm vụ (đã chuẩn hoá, đã loại vụ huỷ). */
function tinhNhom(dsVu, ky, qt = QUY_TAC) {
  const cot = cotRong();
  const canhBao = [];
  const cb = (v, noiDung) => canhBao.push({ ma_vu: v.ma_vu, noi_dung: noiDung });
  let soVuKyKhongHinhSu = 0;
  let soDoiTuong = 0;
  let soQDChuaXong = 0;
  const COT_LAN_NOP = { tien_phat: 22, nop_cham: 23, ban_tang_vat: 24, khac: 25 };

  for (const v of dsVu) {
    // ----- Số vụ / đối tượng / quyết định: theo ngày xếp kỳ (quy tắc 1, 2) -----
    if (trongKy(ngayXepKy(v, qt), ky)) {
      // Kết quả "khác" được xếp vào cột người nhập đã chọn (quy tắc 6)
      let cotVu = { da_ra_qd: 5, khong_ra_qd: 6, chua_ra_qd: 7, chuyen_hinh_su: 3, nhac_nho_duoi_18: 9 }[v.ket_qua_vu];
      if (v.ket_qua_vu === 'khac') {
        cotVu = v.ket_qua_khac_cot;
        if (!cotVu) cb(v, 'Kết quả "khác" chưa chọn cột Biểu 01 để xếp vào — cần xếp lại');
        if (cotVu === 5) cb(v, 'Kết quả "khác" xếp vào cột (5) nhưng không tính vào đối tượng/quyết định (cột 10–21)');
      }
      if (cotVu === 3) {
        cot[3]++;                       // chuyển truy cứu hình sự không nằm trong tổng cột (4)
      } else if (cotVu) {
        soVuKyKhongHinhSu++;
        cot[cotVu]++;
      } else if (!v.ket_qua_vu || v.ket_qua_vu !== 'khac') {
        cb(v, `Kết quả vụ "${v.ket_qua_vu}" không thuộc cột nào của Biểu 01 — cần xếp lại`);
      }

      if (v.ket_qua_vu === 'da_ra_qd') {   // quy tắc 5
        soDoiTuong++;
        if (v.loai_doi_tuong === 'to_chuc') cot[11]++;
        else if (v.loai_doi_tuong === 'ca_nhan_duoi_18') { cot[12]++; cot[13]++; }
        else if (v.loai_doi_tuong === 'ca_nhan_tu_18') { cot[12]++; cot[14]++; }
        else if (v.loai_doi_tuong === 'khac') cot[15]++;
        else cb(v, 'Chưa phân loại đối tượng bị xử phạt (tổ chức / cá nhân / khác)');

        cot[16]++;
        // Quy tắc 3: tình trạng tại ngày cuối kỳ, theo ngày riêng của từng cờ
        if (coTaiCuoiKy(v.thi_hanh === 'da_xong', v.ngay_thi_hanh, ky)) cot[17]++; else soQDChuaXong++;
        if (v.thi_hanh === 'da_xong' && v.ngay_thi_hanh === null) cb(v, 'Đã thi hành nhưng thiếu ngày thi hành — tạm đếm là đã thi hành');
        if (coTaiCuoiKy(v.hoan_mien_giam, v.ngay_hoan_mien_giam, ky)) cot[19]++;
        if (coTaiCuoiKy(v.cuong_che, v.ngay_cuong_che, ky)) cot[20]++;
        if (coTaiCuoiKy(v.khieu_nai, v.ngay_khieu_nai, ky)) cot[21]++;
        if (v.hoan_mien_giam && v.ngay_hoan_mien_giam === null) cb(v, 'Có hoãn/miễn/giảm nhưng thiếu ngày — tạm tính là đã có từ trước');
        if (v.cuong_che && v.ngay_cuong_che === null) cb(v, 'Có cưỡng chế nhưng thiếu ngày — tạm tính là đã có từ trước');
        if (v.khieu_nai && v.ngay_khieu_nai === null) cb(v, 'Có khiếu nại, khởi kiện nhưng thiếu ngày — tạm tính là đã có từ trước');
      }
    }

    // ----- Tiền thu: cộng theo NGÀY TỪNG LẦN NỘP trong kỳ (quy tắc 4), kể cả QĐ từ kỳ trước -----
    let tongPhatDaNop = 0;
    for (const l of v.lan_nop) {
      if (l.loai === 'tien_phat') tongPhatDaNop += l.so_tien;
      if (l.ngay_nop !== null && trongKy(l.ngay_nop, ky)) cot[COT_LAN_NOP[l.loai] || 25] += l.so_tien;
    }
    if (v.so_tien > 0 && tongPhatDaNop > v.so_tien) cb(v, 'Tổng các lần nộp tiền phạt lớn hơn số tiền phạt');
  }

  // Các cột tổng được tính ĐỘC LẬP với các cột thành phần để phép kiểm ràng buộc có ý nghĩa
  cot[4] = soVuKyKhongHinhSu;
  cot[10] = soDoiTuong;
  cot[18] = soQDChuaXong;
  return { cot, canh_bao: canhBao };
}

/** Các ràng buộc ghi ở chú thích Biểu 01. */
export function kiemRangBuoc(cot) {
  const ds = [
    ['(4) = (5)+(6)+(7)+(8)+(9)', cot[4], cot[5] + cot[6] + cot[7] + cot[8] + cot[9]],
    ['(10) = (11)+(12)+(15)', cot[10], cot[11] + cot[12] + cot[15]],
    ['(12) = (13)+(14)', cot[12], cot[13] + cot[14]],
    ['(16) = (17)+(18)', cot[16], cot[17] + cot[18]],
  ];
  return ds.map(([ten, ve_trai, ve_phai]) => ({ ten, ve_trai, ve_phai, ok: ve_trai === ve_phai }));
}

const GHI_CHU_HE_THONG = [
  'Cột (8) "do cơ quan tố tụng hình sự chuyển đến" chỉ có số khi người nhập chọn kết quả "khác" rồi xếp vào cột (8).',
];

/**
 * Biểu mẫu số 01.
 * @param {object[]} dsVu    các dòng bảng `vu` (đủ đơn vị người gọi được phép thấy)
 * @param {{tu:string,den:string}} ky   kỳ báo cáo (xem ky.js)
 * @param {{tenCoQuan?:string}} tuyChon
 * @returns {{ky, gui_di, theo_don_vi, kiem_tra, canh_bao, ghi_chu_he_thong, so_vu_xet}}
 *  - gui_di: 1 dòng "Cảng vụ" để gửi đi; theo_don_vi: bảng tách cho nội bộ.
 */
export function tinhBieu01(dsVu, ky, { tenCoQuan = 'Cảng vụ Hàng không miền Trung', quyTac = QUY_TAC } = {}) {
  const vus = dsVu.map(chuanHoaVu).filter((v) => v.trang_thai === 'hieu_luc');
  const nhom = new Map();
  for (const v of vus) {
    if (!nhom.has(v.don_vi)) nhom.set(v.don_vi, []);
    nhom.get(v.don_vi).push(v);
  }
  const tong = tinhNhom(vus, ky, quyTac);
  const theoDonVi = [...nhom.keys()].sort().map((dv, i) => {
    const t = tinhNhom(nhom.get(dv), ky, quyTac);
    return { stt: i + 1, don_vi: dv, cot: t.cot, canh_bao: t.canh_bao };
  });
  const kiemTra = kiemRangBuoc(tong.cot);
  // XP-R5-1: dòng theo đơn vị BAN HÀNH quyết định
  const nhomBH = new Map();
  for (const v of vus) { const k = donViBanHanh(v); if (!nhomBH.has(k)) nhomBH.set(k, []); nhomBH.get(k).push(v); }
  const thuTu = (k) => (k === 'DAD' ? '0' : `1${k}`);   // DAD đứng đầu, rồi các đại diện theo mã
  const coSo = (cot) => SO_COT.some((c) => Number(cot[c]) !== 0);
  const theoBanHanh = [...nhomBH.keys()].sort((a, b) => thuTu(a).localeCompare(thuTu(b))).map((k) => {
    const t = tinhNhom(nhomBH.get(k), ky, quyTac);
    return { don_vi: k, cot: t.cot, canh_bao: t.canh_bao };
  }).filter((d) => coSo(d.cot)).map((d, i) => ({ stt: i + 1, ...d }));
  const lechTong = SO_COT.filter((c) => theoBanHanh.reduce((t, d) => t + Number(d.cot[c]), 0) !== Number(tong.cot[c]));
  return {
    ky,
    gui_di: { stt: 1, ten: tenCoQuan, cot: tong.cot },
    theo_don_vi: theoBanHanh,        // R5-F1: tách theo đơn vị BAN HÀNH quyết định (DAD, CXR…); tổng các dòng = tổng cũ
    theo_don_vi_nhap: theoDonVi,     // tách theo đơn vị NHẬP (dùng cho màn Tổng hợp từng đơn vị)
    theo_ban_hanh: theoBanHanh,
    kiem_tong: { khop: lechTong.length === 0, cot_lech: lechTong },
    kiem_tra: kiemTra,
    canh_bao: tong.canh_bao,
    ghi_chu_he_thong: GHI_CHU_HE_THONG,
    so_vu_xet: vus.length,
  };
}

/** Định dạng số tiền kiểu Việt Nam: 4000000 -> '4.000.000'. */
export function tienVN(n) {
  return Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Phụ lục 3 báo cáo tháng gửi Cục: danh sách quyết định xử phạt BAN HÀNH trong kỳ.
 * Cột theo mẫu "BAO CAO MAA THÁNG 10.docx": TT | Số, ngày QĐ | Đối tượng | Hành vi | Hình thức + Số tiền | Bổ sung | Khắc phục | Ghi chú (đơn vị).
 */
export function tinhPhuLuc3(dsVu, ky) {
  const ds = dsVu
    .map(chuanHoaVu)
    .filter((v) => v.trang_thai === 'hieu_luc' && coQD(v) && trongKy(v.ngay_qd, ky))
    .sort((a, b) => (a.ngay_qd < b.ngay_qd ? -1 : a.ngay_qd > b.ngay_qd ? 1 : String(a.so_qd).localeCompare(String(b.so_qd), 'vi', { numeric: true })));
  const dong = ds.map((v, i) => ({
    tt: i + 1,
    so_ngay_qd: `${v.so_qd} ngày ${ngayVNBaoCao(v.ngay_qd)}`,
    doi_tuong: v.ten_vi_pham,
    hanh_vi: v.hanh_vi,
    hinh_thuc: v.hinh_thuc || '',
    so_tien: v.so_tien > 0 ? tienVN(v.so_tien) : '',
    bo_sung: chuoiRong(v.phat_bo_sung) ? 'Không' : v.phat_bo_sung,
    khac_phuc: chuoiRong(v.khac_phuc) ? 'Không' : v.khac_phuc,
    ghi_chu: donViBanHanh(v),   // XP-R5-1: đơn vị ban hành (phòng ở Đà Nẵng ghi DAD)
    ma_vu: v.ma_vu,
  }));
  return {
    ky,
    dong,
    tong_so_qd: dong.length,                          // "Số vụ xử phạt VPHC" ở thân công văn
    tong_tien: ds.reduce((s, v) => s + v.so_tien, 0),
  };
}

/** Vụ đang xử lý: đã lập biên bản (trước hoặc đúng cuối kỳ) nhưng chưa ra quyết định. */
export function dsDangXuLy(dsVu, ky) {
  return dsVu
    .map(chuanHoaVu)
    .filter((v) => v.trang_thai === 'hieu_luc' && !coQD(v) && v.ket_qua_vu === 'chua_ra_qd' && v.ngay_bb !== null && v.ngay_bb <= ky.den)
    .sort((a, b) => (a.ngay_bb < b.ngay_bb ? -1 : 1));
}

/** Bảng tổng hợp nhanh theo đơn vị trong kỳ (quyết định ban hành trong kỳ): số QĐ, tiền phạt, đã thu, chưa thu. */
export function tongHopNhanh(dsVu, ky) {
  const kq = new Map();
  for (const r of dsVu) {
    const v = chuanHoaVu(r);
    if (v.trang_thai !== 'hieu_luc' || !coQD(v) || !trongKy(v.ngay_qd, ky)) continue;
    if (!kq.has(v.don_vi)) kq.set(v.don_vi, { don_vi: v.don_vi, so_qd: 0, tong_phat: 0, da_thu: 0, chua_thu: 0 });
    const d = kq.get(v.don_vi);
    d.so_qd++;
    d.tong_phat += v.so_tien;
    // Đã thu = các lần nộp tiền phạt có ngày <= cuối kỳ; chưa thu = phần còn lại tại cuối kỳ
    const daThu = v.lan_nop.filter((l) => l.loai === 'tien_phat' && l.ngay_nop !== null && l.ngay_nop <= ky.den).reduce((t, l) => t + l.so_tien, 0);
    d.da_thu += daThu;
    d.chua_thu += Math.max(0, v.so_tien - daThu);
  }
  const dong = [...kq.values()].sort((a, b) => a.don_vi.localeCompare(b.don_vi));
  const tong = dong.reduce((t, d) => ({ so_qd: t.so_qd + d.so_qd, tong_phat: t.tong_phat + d.tong_phat, da_thu: t.da_thu + d.da_thu, chua_thu: t.chua_thu + d.chua_thu }),
    { so_qd: 0, tong_phat: 0, da_thu: 0, chua_thu: 0 });
  return { dong, tong };
}

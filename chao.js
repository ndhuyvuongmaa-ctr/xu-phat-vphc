// XP-CHAO — phần "nghĩ" của khối lời chào đầu màn Tổng hợp số liệu (thuần, không chạm DOM / CSDL) để test được trong Node.
// Câu nhắn chỉ chung chung, ấm áp: KHÔNG số Điều / khung tiền, không chuyện riêng của ai.

/** Buổi theo giờ máy: sáng 04–10h59, trưa 11–12h59, chiều 13–17h59, còn lại là tối. */
export function buoi(gio) {
  if (gio >= 4 && gio < 11) return 'sang';
  if (gio >= 11 && gio < 13) return 'trua';
  if (gio >= 13 && gio < 18) return 'chieu';
  return 'toi';
}
const NHAN_BUOI = { sang: 'Chào buổi sáng', trua: 'Chào buổi trưa', chieu: 'Chào buổi chiều', toi: 'Chào buổi tối' };
export const loiChao = (gio) => NHAN_BUOI[buoi(gio)];

/** Tên để gọi: tên tài khoản, không có thì phần trước @ của email. */
export function tenGoi(nguoi) {
  const ten = String(nguoi?.ten ?? '').trim();
  return ten || String(nguoi?.email ?? '').split('@')[0].trim();
}

const THU = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const hai = (n) => String(n).padStart(2, '0');
export const ngayHomNay = (d) => `${THU[d.getDay()]}, ngày ${hai(d.getDate())}/${hai(d.getMonth() + 1)}/${d.getFullYear()}`;

export const CAU_NHAN = [
  'Nhớ uống một ly nước trước khi bắt đầu nhé.',
  'Làm xong một việc nhỏ cũng là một niềm vui.',
  'Mắt mỏi thì nhìn ra xa một chút, sổ vẫn chờ bạn.',
  'Cảm ơn bạn đã nhập số liệu đều đặn — cả đội nhẹ việc hơn nhiều.',
  'Hít một hơi thật sâu, mình làm từng việc một.',
  'Số liệu gọn gàng hôm nay là đỡ vất vả cuối tháng.',
  'Ngồi lâu rồi thì đứng dậy vươn vai một cái nhé.',
  'Hôm nay cứ thong thả, cẩn thận là quý nhất.',
  'Một nụ cười buổi sáng làm việc khó cũng dễ hơn.',
  'Chỗ nào chưa chắc, hỏi đồng nghiệp một câu là xong.',
  'Bạn đang làm tốt hơn bạn nghĩ đấy.',
  'Lưu việc đang làm rồi hẵng đi pha cà phê.',
  'Chúc bạn một ngày ít gián đoạn và nhiều tập trung.',
  'Kiểm lại một lần, yên tâm cả tuần.',
  'Đừng quên ăn trưa đúng giờ nhé.',
  'Việc nhiều thì chia nhỏ, từng chút một là hết.',
  'Một góc bàn gọn làm đầu óc cũng gọn theo.',
  'Cảm ơn bạn vì đã để ý từng chi tiết.',
  'Nghỉ mắt 20 giây, cổ vai cũng sẽ cảm ơn bạn.',
  'Hôm nay có điều gì đó vui đang chờ bạn.',
  'Cứ bình tĩnh, mọi việc rồi sẽ đâu vào đấy.',
  'Làm việc chăm chỉ, nhớ về đúng giờ nữa nhé.',
  'Một lời cảm ơn cho đồng đội cũng làm ngày ấm hơn.',
  'Bắt đầu từ việc dễ nhất, đà sẽ tự đến.',
];
/** Câu của ngày: cả ngày (theo giờ máy) giữ một câu, sang ngày mới đổi câu kế. */
export function cauTheoNgay(d) {
  const soNgay = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return CAU_NHAN[soNgay % CAU_NHAN.length];
}

export const CAU_THA_LONG = 'Hôm nay chưa có việc gấp — chúc bạn một ngày nhẹ nhàng.';
export const CAU_KHONG_HO_SO = 'Hiện không có hồ sơ cần xử lý.';
/** Đơn vị (người nhập) dùng giọng trang trọng; người duyệt / quản trị dùng giọng nhẹ nhàng. */
export const trangTrong = (vai) => vai !== 'nguoi_duyet' && vai !== 'quan_tri';

/** Lời mở đầu theo vai. Đơn vị: "Xin chào, <tên đơn vị>" — không câu vui, không hình. */
export function loiMoDau(nguoi, bayGio, tenDonVi) {
  if (trangTrong(nguoi?.vai)) {
    const dv = String(tenDonVi || nguoi?.don_vi || '').trim();
    return { tieuDe: `Xin chào${dv ? `, ${dv}` : ''}`, ngay: ngayHomNay(bayGio), cau: null, hinh: null };
  }
  const ten = tenGoi(nguoi);
  return { tieuDe: `${loiChao(bayGio.getHours())}${ten ? `, ${ten}` : ''}!`, ngay: ngayHomNay(bayGio), cau: cauTheoNgay(bayGio), hinh: buoi(bayGio.getHours()) };
}

/**
 * Hồ sơ bị trả lại CÒN PHẢI LÀM: chưa có lần gửi nào sau đó (không tính lần đã rút). Dùng chung cho khối lời chào và thẻ "Hồ sơ cần chú ý".
 * Chỉ tính 'them' và 'sua'. Huỷ bị trả lại = người duyệt không đồng ý huỷ, đơn vị không có gì để bổ sung → không tính.
 * Sửa: lần gửi sau cùng vụ (vu_id). Thêm mới: lần gửi thêm sau của cùng đơn vị, cùng số biên bản.
 * Giới hạn đã chấp nhận (hiếm): gửi lại hồ sơ thêm mà đổi cả số biên bản thì dòng bị trả lại cũ vẫn bị tính.
 */
export function hoSoTraLaiConMo(ds) {
  const soBB = (d) => String(d.du_lieu?.so_bb ?? '').normalize('NFC').trim().toLowerCase();
  const luc = (d) => new Date(d.gui_luc).getTime();
  const all = ds || [];
  return all.filter((r) => r.trang_thai === 'tra_lai' && r.loai !== 'huy' && !all.some((s) => s !== r && s.trang_thai !== 'rut' && luc(s) > luc(r)
    && (r.loai === 'them'
      ? s.loai === 'them' && s.don_vi === r.don_vi && !!soBB(r) && soBB(s) === soBB(r)
      : !!r.vu_id && s.vu_id === r.vu_id)));
}

/** Đếm số VỤ (không phải số hạn): vụ có ít nhất một hạn quá → "quá hạn", còn lại → "sắp đến". ds = kết quả danhSachHan. */
export function demVuHan(ds) {
  const qua = new Set(), tat = new Set();
  for (const x of ds || []) { const vu = x.vu_id ?? x.ma_vu; tat.add(vu); if (x.con < 0) qua.add(vu); }
  return { qua: qua.size, sap: tat.size - qua.size };
}

/**
 * Các ô việc theo vai. Số = null nghĩa là chưa tải được (hiện "—").
 * @param {{han?:{qua:number,sap:number}|null, choDuyet?:number|null, traLai?:number|null}} so
 * @returns {{o:{ma:string,nhan:string,so:number|null,phu:string,man:string,bt:string,gap:boolean}[], thaLong:boolean, cauTrong:string}}
 */
export function oViec(vai, so = {}) {
  const han = so.han ?? null;
  const so1 = (v) => (v === undefined ? null : v);
  const phu = (v, chu) => (so1(v) === null ? 'Chưa tải được số liệu' : chu);
  const nghiem = trangTrong(vai);
  const oHan = { ma: 'han', nhan: nghiem ? 'Vụ việc sắp đến hạn / quá hạn của đơn vị' : 'Vụ sắp đến hạn / quá hạn', so: han ? han.qua + han.sap : null, phu: han ? `${han.qua} quá hạn · ${han.sap} sắp đến hạn` : 'Chưa tải được số liệu', man: 'sap_han', bt: 'cho', gap: !!han && han.qua > 0 };
  const o = nghiem
    ? [oHan, { ma: 'tra_lai', nhan: 'Hồ sơ bị trả lại cần bổ sung', so: so1(so.traLai), phu: phu(so.traLai, 'Đề nghị bổ sung và gửi lại'), man: 'de_nghi', bt: 'nhap', gap: so.traLai > 0 }]
    : [{ ma: 'cho_duyet', nhan: 'Hồ sơ chờ duyệt', so: so1(so.choDuyet), phu: phu(so.choDuyet, 'đơn vị đã gửi, chờ bạn xem'), man: 'duyet', bt: 'cho', gap: false }, oHan];
  return { o, thaLong: o.every((x) => x.so === 0), cauTrong: nghiem ? CAU_KHONG_HO_SO : CAU_THA_LONG };
}

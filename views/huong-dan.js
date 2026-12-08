// XP-R6-A — Hướng dẫn sử dụng trong app: mỗi vai một trang ngắn, chữ thường. Mở bằng nút "?" ở thanh trên (#/huong_dan).
import { h, dauTrang } from '../dom.js';

export const HUONG_DAN = {
  nguoi_nhap: {
    ten: 'Dành cho đơn vị (nhập liệu)',
    muc: [
      ['Thêm một vụ việc', ['Vào "Nhập liệu hồ sơ" → "Hồ sơ vi phạm" → bấm "+ Thêm vụ việc".', 'Điền các ô, ô nào nhập sai hệ báo ngay. Bấm "Gửi hồ sơ": hồ sơ vào mục "Hồ sơ đã gửi" chờ pháp chế duyệt.', 'Hồ sơ chỉ vào sổ sau khi pháp chế nhận. Bị trả lại thì sửa rồi gửi lại.']],
      ['Nhập nhiều vụ từ file Excel', ['Bấm "Tải file mẫu", điền mỗi vụ một dòng (xoá dòng ví dụ), lưu file.', 'Bấm "Nhập từ file", chọn file. Dòng lỗi tô đỏ kèm lý do — sửa trong Excel rồi chọn lại.', 'Bấm gửi: mỗi dòng thành một hồ sơ chờ duyệt.']],
      ['Phụ lục tháng', ['Vào "Phụ lục tháng": nhập kế hoạch kiểm tra (Phụ lục 1), cuộc kiểm tra đã làm (Phụ lục 2), đề cương tiếp công dân.', 'Cũng có thể dùng "Tải file mẫu / Nhập từ file / Xuất Excel" cho cả ba phần cùng lúc.', 'Xong thì bấm "Gửi phụ lục kỳ này". Đã gửi thì không sửa được cho đến khi chị Quỳnh trả lại; kỳ đã khoá thì liên hệ chị Quỳnh.']],
      ['Sắp đến hạn', ['Mục "Sắp đến hạn" (nếu đã bật) cho biết vụ nào của đơn vị mình sắp hoặc đã quá hạn xử lý.']],
    ],
  },
  nguoi_duyet: {
    ten: 'Dành cho người duyệt (pháp chế)',
    muc: [
      ['Duyệt hồ sơ', ['"Hồ sơ chờ duyệt": mở từng hồ sơ, xem phần đổi, bấm duyệt hoặc trả lại kèm lý do.']],
      ['Chốt kỳ', ['"Cài đặt hệ thống" → "Chốt số liệu kỳ": chọn ngày chốt rồi khoá. Vụ có quyết định từ ngày đó trở về trước không sửa được nữa; cần sửa thì mở khoá kỳ (ghi lý do).']],
      ['Báo cáo', ['"Báo cáo theo mẫu": chọn mẫu và kỳ, xem trước rồi tải Word/Excel. Phụ lục lấy từ các đơn vị; xem "Phụ lục tháng" để theo dõi đơn vị nào chưa gửi, trả lại hoặc nhập hộ.', '"Báo cáo theo yêu cầu": tự chọn cột và điều kiện lọc.']],
      ['Nhắc hạn', ['Cài đặt các loại hạn (số ngày do bạn nhập theo quy định hiện hành) và ngày nghỉ. Mục "Sắp đến hạn" xếp theo ngày hạn: đỏ là quá hạn, vàng là sắp đến.']],
    ],
  },
  quan_tri: {
    ten: 'Dành cho quản trị',
    muc: [
      ['Tài khoản', ['"Cài đặt hệ thống" → "Tài khoản & phân quyền": thêm người (email Google), chọn vai và đơn vị, tắt tài khoản khi người đó nghỉ.']],
      ['Cài đặt', ['Giao diện, cỡ chữ, mật độ bảng lưu trên máy từng người (menu tài khoản, góc phải). Mẫu mã hồ sơ đổi ở "Cài đặt hệ thống".']],
      ['Sao lưu và tình trạng hệ thống', ['"Tình trạng hệ thống" cho biết lần sao lưu gần nhất (đỏ nếu quá 36 giờ), số dòng từng bảng.', 'Việc tự động chạy mỗi ngày ở kho riêng tư của sao lưu; bản sao lưu được mã hoá, mật khẩu giải mã do chủ hệ cất riêng (mất mật khẩu = không mở được bản sao lưu).', 'Tick "đã nhắc / đã bật" xác minh 2 bước Google cho từng tài khoản.']],
      ['Khi có sự cố', ['Sao lưu đỏ: báo chủ hệ kiểm tra kho sao lưu. Khôi phục dữ liệu do chủ hệ làm bằng công cụ khôi phục (có hướng dẫn riêng).']],
    ],
  },
};

// UI-R6-5: thay ảnh chụp bằng nút mở đúng màn thật (không lỗi thời khi giao diện đổi, không chứa dữ liệu thật)
const MAN_CUA_MUC = {
  'Thêm một vụ việc': [['vu', 'Hồ sơ vi phạm']],
  'Nhập nhiều vụ từ file Excel': [['vu', 'Hồ sơ vi phạm']],
  'Phụ lục tháng': [['phu_luc', 'Phụ lục tháng']],
  'Sắp đến hạn': [['sap_han', 'Sắp đến hạn']],
  'Duyệt hồ sơ': [['duyet', 'Hồ sơ chờ duyệt']],
  'Chốt kỳ': [['khoa', 'Chốt số liệu kỳ']],
  'Báo cáo': [['bao_cao', 'Báo cáo theo mẫu'], ['phu_luc', 'Phụ lục tháng']],
  'Nhắc hạn': [['han_cau_hinh', 'Cài đặt nhắc hạn'], ['sap_han', 'Sắp đến hạn']],
  'Tài khoản': [['tai_khoan', 'Tài khoản & phân quyền']],
  'Sao lưu và tình trạng hệ thống': [['tinh_trang', 'Tình trạng hệ thống']],
  'Khi có sự cố': [['tinh_trang', 'Tình trạng hệ thống']],
};

export async function hien(ctx, main) {
  const vai = ctx.nguoi.vai;
  const goi = HUONG_DAN[vai] || HUONG_DAN.nguoi_nhap;
  main.append(h('div', { class: 'the huong-dan' },
    dauTrang('Trợ giúp', 'Hướng dẫn sử dụng', goi.ten),
    h('p', { class: 'nhat' }, 'Mỗi mục có nút "Mở màn này" để đi thẳng tới đúng màn hình đang nói — xem màn thật thay cho ảnh chụp.'),
    goi.muc.map(([tieuDe, dong]) => h('section', {}, h('h3', {}, tieuDe), h('ul', {}, dong.map((d) => h('li', {}, d))),
      (MAN_CUA_MUC[tieuDe] || []).map(([man, nhan]) => h('a', { class: 'nut', href: `#/${man}`, style: 'margin:4px 8px 0 0' }, `Mở màn này: ${nhan}`))))));
}

import { ApiError } from '../api/client'

/**
 * The backend returns English messages; the most common ones are shown in Vietnamese here.
 * Unknown messages fall back to the backend text, so nothing is ever silently hidden.
 */
const TRANSLATIONS: [RegExp, string][] = [
  [/Invalid email or password/i, 'Email hoặc mật khẩu không đúng.'],
  [/Account is disabled/i, 'Tài khoản đã bị khóa. Kiểm tra email để biết lý do.'],
  [/register with your student email/i, 'Vui lòng đăng ký bằng email sinh viên (đuôi .edu.vn).'],
  [/Email is already registered/i, 'Email này đã được đăng ký.'],
  [/Email is already verified/i, 'Email đã được xác thực trước đó.'],
  [/Incorrect verification code, (\d+) attempt/i, 'Mã không đúng, bạn còn $1 lần thử.'],
  [/Incorrect verification code/i, 'Mã không đúng. Hãy yêu cầu mã mới.'],
  [/code is invalid or expired/i, 'Mã không hợp lệ hoặc đã hết hạn. Hãy yêu cầu mã mới.'],
  [/Please wait (\d+) seconds/i, 'Vui lòng đợi $1 giây rồi thử lại.'],
  [/Too many requests/i, 'Bạn thao tác quá nhanh, vui lòng thử lại sau.'],
  [/Authentication is required|Invalid or expired access token/i, 'Vui lòng đăng nhập để tiếp tục.'],
  [/do not have permission/i, 'Bạn không có quyền thực hiện thao tác này.'],
  [/closed for comments/i, 'Tin này không còn nhận bình luận.'],
  [/cannot contact this user/i, 'Bạn không thể tương tác với người dùng này.'],
  [/HEIC photos are not supported/i, 'Ảnh HEIC chưa được hỗ trợ, hãy chọn ảnh JPEG/PNG.'],
  [/Item not found|Comment not found|Exchange request not found|not found/i, 'Không tìm thấy nội dung này (có thể đã bị ẩn hoặc xóa).'],
  [/You already reported this/i, 'Bạn đã báo cáo nội dung này, đội kiểm duyệt sẽ xem xét sớm.'],
  [/You cannot report (your own|yourself)/i, 'Bạn không thể tự báo cáo nội dung của mình.'],
  [/Administrators cannot be banned/i, 'Không thể khóa tài khoản quản trị viên.'],
  [/You cannot ban yourself/i, 'Bạn không thể tự khóa chính mình.'],
  [/ticket is closed/i, 'Yêu cầu hỗ trợ đã đóng, hãy mở yêu cầu mới.'],
  [/at most \d+ open posts/i, 'Bạn chỉ có thể mở tối đa 10 tin tìm đồ cùng lúc.'],
  [/A post can have at most \d+ images/i, 'Mỗi tin tìm đồ tối đa 3 ảnh.'],
  [/You cannot send a request for your own item/i, 'Bạn không thể gửi yêu cầu cho tin của chính mình.'],
  [/already have an open request/i, 'Bạn đã có một yêu cầu đang mở cho món này. Xem trong mục Giao dịch.'],
  [/offered item is no longer available|offered item is not available/i, 'Món bạn đưa ra để đổi không còn khả dụng.'],
  [/no longer available/i, 'Món đồ này không còn khả dụng.'],
  [/Choose one of your items to offer/i, 'Hãy chọn một món của bạn để đổi.'],
  [/Wrong code, (\d+) attempt/i, 'Mã bàn giao không đúng, còn $1 lần thử.'],
  [/code is invalid or expired\. Ask the giver/i, 'Mã bàn giao không hợp lệ hoặc đã hết hạn. Nhờ người giao tạo mã mới.'],
  [/already reviewed/i, 'Bạn đã đánh giá giao dịch này rồi.'],
  [/already replied/i, 'Bạn đã trả lời đánh giá này rồi.'],
  [/active or completed exchange cannot be deleted/i, 'Tin đang/đã giao dịch nên không xóa được, bạn có thể ẩn tin.'],
  [/active or completed exchange cannot be changed/i, 'Tin đang/đã giao dịch nên không thể chỉnh sửa.'],
  [/SALE listing needs a price/i, 'Tin bán cần có giá lớn hơn 0.'],
  [/Current password is incorrect|current password/i, 'Mật khẩu hiện tại không đúng.'],
  [/You cannot chat about your own item|own item/i, 'Đây là tin của bạn.'],
  [/at most \d+ images|Too many images/i, 'Mỗi tin tối đa 5 ảnh.'],
  [/Only valid JPEG, PNG or WebP/i, 'Chỉ nhận ảnh JPEG, PNG hoặc WebP hợp lệ.'],
  [/Videos can be at most/i, 'Video tối đa 20 MB.'],
  [/Images can be at most/i, 'Ảnh tối đa 5 MB.'],
  [/Maximum upload size|too large/i, 'Tệp quá lớn (ảnh tối đa 5 MB, video tối đa 20 MB).'],
  [/category with this name or slug already exists/i, 'Tên hoặc đường dẫn đã được dùng cho danh mục khác.'],
  [/Cannot delete a category that still has items/i, 'Không thể xóa: danh mục vẫn còn tin đăng.'],
  [/university with this email domain already exists/i, 'Tên miền email này đã thuộc về một trường khác.'],
  [/You cannot block yourself/i, 'Bạn không thể tự chặn chính mình.'],
  [/bump this listing again in (\d+) hours/i, 'Bạn có thể đẩy tin này lại sau $1 giờ nữa.'],
  [/Only available listings can be bumped/i, 'Chỉ đẩy được tin đang mở.'],
  [/contains a prohibited term \("([^"]+)"\)/i, 'Nội dung có từ không được phép ("$1"). Vui lòng sửa lại.'],
  [/keyword is already in the list/i, 'Từ khóa này đã có trong danh sách.'],
  [/offer must be below the listing price/i, 'Giá đề nghị phải thấp hơn giá đăng.'],
  [/offer cannot be above the listing price/i, 'Giá đề nghị không được cao hơn giá đăng.'],
  [/Waiting for the buyer to answer your counter-offer/i, 'Đang chờ người mua trả lời mức giá bạn đưa ra.'],
  [/Wait for the other person to answer/i, 'Hãy chờ bên kia trả lời mức giá trước của bạn.'],
  [/Propose a different price/i, 'Hãy đưa ra mức giá khác, hoặc đồng ý giá hiện tại.'],
  [/Too many offers/i, 'Đã trả giá quá 10 lượt. Hãy chốt giá cuối hoặc hủy yêu cầu.'],
  [/Only priced listings can be negotiated/i, 'Chỉ tin bán có giá mới trả giá được.'],
  [/no counter-offer to accept/i, 'Không có mức giá nào đang chờ bạn đồng ý.'],
  [/nothing to negotiate/i, 'Người mua đã đồng ý giá đăng, không cần thương lượng.'],
  [/plan a meetup once the request is accepted/i, 'Chỉ hẹn lịch được sau khi yêu cầu được chấp nhận.'],
  [/Pick a time between 15 minutes and 30 days/i, 'Hãy chọn thời gian từ 15 phút đến 30 ngày tới.'],
  [/Choose a meetup spot of your universities/i, 'Điểm hẹn không thuộc trường của hai bạn.'],
  [/Choose a meetup spot or describe the place/i, 'Chọn điểm hẹn hoặc nhập địa điểm.'],
  [/Wait for the other person to confirm/i, 'Hãy chờ bên kia xác nhận lịch bạn đề xuất.'],
  [/This time has passed/i, 'Giờ hẹn đã qua, hãy đề xuất giờ mới.'],
  [/already has a spot with this name/i, 'Trường này đã có điểm hẹn cùng tên.'],
  [/You cannot follow yourself/i, 'Bạn không thể tự theo dõi chính mình.'],
  [/You cannot follow this user/i, 'Bạn không thể theo dõi người dùng này.'],
  [/follow at most \d+ people/i, 'Bạn đã theo dõi tối đa 500 người.'],
  [/Evidence can be added while the deal is active/i, 'Chỉ thêm bằng chứng được khi giao dịch đang diễn ra hoặc trong 3 ngày sau bàn giao.'],
  [/attach at most \d+ files to a deal/i, 'Mỗi bên chỉ đính kèm tối đa 5 tệp cho một giao dịch.'],
  [/report can have at most \d+ files/i, 'Mỗi báo cáo tối đa 3 tệp bằng chứng.'],
  [/complain about a deal once it is completed/i, 'Chỉ khiếu nại được sau khi giao dịch hoàn tất.'],
  [/Complaints must be opened within/i, 'Đã quá 3 ngày kể từ khi bàn giao, không thể khiếu nại.'],
  [/complaint about this deal already exists/i, 'Giao dịch này đã có khiếu nại.'],
  [/already answered this complaint/i, 'Bạn đã phản hồi khiếu nại này rồi.'],
  [/complaint has already been decided/i, 'Khiếu nại đã được ban quản trị quyết định.'],
  [/Only the buyer or receiver can open a complaint/i, 'Chỉ người mua / người nhận mới mở khiếu nại được.'],
  [/This deal is already paid/i, 'Giao dịch này đã được thanh toán.'],
  [/You can pay once the seller has accepted/i, 'Bạn có thể thanh toán sau khi người bán chấp nhận yêu cầu.'],
  [/Only paid listings can be paid online/i, 'Chỉ tin bán có giá mới thanh toán trực tuyến được.'],
  [/This payment expired/i, 'Phiên thanh toán đã hết hạn, hãy bắt đầu lại.'],
  [/deal is no longer active; nothing was charged/i, 'Giao dịch đã bị hủy nên bạn không bị trừ tiền.'],
  [/This payment is already/i, 'Khoản thanh toán này đã được xử lý.'],
  [/Only the buyer/i, 'Chỉ người mua mới thanh toán được.'],
  [/You cannot save your own item/i, 'Bạn không thể lưu tin của chính mình.'],
  [/save at most \d+ items/i, 'Bạn đã lưu tối đa 200 tin, hãy bỏ bớt trước.'],
]

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    for (const [pattern, translation] of TRANSLATIONS) {
      const match = error.message.match(pattern)
      if (match) return translation.replace('$1', match[1] ?? '')
    }
    if (error.status >= 500) return 'Máy chủ đang gặp sự cố, vui lòng thử lại sau.'
    return error.message
  }
  if (error instanceof TypeError) return 'Không kết nối được máy chủ. Kiểm tra mạng của bạn.'
  return 'Đã có lỗi xảy ra, vui lòng thử lại.'
}

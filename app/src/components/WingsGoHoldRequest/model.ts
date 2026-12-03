import type { MutableRefObject } from 'react'
import type { TourEnquiryContext } from '@/tours/enquiryContext'
import type { LeadSubmissionRequest } from '@/lead-capture/types'

export type HoldState = 'initial' | 'invalid' | 'sending' | 'success' | 'error' | 'uncertain' | 'unavailable' | 'discard'
export type HoldReceipt = {
  departureDate: string
  departureId: string
  guests: number
  phoneMasked: string
  tourId: string
  tourTitle: string
}
export type HoldAttempt = { body: LeadSubmissionRequest; context: TourEnquiryContext }
export type PendingHolds = MutableRefObject<Map<string, HoldAttempt>>
// Departure IDs are unique within this tenant's collection, including slug-only CTAs.
export const holdIdentity = (context: TourEnquiryContext) =>
  String(context.departureId || '')
export const formatHoldDate = (day?: string | null) => {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return ''
  return day.split('-').reverse().join('/')
}
export const isHoldReceipt = (value: unknown): value is HoldReceipt => {
  if (!value || typeof value !== 'object') return false
  const receipt = value as HoldReceipt
  return typeof receipt.tourId === 'string' && typeof receipt.departureId === 'string' &&
    typeof receipt.tourTitle === 'string' && typeof receipt.phoneMasked === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(receipt.departureDate) &&
    Number.isInteger(receipt.guests) && receipt.guests >= 1 && receipt.guests <= 99
}

export const holdCopy = {
  vi: {
    initial: ['Yêu cầu giữ chỗ', 'Để lại thông tin để WingsGo liên hệ xác nhận chỗ cho bạn.'],
    invalid: ['Yêu cầu giữ chỗ', 'Vui lòng kiểm tra thông tin được đánh dấu bên dưới.'],
    sending: ['Yêu cầu giữ chỗ', 'Để lại thông tin để WingsGo liên hệ xác nhận chỗ cho bạn.'],
    success: ['Đã nhận yêu cầu giữ chỗ', 'Cảm ơn bạn. WingsGo đã tiếp nhận thông tin của bạn.'],
    error: ['Yêu cầu chưa được lưu', 'Thông tin bạn nhập vẫn được giữ lại. Bạn có thể thử gửi lại.'],
    uncertain: ['Đang kiểm tra yêu cầu', 'Kết nối bị gián đoạn trước khi nhận được phản hồi từ hệ thống.'],
    unavailable: ['Đợt khởi hành đã hết chỗ', 'Đợt bạn chọn vừa ngừng nhận yêu cầu giữ chỗ.'],
    discard: ['Bạn muốn dừng nhập?', 'Thông tin đang nhập sẽ được xóa nếu bạn chọn đóng popup.'],
    name: 'Họ và tên', phone: 'Số điện thoại', guests: 'Số lượng khách', guestsHint: 'Tổng số người tham gia',
    namePlaceholder: 'Nhập họ và tên', phonePlaceholder: 'Nhập số điện thoại liên hệ',
    nameError: 'Vui lòng nhập họ và tên của bạn.', phoneError: 'Nhập số điện thoại Việt Nam gồm 10 chữ số, bắt đầu bằng 0.',
    guestsError: 'Số khách cần là số nguyên từ 1 đến 99.', consentError: 'Vui lòng xác nhận trước khi gửi yêu cầu.',
    send: 'Gửi yêu cầu giữ chỗ', sendingAction: 'Đang gửi yêu cầu…', retry: 'Thử gửi lại',
    back: 'Quay lại lịch khởi hành', viewSchedule: 'Xem lịch khởi hành', check: 'Kiểm tra trạng thái', checking: 'Đang kiểm tra…',
    continue: 'Tiếp tục nhập', discardAction: 'Xóa thông tin và đóng', close: 'Đóng popup',
    decrease: 'Giảm số khách', increase: 'Tăng số khách', date: 'Ngày khởi hành', guestsUnit: 'khách',
    note: 'Tình trạng chỗ sẽ được chuyên viên xác nhận.', wait: 'Vui lòng chờ hệ thống tiếp nhận yêu cầu.',
    support: 'Điều gì xảy ra sau khi gửi?', next: 'Đang chờ xác nhận chỗ',
    nextDetail: 'Chuyên viên WingsGo sẽ liên hệ qua số điện thoại bạn cung cấp để xác nhận tình trạng chỗ và hướng dẫn bước tiếp theo.',
    unknown: 'Kết quả gửi chưa được xác định', unknownDetail: 'Thông tin bạn nhập vẫn được giữ lại. Kiểm tra yêu cầu trước khi thực hiện bước tiếp theo; không gửi một yêu cầu mới.',
    unknownSupport: 'Bạn có thể liên hệ qua kênh hỗ trợ bên dưới và cung cấp tour, ngày khởi hành để được kiểm tra.',
    alternative: 'Chọn một đợt khởi hành khác', alternativeDetail: 'Quay lại lịch để xem các lựa chọn đang mở bán.',
    unsent: 'Yêu cầu chưa được gửi', unsentDetail: 'Bạn có thể tiếp tục hoàn tất thông tin hoặc xóa bản nháp để quay lại lịch.',
    loading: 'Đang tải biểu mẫu…', loadError: 'Chưa tải được biểu mẫu. Yêu cầu của bạn chưa được gửi.',
    reload: 'Thử tải lại', contactPage: 'Mở trang liên hệ', verification: 'Vui lòng hoàn tất xác minh bảo mật rồi gửi lại.',
    rate: 'Chưa thể tiếp nhận lần gửi này. Vui lòng thử lại sau.',
  },
  en: {
    initial: ['Request a seat hold', 'Leave your details so WingsGo can contact you to confirm availability.'],
    invalid: ['Request a seat hold', 'Please check the highlighted details below.'],
    sending: ['Request a seat hold', 'Leave your details so WingsGo can contact you to confirm availability.'],
    success: ['Seat hold request received', 'Thank you. WingsGo has received your details.'],
    error: ['Your request has not been saved', 'Your details are still here. You can try again.'],
    uncertain: ['Checking your request', 'The connection was interrupted before a response was received.'],
    unavailable: ['This departure is sold out', 'This departure has stopped accepting seat hold requests.'],
    discard: ['Stop entering your details?', 'Your draft will be deleted if you choose to close the popup.'],
    name: 'Full name', phone: 'Phone number', guests: 'Number of travelers', guestsHint: 'Total number of travelers',
    namePlaceholder: 'Enter your full name', phonePlaceholder: 'Enter your contact phone number',
    nameError: 'Please enter your full name.', phoneError: 'Enter a 10-digit Vietnamese phone number starting with 0.',
    guestsError: 'Enter a whole number from 1 to 99.', consentError: 'Please confirm before submitting.',
    send: 'Send seat hold request', sendingAction: 'Sending request…', retry: 'Try sending again',
    back: 'Back to departures', viewSchedule: 'View departures', check: 'Check status', checking: 'Checking…',
    continue: 'Continue entering details', discardAction: 'Delete details and close', close: 'Close popup',
    decrease: 'Decrease travelers', increase: 'Increase travelers', date: 'Departure date', guestsUnit: 'travelers',
    note: 'A specialist will confirm availability.', wait: 'Please wait while your request is received.',
    support: 'What happens after sending?', next: 'Awaiting availability confirmation',
    nextDetail: 'A WingsGo specialist will contact you on the number you provided to confirm availability and explain the next step.',
    unknown: 'The result is not yet confirmed', unknownDetail: 'Your details are still here. Check this request before taking the next step; do not send a new request.',
    unknownSupport: 'Contact the support channel below with your tour and departure date to have the request checked.',
    alternative: 'Choose another departure', alternativeDetail: 'Return to the schedule to see available departures.',
    unsent: 'Your request has not been sent', unsentDetail: 'Continue entering your details or delete the draft to return to departures.',
    loading: 'Loading form…', loadError: 'The form could not be loaded. Your request has not been sent.',
    reload: 'Reload form', contactPage: 'Open contact page', verification: 'Please complete the security verification and submit again.',
    rate: 'This attempt could not be received. Please try again later.',
  },
} as const

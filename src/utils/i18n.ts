import { useAuthStore } from '../store/authStore';

export type Language = 'vi' | 'en';

export const translations: Record<Language, Record<string, string>> = {
  vi: {
    // Auth & Splash
    'app_title': 'Sổ chi tiêu thông minh',
    'app_subtitle': 'Theo dõi chi tiêu tức thì bằng máy ảnh',
    'login': 'Đăng nhập',
    'register': 'Đăng ký',
    'email_label': 'Địa chỉ Email',
    'password_label': 'Mật khẩu',
    'confirm_password_label': 'Xác nhận mật khẩu',
    'name_label': 'Họ và tên',
    'forgot_password': 'Quên mật khẩu?',
    'sign_in_google': 'Đăng nhập bằng Google',
    'continue_offline': 'Tiếp tục ngoại tuyến (Không đồng bộ)',
    'no_account': 'Chưa có tài khoản? ',
    'already_have_account': 'Đã có tài khoản? ',
    'create_account': 'Tạo tài khoản',
    'start_scanning_subtitle': 'Bắt đầu quét hóa đơn ngoại tuyến hoặc đồng bộ đám mây',
    'default_currency_label': 'Tiền tệ mặc định',
    'error_fill_fields': 'Vui lòng nhập đầy đủ các trường.',
    'error_passwords_match': 'Mật khẩu xác nhận không khớp.',
    'error_invalid_pin': 'Mã PIN phải có đúng 4 chữ số.',
    'success_pin_lock': 'Đã thiết lập khóa mã PIN thành công.',
    'unlock_prompt': 'Mở khóa Sổ chi tiêu thông minh',
    'enter_pin_prompt': 'Nhập mã PIN bảo mật',
    'unlock': 'Mở khóa',
    'incorrect_pin': 'Mã PIN không đúng',
    'try_again': 'Vui lòng thử lại.',
    'pin_required': 'Mã PIN Bắt buộc',
    'pin_required_desc': 'Vui lòng thiết lập khóa mã PIN bảo mật trước khi bật Face ID.',
    'firebase_offline_title': 'Ngoại tuyến Firebase',
    'firebase_offline_desc': 'Cấu hình Firebase trống hoặc mặc định. Bạn có muốn chuyển sang Chế độ Ngoại tuyến không?',

    // Navigation
    'nav_dashboard': 'Tổng quan',
    'nav_calendar': 'Lịch',
    'nav_scan': 'Quét hóa đơn',
    'nav_analytics': 'Phân tích',
    'nav_history': 'Lịch sử',

    // Dashboard
    'budget_exceeded': 'Ngân sách chi tiêu vượt quá {{amount}}!',
    'budget_status': 'Đã chi {{percent}}% trên tổng số {{amount}}',
    'stat_today': 'Hôm nay',
    'stat_this_week': 'Tuần này',
    'stat_this_month': 'Tháng này',
    'stat_this_year': 'Năm nay',
    'weekly_overview': 'Tổng quan tuần',
    'recent_expenses': 'Chi tiêu gần đây',
    'see_all': 'Xem tất cả',
    'no_expenses': 'Chưa có khoản chi tiêu nào.',
    'scan_receipt_hint': 'Nhấn vào tab máy ảnh bên dưới để quét hóa đơn.',

    // Add Expense / Scan
    'camera_title': 'Quét hóa đơn',
    'library': 'Thư viện',
    'manual': 'Thủ công',
    'camera_permission_needed': 'Chúng tôi cần quyền sử dụng máy ảnh của bạn.',
    'grant_permission': 'Cấp quyền',
    'camera_error': 'Lỗi máy ảnh',
    'camera_error_desc': 'Không thể chụp ảnh.',
    'library_error': 'Lỗi thư viện ảnh',
    'library_error_desc': 'Không thể mở thư viện ảnh.',
    'processing_photo': 'Đang xử lý ảnh...',
    'ocr_analyzing': 'AI đang đọc hóa đơn...',
    'ocr_analyzing_desc': 'Đang phân tích sản phẩm, cửa hàng và tổng chi tiêu.',
    'scan_complete': 'Quét hoàn tất',
    'scan_complete_desc': 'Thông tin hóa đơn đã được tự động điền.',
    'manual_no_image': 'Nhập thủ công (Không có ảnh)',
    'attach_photo': 'Đính kèm ảnh',
    'rotate': 'Xoay',
    'ai_ocr_scan': 'Quét AI OCR',
    'delete': 'Xóa',
    'product_summary': 'Tóm tắt sản phẩm',
    'product_summary_placeholder': 'Ví dụ: Cà phê Starbucks Caramel',
    'price_unit': 'Giá / Đơn vị ({{curr}})',
    'qty': 'SL',
    'category': 'Danh mục',
    'payment_method': 'Phương thức thanh toán',
    'merchant_shop': 'Cửa hàng',
    'merchant_placeholder': 'Cửa hàng Starbucks',
    'location': 'Địa điểm (Không bắt buộc)',
    'location_placeholder': 'Hà Nội, Việt Nam',
    'date': 'Ngày',
    'notes': 'Ghi chú (Không bắt buộc)',
    'notes_placeholder': 'Họp mặt đối tác...',
    'save_expense': 'Lưu chi tiêu',
    'cancel': 'Hủy',
    'success': 'Thành công',
    'expense_saved': 'Đã lưu khoản chi tiêu thành công.',
    'error_fill_product_amount': 'Vui lòng nhập tên sản phẩm và số tiền.',
    'error_price_zero': 'Giá tiền phải lớn hơn 0.',

    // History & Filter
    'search_placeholder': 'Tìm kiếm mặt hàng, cửa hàng, ghi chú...',
    'filter_title': 'Sắp xếp & Bộ lọc',
    'sort_by': 'Sắp xếp theo',
    'sort_newest': 'Mới nhất trước',
    'sort_oldest': 'Cũ nhất trước',
    'sort_highest': 'Giá cao nhất',
    'sort_lowest': 'Giá thấp nhất',
    'clear_filters': 'Xóa bộ lọc',
    'apply_filters': 'Áp dụng bộ lọc',
    'no_matches': 'Không có khoản chi tiêu nào khớp.',
    'reset_filters': 'Đặt lại bộ lọc',
    'sec_today': 'Hôm nay',
    'sec_yesterday': 'Hôm qua',
    'sec_this_week': 'Tuần này',
    'sec_last_week': 'Tuần trước',
    'sec_older': 'Cũ hơn',

    // Calendar
    'expenses_for_date': 'Các khoản chi cho ngày {{date}}',
    'no_expenses_date': 'Không có chi tiêu cho ngày này.',

    // Analytics
    'time_week': 'TUẦN',
    'time_month': 'THÁNG',
    'time_year': 'NĂM',
    'kpi_total': 'Tổng chi tiêu',
    'kpi_avg': 'Trung bình/giao dịch',
    'kpi_txns': 'Giao dịch',
    'spending_trends': 'Xu hướng chi tiêu',
    'category_breakdown': 'Chi chi tiết theo danh mục',
    'top_categories': 'Danh mục chi tiêu nhiều nhất',
    'no_trend_data': 'Không có dữ liệu biểu đồ xu hướng.',
    'no_cat_data': 'Không có chi tiêu danh mục trong khoảng này.',
    'no_txns_logged': 'Chưa có giao dịch nào được ghi lại.',

    // Budget
    'budget_title': 'Quản lý ngân sách',
    'no_budgets': 'Chưa có ngân sách nào',
    'no_budgets_desc': 'Đặt hạn mức chi tiêu hàng tháng cho từng danh mục để kiểm soát tài chính.',
    'create_first_budget': 'Tạo ngân sách đầu tiên',
    'active_this_month': 'Áp dụng trong tháng này',
    'spent': 'Đã chi',
    'limit': 'Hạn mức',
    'remaining': 'Còn lại',
    'limit_exceeded': 'Đã vượt quá hạn mức chi tiêu!',
    'percent_spent': 'Đã chi {{percent}}% hạn mức',
    'set_limit': 'Đặt hạn mức',
    'monthly_spend_limit': 'Hạn mức chi tiêu hàng tháng ({{curr}})',
    'save_budget': 'Lưu ngân sách',
    'remove_budget_title': 'Xóa hạn mức ngân sách',
    'remove_budget_desc': 'Bạn có chắc chắn muốn xóa hạn mức chi tiêu của danh mục này không?',
    'budget_set_success': 'Đã thiết lập ngân sách thành công.',

    // Settings
    'settings_title': 'Cài đặt',
    'sync_db': 'Đồng bộ & Cơ sở dữ liệu',
    'sync_queue': 'Hàng chờ đồng bộ đám mây',
    'fully_synced': 'Đã đồng bộ',
    'unsynced_count': '{{count}} chưa đồng bộ',
    'sync_desc': 'Sao lưu hóa đơn, ngân sách và cơ sở dữ liệu lên đám mây Firebase một cách an toàn.',
    'sync_btn': 'Đồng bộ cơ sở dữ liệu',
    'sync_success_title': 'Đồng bộ hoàn tất',
    'sync_success_desc': 'Dữ liệu cục bộ đã đồng bộ với đám mây.',
    'preferences': 'Tùy chọn',
    'dark_mode': 'Chế độ tối',
    'active_currency': 'Tiền tệ sử dụng',
    'active_currency_desc': 'Tổng số tiền sẽ tự động chuyển đổi và định dạng',
    'active_language': 'Ngôn ngữ',
    'security_lock': 'Bảo mật & Khóa ứng dụng',
    'enable_pin': 'Bật khóa mã PIN',
    'enable_bio': 'Bật bảo mật sinh trắc học (Face ID)',
    'ai_vision': 'Tích hợp & Trí tuệ nhân tạo AI',
    'openai_key': 'Mã API OpenAI',
    'mock_ocr': 'Sử dụng mẫu quét thử nghiệm',
    'logout': 'Đăng xuất tài khoản',
    'logout_confirm_title': 'Đăng xuất',
    'logout_confirm_desc': 'Bạn có chắc chắn muốn đăng xuất không? Dữ liệu cục bộ vẫn sẽ được lưu trữ trên thiết bị này.',
    'select_language': 'Chọn ngôn ngữ',
    'select_currency': 'Chọn tiền tệ',

    // Expense Detail
    'detail_title': 'Chi tiết chi tiêu',
    'no_photo_attached': 'Không có ảnh đính kèm',
    'total_spent': 'Tổng chi tiêu',
    'qty_breakdown': '{{qty}} × {{price}}',
    'merchant': 'Cửa hàng',
    'purchase_date': 'Ngày mua hàng',
    'sync_status': 'Trạng thái đồng bộ',
    'synced_cloud': 'Đã đồng bộ đám mây',
    'local_only': 'Chỉ lưu cục bộ (Chờ đồng bộ)',
    'notes_label': 'Ghi chú',
    'duplicate': 'Nhân bản',
    'share': 'Chia sẻ',
    'delete_confirm_title': 'Xóa chi tiêu',
    'delete_confirm_desc': 'Bạn có chắc chắn muốn xóa khoản chi tiêu này không? Hành động này sẽ đồng bộ lên đám mây.',
    'duplicate_success': 'Đã nhân bản chi tiêu sang ngày hôm nay!',
    'duplicate_error': 'Không thể nhân bản.',
    'edit_expense': 'Sửa chi tiêu',
    'save_edits': 'Lưu thay đổi',

    // Notifications
    'notif_title_daily': 'Sổ chi tiêu thông minh 📝',
    'notif_body_daily': 'Đừng quên ghi lại các khoản chi tiêu hôm nay.',
    'notif_title_budget': 'Cảnh báo Ngân sách ⚠️',
    'notif_body_budget_90': 'Ngân sách {{category}} của bạn đã sử dụng 90%.',
    'notif_body_budget_exceeded': 'Ngân sách {{category}} của bạn đã vượt quá hạn mức!',
    'notif_title_spending': 'Phân tích Chi tiêu 📊',
    'notif_body_spending_growth': 'Bạn đã chi tiêu nhiều hơn 20% trong tuần này so với tuần trước.',
  },
  en: {
    // Auth & Splash
    'app_title': 'Smart Expense',
    'app_subtitle': 'Track expenses instantly with your camera',
    'login': 'Login',
    'register': 'Register',
    'email_label': 'Email Address',
    'password_label': 'Password',
    'confirm_password_label': 'Confirm Password',
    'name_label': 'Full Name',
    'forgot_password': 'Forgot password?',
    'sign_in_google': 'Sign in with Google',
    'continue_offline': 'Continue Offline (No Sync)',
    'no_account': "Don't have an account? ",
    'already_have_account': 'Already have an account? ',
    'create_account': 'Create Account',
    'start_scanning_subtitle': 'Start scanning receipts offline or sync to cloud',
    'default_currency_label': 'Default Currency',
    'error_fill_fields': 'Please fill in all fields.',
    'error_passwords_match': 'Passwords do not match.',
    'error_invalid_pin': 'PIN must be exactly 4 digits.',
    'success_pin_lock': 'PIN security lock set.',
    'unlock_prompt': 'Unlock Smart Expense Tracker',
    'enter_pin_prompt': 'Enter Security PIN',
    'unlock': 'Unlock',
    'incorrect_pin': 'Incorrect PIN',
    'try_again': 'Please try again.',
    'pin_required': 'PIN Required',
    'pin_required_desc': 'Please set up a security PIN lock first before enabling biometrics.',
    'firebase_offline_title': 'Firebase Offline',
    'firebase_offline_desc': 'Firebase configuration is empty or set to defaults. Would you like to use Offline Mode instead?',

    // Navigation
    'nav_dashboard': 'Dashboard',
    'nav_calendar': 'Calendar',
    'nav_scan': 'Scan Receipt',
    'nav_analytics': 'Analytics',
    'nav_history': 'History',

    // Dashboard
    'budget_exceeded': 'Budget Exceeded by {{amount}}!',
    'budget_status': 'Budget status: {{percent}}% of {{amount}} spent',
    'stat_today': 'Today',
    'stat_this_week': 'This Week',
    'stat_this_month': 'This Month',
    'stat_this_year': 'This Year',
    'weekly_overview': 'Weekly Overview',
    'recent_expenses': 'Recent Expenses',
    'see_all': 'See All',
    'no_expenses': 'No expenses recorded yet.',
    'scan_receipt_hint': 'Tap the camera tab below to scan a receipt.',

    // Add Expense / Scan
    'camera_title': 'Scan Receipt',
    'library': 'Library',
    'manual': 'Manual',
    'camera_permission_needed': 'We need your permission to use the camera.',
    'grant_permission': 'Grant Permission',
    'camera_error': 'Camera Error',
    'camera_error_desc': 'Could not take picture.',
    'library_error': 'Library Error',
    'library_error_desc': 'Could not open image library.',
    'processing_photo': 'Processing Photo...',
    'ocr_analyzing': 'AI OCR Receipt Reader...',
    'ocr_analyzing_desc': 'Analyzing products, merchant, and total spending.',
    'scan_complete': 'Scan Complete',
    'scan_complete_desc': 'Receipt details filled successfully.',
    'manual_no_image': 'Manual entry (No photo attached)',
    'attach_photo': 'Attach Photo',
    'rotate': 'Rotate',
    'ai_ocr_scan': 'AI OCR Scan',
    'delete': 'Delete',
    'product_summary': 'Product Summary',
    'product_summary_placeholder': 'e.g. Starbucks Caramel Macchiato',
    'price_unit': 'Price / Unit ({{curr}})',
    'qty': 'Qty',
    'category': 'Category',
    'payment_method': 'Payment Method',
    'merchant_shop': 'Merchant / Shop',
    'merchant_placeholder': 'Starbucks Coffee',
    'location': 'Location (Optional)',
    'location_placeholder': 'New York, NY',
    'date': 'Date',
    'notes': 'Notes (Optional)',
    'notes_placeholder': 'Business lunch meeting...',
    'save_expense': 'Save Expense',
    'cancel': 'Cancel',
    'success': 'Success',
    'expense_saved': 'Expense saved successfully.',
    'error_fill_product_amount': 'Please fill in product name and amount.',
    'error_price_zero': 'Price must be greater than zero.',

    // History & Filter
    'search_placeholder': 'Search items, shops, notes...',
    'filter_title': 'Sort & Filter',
    'sort_by': 'Sort By',
    'sort_newest': 'Newest First',
    'sort_oldest': 'Oldest First',
    'sort_highest': 'Highest Price',
    'sort_lowest': 'Lowest Price',
    'clear_filters': 'Clear Filters',
    'apply_filters': 'Apply Filters',
    'no_matches': 'No expenses match filters.',
    'reset_filters': 'Reset All Filters',
    'sec_today': 'Today',
    'sec_yesterday': 'Yesterday',
    'sec_this_week': 'This Week',
    'sec_last_week': 'Last Week',
    'sec_older': 'Older',

    // Calendar
    'expenses_for_date': 'Expenses for {{date}}',
    'no_expenses_date': 'No expenses logged for this date.',

    // Analytics
    'time_week': 'WEEK',
    'time_month': 'MONTH',
    'time_year': 'YEAR',
    'kpi_total': 'Total Spending',
    'kpi_avg': 'Avg. Transaction',
    'kpi_txns': 'Transactions',
    'spending_trends': 'Spending Trends',
    'category_breakdown': 'Category Breakdown',
    'top_categories': 'Top Categories',
    'no_trend_data': 'No data available for trend chart.',
    'no_cat_data': 'No category logs in this range.',
    'no_txns_logged': 'No transactions logged.',

    // Budget
    'budget_title': 'Budget Management',
    'no_budgets': 'No Budgets Created',
    'no_budgets_desc': 'Set monthly spend limits per category to manage your financial goals.',
    'create_first_budget': 'Create First Budget',
    'active_this_month': 'Active this Month',
    'spent': 'Spent',
    'limit': 'Limit',
    'remaining': 'Remaining',
    'limit_exceeded': 'Spend limit exceeded!',
    'percent_spent': '{{percent}}% of limit spent',
    'set_limit': 'Set Limit',
    'monthly_spend_limit': 'Monthly Spend Limit ({{curr}})',
    'save_budget': 'Save Budget',
    'remove_budget_title': 'Remove Budget Limit',
    'remove_budget_desc': 'Are you sure you want to remove the budget for this category?',
    'budget_set_success': 'Budget set successfully.',

    // Settings
    'settings_title': 'Settings',
    'sync_db': 'Sync & Database',
    'sync_queue': 'Cloud Sync Queue',
    'fully_synced': 'Fully Synced',
    'unsynced_count': '{{count}} unsynced',
    'sync_desc': 'Back up your receipts, budgets, and accounts database to your Firebase cloud storage securely.',
    'sync_btn': 'Synchronize Database',
    'sync_success_title': 'Sync Complete',
    'sync_success_desc': 'Local expenses synchronized with Firebase.',
    'preferences': 'Preferences',
    'dark_mode': 'Dark Mode Theme',
    'active_currency': 'Active Currency',
    'active_currency_desc': 'Totals will convert and format dynamically',
    'active_language': 'Language',
    'security_lock': 'Security & Lock',
    'enable_pin': 'Enable PIN Lock',
    'enable_bio': 'Enable Biometrics (Face ID)',
    'ai_vision': 'AI Vision & Integrations',
    'openai_key': 'OpenAI API Secret Key',
    'mock_ocr': 'Using Mock OCR fallbacks',
    'logout': 'Logout Account',
    'logout_confirm_title': 'Logout',
    'logout_confirm_desc': 'Are you sure you want to log out? Your local offline data is kept on this device.',
    'select_language': 'Select Language',
    'select_currency': 'Select Currency',

    // Expense Detail
    'detail_title': 'Expense Details',
    'no_photo_attached': 'No photo attached to this expense',
    'total_spent': 'Total Spent',
    'qty_breakdown': '{{qty}} × {{price}}',
    'merchant': 'Merchant',
    'purchase_date': 'Purchase Date',
    'sync_status': 'Sync Status',
    'synced_cloud': 'Synchronized with Cloud',
    'local_only': 'Local Only (Pending Sync)',
    'notes_label': 'Notes',
    'duplicate': 'Duplicate',
    'share': 'Share',
    'delete_confirm_title': 'Delete Expense',
    'delete_confirm_desc': 'Are you sure you want to delete this expense? This action will sync to cloud.',
    'duplicate_success': 'Expense duplicated for today!',
    'duplicate_error': 'Duplication failed.',
    'edit_expense': 'Edit Expense',
    'save_edits': 'Save Edits',

    // Notifications
    'notif_title_daily': 'Smart Expense Tracker 📝',
    'notif_body_daily': "Don't forget to capture and record today's expenses!",
    'notif_title_budget': 'Budget Alert ⚠️',
    'notif_body_budget_90': 'Your {{category}} budget has used 90%.',
    'notif_body_budget_exceeded': 'Your {{category}} budget limit has been exceeded!',
    'notif_title_spending': 'Spending Analysis 📊',
    'notif_body_spending_growth': 'You spent 20% more this week compared to last week.',
  }
};

export const CATEGORY_TRANSLATIONS: Record<string, { vi: string, en: string }> = {
  'Food & Drinks': { vi: 'Ăn uống', en: 'Food & Drinks' },
  'Groceries': { vi: 'Đi chợ', en: 'Groceries' },
  'Transportation': { vi: 'Di chuyển', en: 'Transportation' },
  'Fuel': { vi: 'Xăng xe', en: 'Fuel' },
  'Shopping': { vi: 'Mua sắm', en: 'Shopping' },
  'Entertainment': { vi: 'Giải trí', en: 'Entertainment' },
  'Health': { vi: 'Y tế', en: 'Health' },
  'Education': { vi: 'Giáo dục', en: 'Education' },
  'Travel': { vi: 'Du lịch', en: 'Travel' },
  'Utilities': { vi: 'Hóa đơn', en: 'Utilities' },
  'Rent': { vi: 'Tiền nhà', en: 'Rent' },
  'Insurance': { vi: 'Bảo hiểm', en: 'Insurance' },
  'Subscription': { vi: 'Đăng ký dịch vụ', en: 'Subscription' },
  'Pets': { vi: 'Thú cưng', en: 'Pets' },
  'Gifts': { vi: 'Quà tặng', en: 'Gifts' },
  'Electronics': { vi: 'Điện tử', en: 'Electronics' },
  'Other': { vi: 'Khác', en: 'Other' }
};

export const translateCategory = (category: string, lang: Language): string => {
  const trans = CATEGORY_TRANSLATIONS[category];
  if (trans) {
    return lang === 'vi' ? trans.vi : trans.en;
  }
  return category;
};

export const reverseTranslateCategory = (vietnameseName: string): string => {
  for (const [enKey, trans] of Object.entries(CATEGORY_TRANSLATIONS)) {
    if (trans.vi === vietnameseName || trans.en === vietnameseName) {
      return enKey;
    }
  }
  return vietnameseName;
};

export const formatDate = (dateStr: string | Date, lang: Language): string => {
  const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
  if (isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  if (lang === 'vi') {
    return `${day}/${month}/${year}`;
  } else {
    return `${month}/${day}/${year}`;
  }
};

export const formatTime = (dateStr: string | Date): string => {
  const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
  if (isNaN(d.getTime())) return '';
  const hrs = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${hrs}:${mins}`;
};

export const useTranslation = () => {
  const user = useAuthStore((s) => s.user);
  // Fallback if user is null (we store local language in store directly)
  const storeLanguage = useAuthStore((s) => s.language);
  const language = (user?.language as Language) || storeLanguage || 'vi';

  const t = (key: string, variables?: Record<string, any>) => {
    const langDict = translations[language] || translations.vi;
    let translation = langDict[key] || translations.en[key] || key;

    if (variables) {
      Object.keys(variables).forEach((v) => {
        translation = translation.replace(`{{${v}}}`, String(variables[v]));
      });
    }

    return translation;
  };

  const getFormattedDate = (date: string | Date) => {
    return formatDate(date, language);
  };

  const getCategoryName = (category: string) => {
    return translateCategory(category, language);
  };

  return { t, language, formatDate: getFormattedDate, translateCategory: getCategoryName };
};

export const getTranslationStatic = (key: string, variables?: Record<string, any>) => {
  const user = useAuthStore.getState().user;
  const storeLanguage = useAuthStore.getState().language;
  const language = (user?.language as Language) || storeLanguage || 'vi';

  const langDict = translations[language] || translations.vi;
  let translation = langDict[key] || translations.en[key] || key;

  if (variables) {
    Object.keys(variables).forEach((v) => {
      translation = translation.replace(`{{${v}}}`, String(variables[v]));
    });
  }

  return translation;
};

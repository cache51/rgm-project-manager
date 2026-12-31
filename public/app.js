/**
 * The web UI.
 *
 * It is deliberately thin: every value shown comes from the API, the agent
 * handoff text is fetched from `GET /api/bugs/:id/prompt` and the packet from
 * `GET /api/bugs/:id/packet`. Nothing here re-implements the prompt builder or
 * the packet layout — that duplication in the mock was the largest drift risk in
 * the repo, and this is what removes it.
 *
 * Untrusted text (bug titles, bodies, notes, filenames) is HTML-escaped wherever
 * it is interpolated, so a hostile report cannot inject markup into the page.
 */

const TZ = 'Asia/Ho_Chi_Minh';

const T = {
  vi: {
    projects: 'Dự án', ms: 'Các cột mốc', bugs: 'Danh sách lỗi', nav: 'Điều hướng',
    help: 'Hướng dẫn',
    closeTitle: 'Đóng lỗi', closeKindL: 'Lý do đóng',
    closeDuplicate: 'Trùng với báo cáo khác', closeRejected: 'Từ chối',
    closeRefL: 'Báo cáo gốc', closeConfirm: 'Đóng', needCloseRef: 'Hãy chọn báo cáo gốc',
    needReason: 'Hãy ghi lý do', commentHint: 'Ctrl+Enter để gửi', writVi: 'Tiếng Việt',
    closedAs: 'Đóng vì',
    kFiled: 'đã báo', kAttach: 'thêm ảnh', kFixing: 'đang sửa',
    kRetest: 'đã sửa — chờ xác nhận', kRetestPass: 'xác nhận đã sửa', kRetestFail: 'trả lại',
    kClosed: 'đã đóng', kComment: 'bình luận', kEdited: 'sửa báo cáo',
    kRemoved: 'đã xoá', kRestored: 'khôi phục', kWatch: 'đổi email nhận tin',
    kQuestion: 'agent hỏi', kAnswered: 'đã trả lời',
    qPanel: 'Câu hỏi cần làm rõ', qOpen: 'chưa trả lời', qAnswer: 'Gửi trả lời',
    qAnswerPlaceholder: 'Trả lời ngắn gọn giúp…', answerMissing: 'Hãy nhập câu trả lời trước',
    needsAnswer: 'chờ trả lời',
    qForYou: 'Câu hỏi chờ bạn trả lời', qForYouAll: 'Câu hỏi chờ bạn trả lời', allReports: 'Tất cả',
    notifyL: 'Email báo khi sửa xong', addWatcher: 'Thêm email',
    noWatchers: 'Chưa có ai — thêm địa chỉ tester đã báo lỗi.',
    notifyHint: 'Những địa chỉ này nhận email khi lỗi chuyển sang “Đã sửa — chờ xác nhận”.',
    needEmail: 'Hãy nhập một địa chỉ email hợp lệ',
    lang: 'Ngôn ngữ', tester: 'Tester', dev: 'Developer', admin: 'Quản trị',
    ready: 'Sẵn sàng kiểm thử', done: 'Đã xong', wip: 'Đang làm', plan: 'Kế hoạch',
    due: 'Hạn', report: 'Báo lỗi', view: 'Xem', send: 'Gửi báo lỗi',
    titleDetail: 'Chi tiết lỗi', back: '← Quay lại danh sách lỗi',
    original: 'Mô tả gốc của tester (Tiếng Việt)', translated: 'Bản dịch cho developer',
    shots: 'Ảnh chụp màn hình', info: 'Thông tin', testerL: 'Tester', whenL: 'Báo cáo lúc',
    msL: 'Cột mốc', statusL: 'Trạng thái', client: 'Khách hàng', updatedL: 'Cập nhật lúc',
    createdL: 'Tạo lúc', timeline: 'Lịch sử hoạt động', openL: 'Đang mở',
    stNew: 'Mới báo', stFixing: 'Đang sửa', stRetest: 'Đã sửa — chờ xác nhận', stClosed: 'Đã đóng',
    stRetestFeature: 'Đã làm — chờ xác nhận',
    kindL: 'Loại', kindBug: 'Lỗi', kindFeature: 'Yêu cầu tính năng', requestFeature: 'Yêu cầu tính năng',
    actStartWorking: 'Bắt đầu làm', actMarkImplemented: 'Đã làm xong',
    featureVerified: 'Xác nhận tính năng', notDone: 'Chưa đạt — trả lại',
    actStartFixing: 'Bắt đầu sửa', actMarkFixed: 'Đã sửa xong', actVerified: 'Xác nhận đã sửa',
    actStillBroken: 'Vẫn còn lỗi — trả lại', actClose: 'Đóng', actReopen: 'Mở lại',
    noBugs: 'Chưa có lỗi nào cho dự án này 🎉', loading: 'Đang tải…',
    copyT: 'Bản prompt cho AI agent', copyP: 'Nội dung này do máy chủ tạo (GET /api/bugs/:id/prompt) — không phải bản sao trong trình duyệt.',
    copyBtn: '📋 Sao chép', copied: 'Đã sao chép — dán vào AI agent', copyFail: 'Không sao chép được — hãy chọn và copy thủ công',
    cliT: 'Lấy tất cả vào repo', dlAll: '⬇ Tải gói packet', dlFile: '⬇ Tải',
    dlHint: 'Gói packet dùng tên do máy chủ đặt (screenshot_01.png…) nên giải nén không thể ghi ra ngoài thư mục đích.',
    sevL: 'Mức độ', titleL: 'Tiêu đề', bodyL: 'Mô tả chi tiết',
    attachL: 'Ảnh chụp màn hình', attachFiles: 'Tệp đính kèm', previewPdf: 'Xem trước PDF', submit: 'Gửi', cancel: 'Huỷ',
    actions: 'Hành động', reasonL: 'Lý do', noteL: 'Ghi chú', retest: 'Test lại',
    pass: 'Đạt', fail: 'Không đạt', assignee: 'Người test', anyTester: 'Bất kỳ tester nào',
    saved: 'Đã lưu', signOut: 'Đăng xuất', addNote: 'Thêm bình luận',
    noMembership: '{email} chưa là thành viên của dự án nào.',
    inviteHint: 'Cần quản trị viên mời bạn.',
    notifiedN: 'Đã thông báo {n} người — họ sẽ biết để kiểm tra lại',
    assignedYou: 'đang chờ bạn kiểm tra',
    searchBugs: 'Tìm theo tiêu đề, mã, người báo',
    needsYou: 'Chờ bạn xử lý',
    chipAll: 'Tất cả',
    chipOpen: 'Đang mở',
    filterNone: 'Không có báo cáo khớp bộ lọc',
    agentNav: 'Truy cập agent',
    agentHint: 'Agent lập trình làm việc trên các báo cáo bằng token này — đăng nhập bằng `rgm login --token`, rồi đọc và sửa lỗi qua CLI hoặc MCP.',
    agentNameL: 'Tên token', needTokenName: 'Cần tên để nhận ra token về sau',
    agentScopesL: 'Phạm vi', agentMint: 'Tạo token',
    agentOnce: 'Mã này chỉ hiện một lần — hãy lưu ngay bây giờ. Sau đó chỉ còn bản băm.',
    agentNone: 'Chưa có token nào.', agentRevoke: 'Thu hồi', agentNever: 'chưa dùng',
    agentCopied: 'Đã sao chép', agentExpires: 'Hết hạn', agentLastUsed: 'Dùng lần cuối',
    noReady: 'Không có cột mốc nào ở trạng thái "Sẵn sàng kiểm thử".',
    trPending: 'Đang dịch…', trFailed: 'Dịch lỗi', trMissing: 'Chưa có bản dịch',
    retry: 'Thử lại', retried: 'Đã xếp lại hàng đợi dịch',
    noProjects: 'Chưa có dự án nào — hãy tạo dự án đầu tiên.', create: 'Tạo dự án',
    nameL: 'Tên dự án', envL: 'Môi trường',
    team: 'Nhóm', roleL: 'Vai trò', peopleL: 'Danh sách người (mỗi dòng một email)',
    peopleHint: 'Mỗi dòng một email, có thể kèm tên: "acc02@rgmdn.com - Hien". Dán cả danh sách cùng lúc.',
    invite: 'Thêm người vào dự án', invited: 'Đã thêm vào dự án',
    addedCount: 'người đã được thêm', skippedL: 'bỏ qua',
    members: 'Thành viên', you: 'bạn', needName: 'Cần tên dự án',
    noMilestones: 'Chưa có cột mốc nào — hãy tạo cột mốc đầu tiên.',
    msCodeL: 'Mã cột mốc', msTitleL: 'Tên cột mốc', addMs: 'Tạo cột mốc',
    needMs: 'Cần mã và tên cột mốc',
    edit: 'Sửa', remove: 'Xoá', restore: 'Khôi phục', save: 'Lưu',
    showRemoved: 'Hiện mục đã xoá', removedL: 'Đã xoá',
    renameProject: 'Đổi tên dự án', projectSettings: 'Cài đặt dự án',
    confirmRemoveProject: 'Xoá dự án này? Dữ liệu vẫn được giữ.',
    confirmRemoveMilestone: 'Xoá cột mốc này? Các lỗi vẫn được giữ.',
    confirmRemoveBug: 'Xoá lỗi này? Bằng chứng vẫn được giữ và có thể khôi phục.',
    confirmRemoveComment: 'Xoá bình luận này? Chưa ai trả lời nên sẽ không ai thấy nữa.',
    commentRemoved: 'Đã xoá bình luận',
    renamed: 'Đã đổi tên', removed: 'Đã xoá — có thể khôi phục', restored: 'Đã khôi phục',
    editBug: 'Sửa báo cáo này',
    editHint: 'Sửa phần tiếng Việt sẽ đưa bản dịch vào hàng đợi dịch lại.',
    needBugText: 'Cần cả tiêu đề và nội dung',
    finishPendingReport: 'Hãy huỷ báo cáo đang chờ trước khi đổi mốc hoặc loại.',
    reattachPendingFiles: 'Hãy đính kèm lại tất cả ảnh chưa hoàn tất.',
    confirmRemoveMember: 'Xoá người này khỏi dự án?'
  },
  zh: {
    projects: '專案', ms: '里程碑', bugs: 'Bug 列表', nav: '導覽', lang: '語言',
    help: '使用說明',
    closeTitle: '關閉問題', closeKindL: '關閉原因',
    closeDuplicate: '與其他回報重複', closeRejected: '拒絕',
    closeRefL: '原回報', closeConfirm: '關閉', needCloseRef: '請選擇原回報',
    needReason: '請填寫原因', commentHint: 'Ctrl+Enter 送出', writVi: '用越南文',
    closedAs: '關閉原因',
    kFiled: '已回報', kAttach: '新增截圖', kFixing: '修復中',
    kRetest: '已修復——待確認', kRetestPass: '確認已修復', kRetestFail: '退回',
    kClosed: '已關閉', kComment: '留言', kEdited: '修改回報',
    kRemoved: '已刪除', kRestored: '已還原', kWatch: '修改通知電郵',
    kQuestion: 'AI 提問', kAnswered: '已回答',
    qPanel: '待釐清的問題', qOpen: '尚未回答', qAnswer: '送出回答',
    qAnswerPlaceholder: '請簡短回答…', answerMissing: '請先輸入回答',
    needsAnswer: '待回答',
    qForYou: '有提問待你回答', qForYouAll: '待你回答的提問', allReports: '全部',
    notifyL: '修復後通知的電郵', addWatcher: '新增電郵',
    noWatchers: '尚未設定——可加入回報問題的測試人員。',
    notifyHint: '問題轉為「已修復——待確認」時，這些地址會收到電郵。',
    needEmail: '請輸入有效的電郵地址',
    tester: '測試人員', dev: '開發人員', admin: '管理員',
    ready: '待測試', done: '已完成', wip: '進行中', plan: '規劃中',
    due: '期限', report: '回報問題', view: '檢視', send: '送出',
    titleDetail: 'Bug 詳情', back: '← 返回 Bug 列表',
    original: '測試人員原文(越南文)', translated: '開發人員檢視譯文',
    shots: '螢幕截圖', info: '基本資訊', testerL: '測試人員', whenL: '回報時間',
    msL: '所屬里程碑', statusL: '狀態', client: '客戶', updatedL: '最後更新',
    createdL: '建立時間', timeline: '活動時間軸', openL: '未關閉',
    stNew: '新回報', stFixing: '修復中', stRetest: '已修復——待確認', stClosed: '已關閉',
    stRetestFeature: '已完成——待確認',
    kindL: '類型', kindBug: 'Bug', kindFeature: '功能需求', requestFeature: '提出功能需求',
    actStartWorking: '開始處理', actMarkImplemented: '已完成',
    featureVerified: '功能已確認', notDone: '未完成——退回',
    actStartFixing: '開始修復', actMarkFixed: '已修好', actVerified: '確認修復',
    actStillBroken: '仍有問題——退回', actClose: '關閉', actReopen: '重新開啟',
    noBugs: '這個專案目前沒有 bug 🎉', loading: '載入中…',
    copyT: '給 AI agent 的 prompt', copyP: '這段內容由伺服器產生(GET /api/bugs/:id/prompt),不是瀏覽器端的複製品。',
    copyBtn: '📋 複製', copied: '已複製 — 貼進 AI agent 即可', copyFail: '複製失敗 — 請手動選取複製',
    cliT: '取回 repo', dlAll: '⬇ 下載 packet', dlFile: '⬇ 下載',
    dlHint: 'packet 內使用伺服器指派的名稱(screenshot_01.png…),解壓縮不會寫出目標資料夾。',
    sevL: '嚴重程度', titleL: '標題', bodyL: '詳細描述',
    attachL: '螢幕截圖', attachFiles: '附件', previewPdf: '預覽 PDF', submit: '送出', cancel: '取消',
    actions: '可執行動作', reasonL: '原因', noteL: '備註', retest: '回歸測試',
    pass: '通過', fail: '不通過', assignee: '測試人員', anyTester: '任何測試人員',
    saved: '已儲存', signOut: '登出', addNote: '新增留言',
    noMembership: '{email} 尚未加入任何專案。',
    inviteHint: '需由管理員邀請你。',
    notifiedN: '已通知 {n} 人 — 他們會知道來驗證',
    assignedYou: '待你驗證',
    searchBugs: '依標題、編號、回報人搜尋',
    needsYou: '待你處理',
    chipAll: '全部',
    chipOpen: '進行中',
    filterNone: '沒有符合篩選條件的報告',
    agentNav: '代理存取',
    agentHint: '編碼 agent 用這個 token 處理回報 — 以 `rgm login --token` 登入,透過 CLI 或 MCP 讀取與處理。',
    agentNameL: 'Token 名稱', needTokenName: '請命名,日後才認得這個 token',
    agentScopesL: '範圍', agentMint: '建立 token',
    agentOnce: '此密鑰只顯示一次 — 請立刻保存,之後只剩雜湊值。',
    agentNone: '尚無 token。', agentRevoke: '撤銷', agentNever: '從未使用',
    agentCopied: '已複製', agentExpires: '到期', agentLastUsed: '上次使用',
    noReady: '目前沒有「待測試」的里程碑。',
    trPending: '翻譯中…', trFailed: '翻譯失敗', trMissing: '尚無譯文',
    retry: '重試', retried: '已重新排入翻譯佇列',
    noProjects: '尚無專案——先建立第一個專案。', create: '建立專案',
    nameL: '專案名稱', envL: '環境',
    team: '團隊', roleL: '角色', peopleL: '人員名單(每行一個 email)',
    peopleHint: '每行一個 email,可附姓名:「acc02@rgmdn.com - Hien」。可一次貼上整份名單。',
    invite: '新增成員', invited: '已加入專案',
    addedCount: '人已加入', skippedL: '略過',
    members: '成員', you: '你', needName: '需要專案名稱',
    noMilestones: '尚無里程碑——先建立第一個。',
    msCodeL: '里程碑代碼', msTitleL: '里程碑名稱', addMs: '建立里程碑',
    needMs: '需要代碼和名稱',
    edit: '編輯', remove: '刪除', restore: '還原', save: '儲存',
    showRemoved: '顯示已刪除', removedL: '已刪除',
    renameProject: '更改專案名稱', projectSettings: '專案設定',
    confirmRemoveProject: '刪除此專案？資料會保留。',
    confirmRemoveMilestone: '刪除此里程碑？其錯誤報告會保留。',
    confirmRemoveBug: '刪除此錯誤報告？證據會保留，可以還原。',
    confirmRemoveComment: '刪除這則留言？還沒有人回覆，之後不會再顯示。',
    commentRemoved: '留言已刪除',
    renamed: '名稱已更新', removed: '已刪除——可以還原', restored: '已還原',
    editBug: '編輯此報告',
    editHint: '修改越南文內容後，翻譯會重新排入佇列。',
    needBugText: '標題和內容都必須填寫',
    finishPendingReport: '請先取消待完成的報告，再更改里程碑或類型。',
    reattachPendingFiles: '請重新附上所有尚未完成的圖片。',
    confirmRemoveMember: '將此人從專案移除？'
  },
  en: {
    projects: 'Projects', ms: 'Milestones', bugs: 'Bug reports', nav: 'Navigation',
    help: 'Help',
    closeTitle: 'Close the report', closeKindL: 'Close reason',
    closeDuplicate: 'Duplicate of another report', closeRejected: 'Rejected',
    closeRefL: 'Original report', closeConfirm: 'Close', needCloseRef: 'Choose the original report',
    needReason: 'A reason is required', commentHint: 'Ctrl+Enter to send', writVi: 'in Vietnamese',
    closedAs: 'Closed as',
    kFiled: 'filed', kAttach: 'attachment added', kFixing: 'fixing',
    kRetest: 'marked fixed', kRetestPass: 'verified', kRetestFail: 'sent back',
    kClosed: 'closed', kComment: 'comment', kEdited: 'edited',
    kRemoved: 'removed', kRestored: 'restored', kWatch: 'notification emails changed',
    kQuestion: 'asked a question', kAnswered: 'answered',
    qPanel: 'Questions to clarify', qOpen: 'unanswered', qAnswer: 'Send answer',
    qAnswerPlaceholder: 'A short answer is fine…', answerMissing: 'Enter an answer first',
    needsAnswer: 'needs an answer',
    qForYou: 'Question for you', qForYouAll: 'Questions for you', allReports: 'All',
    notifyL: 'Emails told when it is marked fixed', addWatcher: 'Add email',
    noWatchers: 'Nobody yet — add the tester who reported it.',
    notifyHint: 'These addresses get an email when the bug moves to “Fixed — awaiting verification”.',
    needEmail: 'Enter a valid email address',
    lang: 'Language', tester: 'Tester', dev: 'Developer', admin: 'Admin',
    ready: 'Ready for testing', done: 'Done', wip: 'In progress', plan: 'Planned',
    due: 'Due', report: 'Report bug', view: 'View', send: 'Submit',
    titleDetail: 'Bug detail', back: '← Back to bug list',
    original: "Tester's original (Vietnamese)", translated: 'Translation for developer',
    shots: 'Screenshots', info: 'Details', testerL: 'Tester', whenL: 'Reported',
    msL: 'Milestone', statusL: 'Status', client: 'Client', updatedL: 'Last updated',
    createdL: 'Created', timeline: 'Activity timeline', openL: 'open',
    stNew: 'Open', stFixing: 'Being fixed', stRetest: 'Fixed — awaiting verification', stClosed: 'Closed',
    stRetestFeature: 'Implemented — awaiting verification',
    kindL: 'Kind', kindBug: 'Bug', kindFeature: 'Feature request', requestFeature: 'Request feature',
    actStartWorking: 'Start working', actMarkImplemented: 'Mark as implemented',
    featureVerified: 'Feature verified', notDone: 'Not done — send back',
    actStartFixing: 'Start fixing', actMarkFixed: 'Mark as fixed', actVerified: 'Fix verified',
    actStillBroken: 'Still broken — send back', actClose: 'Close', actReopen: 'Reopen',
    noBugs: 'No bugs in this project yet 🎉', loading: 'Loading…',
    copyT: 'Prompt for the AI agent', copyP: 'This text is produced by the server (GET /api/bugs/:id/prompt) — not a browser-side copy.',
    copyBtn: '📋 Copy', copied: 'Copied — paste into your AI agent', copyFail: 'Copy failed — select and copy manually',
    cliT: 'Pull into your repo', dlAll: '⬇ Download packet', dlFile: '⬇ Get',
    dlHint: 'The packet uses server-assigned names (screenshot_01.png…), so extraction cannot write outside the target folder.',
    sevL: 'Severity', titleL: 'Title', bodyL: 'Description',
    attachL: 'Screenshots', attachFiles: 'Files', previewPdf: 'Preview PDF', submit: 'Submit', cancel: 'Cancel',
    actions: 'Actions', reasonL: 'Reason', noteL: 'Note', retest: 'Retest',
    pass: 'Pass', fail: 'Fail', assignee: 'Assignee', anyTester: 'Any tester',
    saved: 'Saved', signOut: 'Sign out', addNote: 'Add comment',
    noMembership: '{email} is not a member of any project yet.',
    inviteHint: 'An admin must invite you.',
    notifiedN: 'Notified {n} people — they now know to verify',
    assignedYou: 'awaiting your check',
    searchBugs: 'Search by title, code, reporter',
    needsYou: 'Needs you',
    chipAll: 'All',
    chipOpen: 'Open',
    filterNone: 'No reports match this filter',
    agentNav: 'Agent access',
    agentHint: 'A coding agent works the reports with this token — it signs in with `rgm login --token`, then reads and moves bugs through the CLI or MCP.',
    agentNameL: 'Token name', needTokenName: 'Name it so you recognise it later',
    agentScopesL: 'Scopes', agentMint: 'Mint token',
    agentOnce: 'This secret shows exactly once — save it now. After this only a hash remains.',
    agentNone: 'No tokens yet.', agentRevoke: 'Revoke', agentNever: 'never used',
    agentCopied: 'Copied', agentExpires: 'Expires', agentLastUsed: 'Last used',
    noReady: 'No milestone is currently ready for testing.',
    trPending: 'Translating…', trFailed: 'Translation failed', trMissing: 'No translation yet',
    retry: 'Retry', retried: 'Put back in the translation queue',
    noProjects: 'No projects yet — create the first one.', create: 'Create project',
    nameL: 'Project name', envL: 'Environment',
    team: 'Team', roleL: 'Role', peopleL: 'People (one email per line)',
    peopleHint: 'One email per line, optionally with a name: "acc02@rgmdn.com - Hien". Paste the whole list at once.',
    invite: 'Add someone to the project', invited: 'Added to the project',
    addedCount: 'added', skippedL: 'skipped',
    members: 'Members', you: 'you', needName: 'A project name is required',
    noMilestones: 'No milestones yet — create the first one.',
    msCodeL: 'Milestone code', msTitleL: 'Milestone name', addMs: 'Add milestone',
    needMs: 'A code and a name are required',
    edit: 'Edit', remove: 'Remove', restore: 'Restore', save: 'Save',
    showRemoved: 'Show removed', removedL: 'Removed',
    renameProject: 'Rename project', projectSettings: 'Project settings',
    confirmRemoveProject: 'Remove this project? The data is kept.',
    confirmRemoveMilestone: 'Remove this milestone? Its bug reports are kept.',
    confirmRemoveBug: 'Remove this bug? The evidence is kept and can be restored.',
    confirmRemoveComment: 'Remove this comment? Nobody has answered it, so nobody will see it again.',
    commentRemoved: 'Comment removed',
    renamed: 'Name updated', removed: 'Removed — it can be restored', restored: 'Restored',
    editBug: 'Edit this report',
    editHint: 'Changing the Vietnamese text puts its translation back in the queue.',
    needBugText: 'A title and a description are both required',
    finishPendingReport: 'Cancel the pending report before changing milestone or type.',
    reattachPendingFiles: 'Reattach every screenshot that has not finished uploading.',
    confirmRemoveMember: 'Remove this person from the project?'
  }
};

const SEV = { high: { vi: 'Cao', zh: '高', en: 'High' }, medium: { vi: 'Trung bình', zh: '中', en: 'Medium' }, low: { vi: 'Thấp', zh: '低', en: 'Low' } };
const ROLES = ['admin', 'developer', 'tester'];
const SEV_CLASS = { high: 'high', medium: 'med', low: 'low' };
const MS_CLASS = { planned: 'plan', in_progress: 'wip', ready: 'ready', done: 'done' };
// A bug's state, in the colours the workflow is described in: red while the problem is
// still there (reported, being fixed, or sent back after a failed retest), light green
// once a developer says it is fixed and it is waiting to be checked, green when it is
// done. `new` and `fixing` share a colour on purpose — to a tester looking at the list
// they mean the same thing: not fixed yet.
const BUG_CLASS = { new: 'open', fixing: 'open', retest: 'fixed', closed: 'verified' };

/**
 * What each move is called, in the words the workflow is described in.
 *
 * The state machine's action names are for the API (`request_retest`); a developer
 * reading a button should see "Mark as fixed".
 */
const BUG_ACTION_LABEL = {
  start_fixing: 'actStartFixing',
  request_retest: 'actMarkFixed',
  retest_pass: 'actVerified',
  retest_fail: 'actStillBroken',
  close: 'actClose',
  reopen: 'actReopen'
};

const LANGS = ['vi', 'zh', 'en'];

/**
 * Which language to open in: an explicit earlier choice, else the browser's, else
 * Vietnamese (the testers' language, and the one the reports are written in).
 *
 * Storage can throw — Safari private mode, or a user with site data blocked — so it
 * is wrapped rather than assumed.
 */
function initialLang() {
  try {
    const stored = localStorage.getItem('rgm.lang');
    if (LANGS.includes(stored)) return stored;
  } catch { /* no storage; fall back to the browser's preference */ }

  const fromBrowser = String(globalThis.navigator?.language ?? '').slice(0, 2).toLowerCase();
  return LANGS.includes(fromBrowser) ? fromBrowser : 'vi';
}

function rememberLang(lang) {
  try { localStorage.setItem('rgm.lang', lang); } catch { /* nothing to do about it */ }
}

/**
 * What a file input offers, in one place.
 *
 * The images the app has always taken, plus the file a question can ask for: the
 * tester's own Excel form, a PDF, a CSV export. The server accepts exactly these —
 * widening one without the other would just move the failure from the picker to a
 * 400 after the upload.
 */
const FILE_ACCEPT = 'image/*,.pdf,.csv,.xlsx,.xls';

const S = {
  me: null, projects: [], counts: {}, projectId: null,
  // Per project, how many unanswered questions are waiting for the reader — the
  // reporter of those bugs. Said in the sidebar, which is on every screen.
  askCounts: {},
  // Declared above this object on purpose: `initialLang` reads LANGS, and using it
  // here from further down the file throws a temporal-dead-zone error.
  view: 'milestones', lang: initialLang(), bug: null, prompt: null,
  milestones: null, bugs: null, busy: false, notice: null,
  // IR-036: the bug created by a report whose screenshots have not all landed yet.
  // While set, pressing Send again continues THAT bug instead of filing a new one.
  pendingBug: null, pendingUploads: null, reportDraft: null, reportSession: 0,
  members: [],
  // The project's live reports, for the "duplicate of …" picker, and the close
  // panel's current choice (null until a developer opens it).
  projectBugs: [], closePanel: null, commentDraft: null, watcherDraft: null,
  answerDrafts: {},
  // Screens that are revealed on demand: the create-project form is no longer only
  // the first-run screen, and the add-milestone form is no longer only the empty
  // list. Both were dead ends once you already had one of the thing.
  creatingProject: false, addingMilestone: false,
  // What the next report will be, chosen at the entry point and changeable on the form.
  reportKind: 'bug',
  // What has been removed from this project. Fetched alongside the live lists for the
  // roles that may put something back, so removal is reversible from the app rather
  // than only from SQL.
  removedMilestones: [], removedBugs: [],
  showRemoved: false, editing: false,
  // The PDF being shown full-window, or null. A frame inside the two-column card was
  // half a page wide and 360px tall, which is not reading — this is.
  pdfPreview: null,
  // The Agent access screen: the user's own API tokens, and the one plaintext
  // shown exactly once at mint (it is never retrievable afterwards).
  tokens: null, newToken: null, tokenDraft: null,
  // The bugs list is filtered and searched in the browser — the payload is
  // already the whole project, and a tester scanning for "mine" should not
  // wait on the network for every keystroke.
  bugQuery: '', bugStatus: 'all', keepFocus: null
};

// ───────────────────────── helpers ─────────────────────────

const esc = (v) => String(v ?? '').replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const t = (key) => T[S.lang]?.[key] ?? T.en[key] ?? key;
const langName = (lang) => ({ vi: 'Tiếng Việt', zh: '中文', en: 'English' }[lang]);

function fmt(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date(iso));
}

function rel(iso) {
  if (!iso) return '';
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
  const suffix = { vi: ['vừa xong', ' phút trước', ' giờ trước', ' ngày trước'],
                   zh: ['剛剛', ' 分鐘前', ' 小時前', ' 天前'],
                   en: ['just now', 'm ago', 'h ago', 'd ago'] }[S.lang];
  if (mins < 1) return suffix[0];
  if (mins < 60) return mins + suffix[1];
  if (mins < 1440) return Math.round(mins / 60) + suffix[2];
  return Math.round(mins / 1440) + suffix[3];
}

/** Read a non-HttpOnly cookie — the CSRF token lives here. */
function readCookie(name) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

async function api(method, path, body) {
  const headers = body === undefined ? {} : { 'content-type': 'application/json' };

  // Echo the CSRF cookie back in a header. A cross-site page can cause the
  // browser to send the session cookie, but it cannot read this value, so it
  // cannot forge the header.
  const csrf = readCookie('csrf');
  if (csrf) headers['x-csrf-token'] = csrf;

  const res = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  if (res.status === 401) { location.replace('/login'); throw new Error('signed out'); }
  const isJson = (res.headers.get('content-type') ?? '').includes('json');
  const payload = isJson ? await res.json().catch(() => null) : await res.text();
  if (!res.ok) throw new Error(payload?.message ?? `${res.status}`);
  return payload;
}

const myRole = () => S.me?.projects.find((p) => p.id === S.projectId)?.role ?? null;
const canDevelop = () => ['admin', 'developer'].includes(myRole());
/** Questions waiting for the reader in the project on screen. */
const askHere = () => S.askCounts[S.projectId] ?? 0;

function statusLabel(kind, status, reportKind = S.bug?.kind ?? S.reportKind) {
  // The states are the same for both kinds of report; the work is not. "Fixed" over a
  // request for something that never existed reads wrong.
  if (reportKind === 'feature' && status === 'retest') return t('stRetestFeature');
  const map = {
    planned: 'plan', in_progress: 'wip', ready: 'ready', done: 'done',
    new: 'stNew', fixing: 'stFixing', retest: 'stRetest', closed: 'stClosed'
  };
  return t(map[status] ?? status);
}

/**
 * What a move is called, for this kind of report.
 *
 * The actions are the same on the wire for both; only the words differ, so a feature
 * request never says "Mark as fixed".
 */
function moveLabel(action, reportKind = S.bug?.kind ?? S.reportKind) {
  const forFeature = {
    start_fixing: 'actStartWorking', request_retest: 'actMarkImplemented',
    retest_pass: 'featureVerified', retest_fail: 'notDone'
  }[action];
  const key = reportKind === 'feature' && forFeature ? forFeature : BUG_ACTION_LABEL[action];
  return t(key ?? action);
}

/** The project's own language for a milestone title, falling back sensibly. */
function titleFor(entity, field = 'title') {
  if (S.lang === 'zh' && entity[`${field}_zh`]) return entity[`${field}_zh`];
  if (S.lang === 'en' && entity[`${field}_en`]) return entity[`${field}_en`];
  if (S.lang === 'vi' && entity[`${field}_vi`]) return entity[`${field}_vi`];
  return entity[`${field}_en`] ?? entity[`${field}_vi`] ?? entity.title ?? '';
}

let noticeTimer = null;
function notice(text, kind = 'ok') {
  S.notice = text ? { text, kind } : null;
  render();
  // One timer, always the newest notice's: two old timers were disarming each
  // other's messages, so a fresh confirmation could vanish after the previous
  // notice's remaining seconds.
  if (noticeTimer) clearTimeout(noticeTimer);
  if (text) noticeTimer = setTimeout(() => { noticeTimer = null; S.notice = null; render(); }, 4000);
}

function abandonPendingReport() {
  S.reportSession += 1;
  S.pendingBug = null;
  S.pendingUploads = null;
  S.reportDraft = null;
  // The saved copy deliberately survives: changing screens (or refreshing)
  // should not cost the tester their half-written description. Only sending
  // and explicit cancel erase it.
}

function uploadIdentity(file, occurrences) {
  const base = [file.name, file.size, file.type, file.lastModified ?? 0].join('\u0000');
  const occurrence = occurrences.get(base) ?? 0;
  occurrences.set(base, occurrence + 1);
  return `${base}\u0000${occurrence}`;
}

// ───────────────────────── data ─────────────────────────

async function loadProjects() {
  const { projects } = await api('GET', '/api/projects');
  S.projects = projects;

  // The chosen project may no longer exist (removed elsewhere, membership ended).
  // Without this the app keeps asking a dead project for data and every screen
  // errors, with no way for the user to tell what is wrong.
  if (S.projectId && !projects.some((p) => p.id === S.projectId)) {
    S.projectId = projects[0]?.id ?? null;
    S.bug = null; S.bugs = null; S.milestones = null; S.members = [];
    S.removedMilestones = []; S.removedBugs = [];
  }
  if (!S.projectId && projects.length) S.projectId = projects[0].id;

  // Open-bug counts per project for the sidebar badges — one call, not a full
  // bug-list fetch per project — and the questions waiting for this reader, so a
  // tester on several projects sees which one is asking without opening each.
  try {
    const { counts, questionsForYou } = await api('GET', '/api/projects/counts');
    S.counts = counts ?? {};
    S.askCounts = questionsForYou ?? {};
  } catch { S.counts = {}; S.askCounts = {}; }
}

async function loadMilestones() {
  const projectId = S.projectId;
  const { milestones } = await api('GET', `/api/projects/${projectId}/milestones`);
  if (S.projectId !== projectId) return;
  // `?? []` rather than trusting the key to be there: an unexpected body used to leave
  // S.milestones undefined, and render() then threw on `.length` — a blank screen from
  // a payload shape, not from anything the user did.
  S.milestones = milestones ?? [];
}

async function loadBugs() {
  const projectId = S.projectId;
  const { bugs } = await api('GET', `/api/projects/${projectId}/bugs`);
  // A slow response for a project the user left must not overwrite the new one.
  if (S.projectId !== projectId) return;
  S.bugs = bugs ?? [];
  // Once nothing waits, the narrowing is over — it must not come back by itself when
  // the next question arrives.
  if (S.bugStatus === 'forYou' && !S.bugs.some((b) => b.questionsForYou > 0)) S.bugStatus = 'all';
}

/**
 * Load what has been removed, for the roles that can put it back.
 *
 * A tester gets 403 from these routes, which is expected and must not surface as an
 * error notice — they simply never see the removed sections.
 */
async function loadRemoved() {
  S.removedMilestones = []; S.removedBugs = [];
  if (!['admin', 'developer'].includes(myRole())) return;
  const projectId = S.projectId, view = S.view;

  try {
    if (view === 'milestones') {
      const rows = (await api('GET',
        `/api/projects/${projectId}/milestones/removed`)).milestones ?? [];
      if (S.projectId === projectId && S.view === view) S.removedMilestones = rows;
    } else if (view === 'bugs') {
      const rows = (await api('GET',
        `/api/projects/${projectId}/bugs/removed`)).bugs ?? [];
      if (S.projectId === projectId && S.view === view) S.removedBugs = rows;
    }
  } catch (err) {
    // A failure to list removed rows must not break the screen that is working.
    console.error(err);
  }
}

// Which openBug() call still owns the screen. Clicking two bugs fast starts two
// sequences; whichever was asked for LAST paints, no matter which answer arrives
// first — an id comparison cannot say that when both are still in flight.
let openBugGen = 0;

async function openBug(id) {
  const gen = ++openBugGen;
  const detail = await api('GET', `/api/bugs/${id}`);
  if (gen !== openBugGen) return;
  S.bug = detail;
  S.prompt = null;
  // The close panel offers "duplicate of …" with the project's other live
  // reports, so the list has to be here even when the detail was reached
  // directly (a notification link, a transition) rather than via the list.
  const siblings = S.bug ? await api('GET', `/api/projects/${S.bug.projectId}/bugs`) : null;
  if (gen !== openBugGen) return;
  S.projectBugs = siblings ? siblings.bugs : [];
  // The same list counts the questions still waiting for the reader, so answering one
  // here (or replying with a comment) clears the sidebar without another request.
  if (siblings) {
    S.askCounts = { ...S.askCounts, [S.bug.projectId]: siblings.questionsForYouCount ?? 0 };
  }
  // The assignee picker for "Mark as fixed" needs the project's testers, and the
  // detail can be reached without ever visiting the Team screen. A failure here
  // must not break the detail — the picker degrades to "any tester" only.
  if (S.bug && canDevelop()) {
    try {
      const { members } = await api('GET', `/api/projects/${S.bug.projectId}/members`);
      if (gen === openBugGen && Array.isArray(members)) S.members = members;
    } catch (err) { console.error(err); }
  }
  if (gen !== openBugGen) return;
  render();
  // Fetch the server-built prompt lazily so the detail view is not blocked by it.
  try {
    const res = await fetch(`/api/bugs/${id}/prompt`);
    if (res.status === 401) { location.replace('/login'); return; }
    if (gen === openBugGen) S.prompt = res.ok ? await res.text() : null;
  } catch { if (gen === openBugGen) S.prompt = null; }
  if (gen === openBugGen && S.bug?.id === id) render();
}

async function loadMembers() {
  const projectId = S.projectId;
  const { members } = await api('GET', `/api/projects/${projectId}/members`);
  if (S.projectId !== projectId) return;
  // Only ever a list. This used to assign whatever came back, so a response without
  // `members` — a project not chosen yet, a request that raced the first paint —
  // left S.members undefined and the whole team view died on `.length` of it.
  if (Array.isArray(members)) S.members = members;
}

/** The signed-in user's own API tokens — the credentials an agent signs in with. */
async function loadTokens() {
  const { tokens } = await api('GET', '/api/tokens');
  S.tokens = Array.isArray(tokens) ? tokens : [];
}

async function refresh() {
  try {
    // Projects first: this is where a project that vanished since the last
    // paint is noticed, and every load below asks about the chosen project.
    await loadProjects();
    if (S.view === 'milestones') await loadMilestones();
    else if (S.view === 'team') await loadMembers();
    else if (S.view === 'agent') await loadTokens();
    else await loadBugs();
    await loadRemoved();
    if (S.bug) {
      const bugId = S.bug.id;
      const fresh = await api('GET', `/api/bugs/${bugId}`);
      // A transition-clicked bug may have been closed behind the reload;
      // whatever the user is looking at stays theirs until they move.
      if (S.bug?.id === bugId) S.bug = fresh;
    }
    render();
  } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
}

// ───────────────────────── render ─────────────────────────

function sidebar() {
  const roleLabel = myRole() === 'admin' ? t('admin') : myRole() === 'developer' ? t('dev') : t('tester');
  return `
  <aside class="side">
    <div class="brand"><div class="mark">R</div>
      <div><b>RGM Project Manager</b><span>${esc(S.me.email)}</span></div></div>

    <div>
      <h4>${t('projects')}</h4>
      <div class="plist">
        ${S.projects.map((p) => `
          <div class="proj ${p.id === S.projectId ? 'on' : ''}" data-action="project" data-id="${esc(p.id)}">
            <span class="sq" style="background:${p.id === S.projectId ? '#fff' : '#6366f1'}"></span>
            <span class="nm">${esc(p.name)}</span>
            ${S.askCounts[p.id] ? `<span class="qcnt" title="${t('qForYouAll')}">💬 ${S.askCounts[p.id]}<span
              class="vh"> ${t('qForYouAll')}</span></span>` : ''}
            <span class="cnt ${S.counts[p.id] ? '' : 'zero'}">${S.counts[p.id] ?? ''}</span>
          </div>`).join('') || `<div class="hint" style="background:none;border:0;color:#64748b">${t('loading')}</div>`}
      </div>
    </div>

    ${S.me?.isSiteAdmin ? `
    <div class="padmin">
      <span class="mini" data-action="newproject">＋ ${t('create')}</span>
    </div>` : ''}

    ${myRole() === 'admin' && S.projectId ? `
    <div class="padmin">
      <span class="mini" data-action="renameproject">✎ ${t('renameProject')}</span>
      <span class="mini bad" data-action="removeproject">🗑 ${t('remove')}</span>
    </div>` : ''}

    <div>
      <h4>${t('nav')}</h4>
      <nav>
        <div class="nav ${S.view === 'milestones' && !S.bug ? 'on' : ''}" data-action="view" data-view="milestones">
          <span>🗂</span> ${t('ms')}
        </div>
        <div class="nav ${S.view === 'bugs' && !S.bug ? 'on' : ''}" data-action="view" data-view="bugs">
          <span>🐞</span> ${t('bugs')}
          ${askHere() ? `<span class="badge ask" title="${t('qForYouAll')}">💬 ${askHere()}<span
            class="vh"> ${t('qForYouAll')}</span></span>` : ''}
          <span class="badge">${S.counts[S.projectId] ?? 0}</span>
        </div>
        <div class="nav ${S.view === 'team' && !S.bug ? 'on' : ''}" data-action="view" data-view="team">
          <span>👤</span> ${t('team')}
        </div>
        <div class="nav ${S.view === 'agent' && !S.bug ? 'on' : ''}" data-action="view" data-view="agent">
          <span>🤖</span> ${t('agentNav')}
        </div>
        <a class="nav" href="/help" target="_blank" rel="noopener">
          <span>❓</span> ${t('help')}
        </a>
      </nav>
    </div>

    <div class="spacer"></div>
    <div class="langbox">
      <h4>${t('lang')}</h4>
      <div class="langrow">
        ${['vi', 'zh', 'en'].map((l) => `
          <div class="lang ${l === S.lang ? 'on' : ''}" data-action="lang" data-lang="${l}">${langName(l)}</div>`).join('')}
      </div>
      <div class="synced" style="margin-top:10px">
        <b>${t('signOut')}</b> · <a href="#" data-action="signout" style="color:#94a3b8">↩</a>
      </div>
    </div>
  </aside>`;
}

function topbar() {
  const project = S.projects.find((p) => p.id === S.projectId);
  const roleLabel = myRole() === 'admin' ? t('admin') : myRole() === 'developer' ? t('dev') : t('tester');
  const heading = S.bug ? t('titleDetail')
    : S.view === 'milestones' ? t('ms')
    : S.view === 'team' ? t('team')
    : S.view === 'agent' ? t('agentNav')
    : t('bugs');
  return `
  <div class="top">
    <div>
      <div class="project">${esc(project?.name ?? '')} · ${esc(project?.env ?? '')}</div>
      <h2>${heading}</h2>
    </div>
    <div class="right">
      <span class="pill">${t('tester')} ⇄ ${t('dev')}</span>
      <span class="pill gray">${esc(roleLabel)}</span>
      <span class="who"><span class="av">${esc((S.me.email[0] ?? '?').toUpperCase())}</span>${esc(S.me.email)}</span>
    </div>
  </div>`;
}

/**
 * The add-milestone form.
 *
 * Shared by the empty-list card and the "Add milestone" control above a populated
 * list — the form used to exist only in the empty case, so once a project had one
 * milestone there was no way to add a second.
 */
function addMilestoneForm() {
  return `
    <label>${t('msCodeL')}</label>
    <input id="f-mscode" placeholder="M1">
    <label>${t('msTitleL')}</label>
    <input id="f-mstitle" placeholder="Packing list import">
    <div style="margin-top:14px">
      <button class="btn" data-action="addmilestone">${t('addMs')}</button>
      ${S.milestones?.length ? `<button class="btn" data-action="canceladdms">${t('cancel')}</button>` : ''}
    </div>`;
}

function milestoneCards() {
  // `null` means not fetched yet; `[]` means fetched and genuinely empty. Showing
  // "Loading…" for the second case made a new project look permanently stuck.
  if (S.milestones === null) {
    return `<div class="empty">${t('loading')}</div>`;
  }

  if (!S.milestones.length) {
    return `
    <div class="card" style="max-width:560px">
      <h2 style="margin:0 0 12px;font-size:15px">🗂 ${t('addMs')}</h2>
      <p class="rel">${t('noMilestones')}</p>
      ${canDevelop() ? addMilestoneForm() : `<p class="rel">${t('noReady')}</p>`}
    </div>` + removedMilestones();
  }

  const ready = S.milestones.filter((m) => m.status === 'ready');
  const hint = myRole() === 'tester'
    ? `<div class="hint">${ready.length
        ? `✅ ${ready.map((m) => esc(m.code)).join(', ')} — ${t('ready')}. ${t('report')} →`
        : t('noReady')}</div>`
    : '';

  // A way to add another milestone, above the list. It used to be offered only when
  // the list was empty, so a project with one milestone could never get a second.
  const addControl = canDevelop()
    ? (S.addingMilestone
        ? `<div class="card" style="max-width:560px;margin-bottom:16px">
             <h2 style="margin:0 0 12px;font-size:15px">🗂 ${t('addMs')}</h2>
             ${addMilestoneForm()}
           </div>`
        : `<div style="margin-bottom:14px">
             <span class="mini" data-action="showaddms">＋ ${t('addMs')}</span>
           </div>`)
    : '';

  return hint + addControl + `<div class="grid">${S.milestones.map((m) => `
    <div class="card">
      <span class="st ${MS_CLASS[m.status]}">${statusLabel('milestone', m.status)}</span>
      <h3 style="margin-top:10px">${esc(titleFor(m))}</h3>
      <div class="meta">${esc(m.code)} · ${t('due')} ${esc(m.due_at ? fmt(m.due_at) : '—')}</div>
      <div class="stamps">
        <div><em>${t('createdL')}</em><b>${fmt(m.updated_at)}</b></div>
        ${m.completed_at ? `<div><em>${t('done')}</em><b>${fmt(m.completed_at)}</b></div>` : ''}
        <div><em>${t('updatedL')}</em><b>${fmt(m.updated_at)}</b> <span class="rel">${rel(m.updated_at)}</span></div>
      </div>
      <!-- The moves come from the server (availableActions), so the buttons offered
           are exactly the ones the route will accept. -->
      ${(m.availableActions ?? []).length ? `
        <div class="foot" style="margin-top:12px;gap:8px;flex-wrap:wrap">
          ${m.availableActions.map((a) => `
            <button class="btn sm" data-action="mstransition" data-id="${esc(m.id)}"
                    data-move="${esc(a.action)}" data-reason="${a.requiresReason ? '1' : ''}">
              ${esc(a.action)} → ${statusLabel('milestone', a.to)}
            </button>`).join(' ')}
        </div>` : ''}
      ${m.status === 'ready' ? `
        <div class="foot" style="margin-top:12px;gap:8px;flex-wrap:wrap">
          <button class="btn pri" data-action="report" data-ms="${esc(m.id)}" data-kind="bug">🐞 ${t('report')}</button>
          <button class="btn" data-action="report" data-ms="${esc(m.id)}" data-kind="feature">✨ ${t('requestFeature')}</button>
        </div>` : ''}
      ${canDevelop() ? `
        <div class="foot" style="margin-top:12px;gap:8px">
          <span class="mini" data-action="renamemilestone" data-id="${esc(m.id)}">✎ ${t('edit')}</span>
          <span class="mini bad" data-action="removemilestone" data-id="${esc(m.id)}">🗑 ${t('remove')}</span>
        </div>` : ''}
    </div>`).join('')}</div>` + removedMilestones();
}

/**
 * Milestones that were removed, with a way back.
 *
 * Removal hides a milestone from the list, so without this the only route back would
 * be hand-written SQL — which is not a thing a developer should have to do.
 */
function removedMilestones() {
  if (!canDevelop() || !S.removedMilestones.length) return '';
  return `
  <div class="removed-group">
    <h4 style="font-size:12px;color:#64748b;margin:0 0 8px">${t('removedL')}</h4>
    ${S.removedMilestones.map((m) => `
      <div class="card removed" style="margin-bottom:8px">
        <div class="meta">${esc(m.code)} · ${esc(titleFor(m))}</div>
        <div class="foot" style="margin-top:10px">
          <span class="mini go" data-action="restoremilestone" data-id="${esc(m.id)}">↩ ${t('restore')}</span>
        </div>
      </div>`).join('')}
  </div>`;
}

/**
 * The team: who is on this project, and a way to add someone with a name.
 *
 * The name is given at invitation time, which is when the inviter knows who the
 * person is — otherwise every user is named after their email local part, and a
 * project with several testers from one company shows "test01", "qa.linh" and so on.
 * That is what made "who reported this?" unanswerable without opening every report.
 */
function teamPanel() {
  const isAdmin = myRole() === 'admin';
  const ROLE_KEY = { tester: 'tester', developer: 'dev', admin: 'admin' };

  return `
  <div class="wrap">
    ${isAdmin ? `
    <div class="card" style="margin-bottom:16px">
      <h2 style="margin:0 0 12px;font-size:15px">👤 ${t('invite')}</h2>
      <label>${t('peopleL')}</label>
      <textarea id="f-mpeople" rows="4" placeholder="yang@rgmdn.com
thibinh@rgmdn.com
acc02@rgmdn.com - Hien"></textarea>
      <div class="hint" style="margin:4px 0 0">${t('peopleHint')}</div>
      <label>${t('roleL')}</label>
      <select id="f-mrole">
        <option value="tester" selected>${t('tester')}</option>
        <option value="developer">${t('dev')}</option>
        <option value="admin">${t('admin')}</option>
      </select>
      <div style="margin-top:14px">
        <button class="btn" data-action="invite">${t('invite')}</button>
      </div>
    </div>` : ''}

    <h2 style="font-size:15px;margin:0 0 10px">${t('members')} (${S.members.length})</h2>
    ${S.members.map((m) => `
      <div class="row" style="cursor:default">
        <span class="sev low">${esc(t(ROLE_KEY[m.role] ?? m.role))}</span>
        <div class="body">
          <div class="id">${esc(m.display_name)}${m.id === S.me?.userId ? ` · ${t('you')}` : ''}</div>
          <div class="sub rel">${esc(m.email)}</div>
          ${isAdmin ? `
          <div class="foot" style="margin-top:8px;gap:6px;flex-wrap:wrap">
            ${ROLES.map((r) => r === m.role ? '' : `
              <span class="mini" data-action="setrole" data-id="${esc(m.id)}"
                    data-role="${r}">${t('roleL')}: ${esc(t(ROLE_KEY[r] ?? r))}</span>`).join('')}
            <span class="mini bad" data-action="removemember" data-id="${esc(m.id)}">🗑 ${t('remove')}</span>
          </div>` : ''}
        </div>
      </div>`).join('')}
  </div>`;
}

/**
 * The user's own agent tokens (§10), minted here so the agent loop starts inside
 * the app rather than at a curl prompt.
 *
 * The minted plaintext is returned by the server exactly once; this screen holds
 * it in memory until the next navigation and shows it in a selectable field.
 * Scopes are capped server-side at the user's own authority — the admin checkbox
 * appears only for someone who holds admin authority, so the usual answer is an
 * acceptance rather than a 403 to explain.
 */
function agentPanel() {
  const tokens = (S.tokens ?? []).filter((x) => !x.revoked_at);
  const mayAdmin = !!S.me?.isSiteAdmin || (S.me?.projects ?? []).some((p) => p.role === 'admin');
  return `
  <div class="card" style="max-width:640px">
    <h3 style="margin:0 0 6px;font-size:14px">🤖 ${t('agentNav')}</h3>
    <p class="muted" style="font-size:12.5px">${t('agentHint')}</p>

    ${S.newToken ? `
    <div class="card" style="border-color:var(--med)">
      <b style="font-size:13px">${esc(S.newToken.name)}</b>
      <div class="muted" style="font-size:12px;margin:6px 0">${t('agentOnce')}</div>
      <div style="display:flex;gap:8px;align-items:center">
        <input id="newtoken" readonly value="${esc(S.newToken.token)}"
          style="flex:1;font-family:ui-monospace,monospace;font-size:12px">
        <button class="btn" data-action="copytoken">⧉</button>
      </div>
      <div class="muted" style="font-size:12px;margin-top:8px">
        rgm login --url ${esc(location.origin)} --token &lt;${esc(S.newToken.name)}&gt;
      </div>
    </div>` : ''}

    <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-top:12px">
      <label style="font-size:12px">${t('agentNameL')}<br>
        <input id="tokenname" placeholder="claude — packing" value="${esc(S.tokenDraft ?? '')}"></label>
      <label style="font-size:12px">${t('agentScopesL')}<br>
        <span style="display:inline-flex;gap:10px;align-items:center;padding:6px 0">
          <label style="font-size:12px"><input type="checkbox" id="sc-read" checked disabled> bug:read</label>
          <label style="font-size:12px"><input type="checkbox" id="sc-write"> bug:write</label>
          ${mayAdmin ? `<label style="font-size:12px"><input type="checkbox" id="sc-admin"> admin</label>` : ''}
        </span></label>
      <button class="btn" data-action="minttoken">${t('agentMint')}</button>
    </div>

    ${tokens.length ? `
    <table style="width:100%;margin-top:14px;font-size:12.5px">
      <thead><tr class="muted" style="text-align:left">
        <th>${t('agentNameL')}</th><th>${t('agentScopesL')}</th>
        <th>${esc(t('agentExpires')) || 'expires'}</th><th>${t('agentLastUsed') ?? ''}</th><th></th>
      </tr></thead>
      <tbody>
      ${tokens.map((tk) => `
        <tr style="border-top:1px solid var(--line)">
          <td><b>${esc(tk.name)}</b></td>
          <td>${(tk.scopes ?? []).map((s) => `<span class="tag">${esc(s)}</span>`).join(' ')}</td>
          <td class="muted">${fmt(tk.expires_at)}</td>
          <td class="muted">${tk.last_used_at ? fmt(tk.last_used_at) : t('agentNever')}</td>
          <td style="text-align:right">
            <a href="#" class="mini bad" data-action="revoketoken" data-id="${esc(tk.id)}">${t('agentRevoke')}</a>
          </td>
        </tr>`).join('')}
      </tbody>
    </table>` : `<p class="muted" style="font-size:12.5px;margin-top:14px">${t('agentNone')}</p>`}
  </div>`;
}

function bugsView() {
  if (S.bugs === null) return `<div class="empty">${t('loading')}</div>`;
  return `
    <div class="card" style="margin-bottom:14px;padding:10px 14px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">
      <button class="btn pri" style="margin:0" data-action="report" data-kind="bug">🐞 ${t('report')}</button>
      <input id="bugsearch" value="${esc(S.bugQuery)}" placeholder="${t('searchBugs')}"
             style="flex:1;min-width:200px;margin:0">
      <div style="display:flex;gap:6px;flex-wrap:wrap">${filterChips()}</div>
    </div>
    ${needsYou()}
    ${bugRows()}`;
}

function filterChips() {
  const count = (f) => S.bugs.filter(f).length;
  const chips = [
    ['all', t('chipAll'), S.bugs.length],
    ['open', t('chipOpen'), (b) => b.isOpen],
    ['new', statusLabel('bug', 'new'), (b) => b.status === 'new'],
    ['fixing', statusLabel('bug', 'fixing'), (b) => b.status === 'fixing'],
    ['retest', statusLabel('bug', 'retest'), (b) => b.status === 'retest'],
    ['closed', statusLabel('bug', 'closed'), (b) => b.status === 'closed']
  ].map(([key, label, f]) =>
    [key, label, typeof f === 'function' ? count(f) : f]);
  // Offered only while a question waits for the reader, and counted in questions like
  // the sidebar and the milestones hint.
  const waiting = S.bugs.reduce((n, b) => n + (b.questionsForYou ?? 0), 0);
  if (waiting) chips.unshift(['forYou', `💬 ${t('qForYouAll')}`, waiting]);
  return chips.map(([key, label, n]) => `
    <span class="tag" style="cursor:pointer${S.bugStatus === key
      ? ';background:var(--med-bg);color:var(--med);font-weight:600' : ''}"
      data-action="bugfilter" data-status="${esc(key)}">${esc(label)} ${n}</span>`).join('');
}

/** Reports the current viewer is the one holding — the list's first question is
    "which of these are mine?", and the answer was nowhere until now. */
function needsYou() {
  const role = myRole();
  if (S.bugs === null || !role) return '';
  // Once the reader has narrowed the list themselves, the group would fight
  // their filter — it shows when the list is whole, and gets out of the way
  // otherwise.
  if (S.bugStatus !== 'all' || S.bugQuery.trim()) return '';
  const mine = S.bugs.filter((b) => b.questionsForYou > 0 ||
    (role === 'tester'
      ? b.status === 'retest' && (!b.retestAssigneeId || b.retestAssigneeId === S.me?.userId)
      : role === 'developer'
        ? b.status === 'new' || b.status === 'fixing'
        : b.isOpen));
  if (!mine.length) return '';
  return `
  <div class="card" style="margin-bottom:14px;border-left:3px solid var(--med)">
    <h3 style="margin:0 0 6px;font-size:13px">📌 ${t('needsYou')}
      <span class="tag">${mine.length}</span></h3>
    ${mine.slice(0, 5).map((b) => `
      <div class="row" style="padding:8px 0" data-action="openbug" data-id="${esc(b.id)}">
        <span class="sev ${SEV_CLASS[b.severity]}">${esc(SEV[b.severity][S.lang])}</span>
        <div class="body">
          <div class="id">${esc(b.code)} · ${esc(b.milestone_code)}</div>
          <div class="ttl">${b.kind === 'feature' ? '✨' : '🐞'} ${esc(b.title_vi)}</div>
        </div>
        ${b.status === 'retest' && b.retestAssigneeId === S.me?.userId
          ? `<span class="tag" style="background:var(--med-bg);color:var(--med)">🧪 ${t('assignedYou')}</span>` : ''}
        ${b.questionsForYou > 0 ? `<span class="qbadge">💬 ${t('qForYou')}</span>` : ''}
      </div>`).join('')}
    ${mine.length > 5 ? `<div class="hint">+${mine.length - 5}</div>` : ''}
  </div>`;
}

function visibleBugs() {
  const q = S.bugQuery.trim().toLowerCase();
  const asking = (b) => b.questionsForYou > 0;
  // Reports waiting for the reader's answer come first, each group in the server's
  // order: a question asked on an old report must not sit below the newer ones.
  const ordered = [...S.bugs.filter(asking), ...S.bugs.filter((b) => !asking(b))];
  return ordered.filter((b) => {
    if (S.bugStatus === 'forYou' ? !asking(b)
      : S.bugStatus === 'open' ? !b.isOpen
      : S.bugStatus !== 'all' && b.status !== S.bugStatus) return false;
    if (!q) return true;
    return [b.title_vi, b.code, b.reporter, b.milestone_code, b.retestAssignee]
      .some((v) => v && String(v).toLowerCase().includes(q));
  });
}

function bugRows() {
  if (S.bugs === null) return `<div class="empty">${t('loading')}</div>`;
  if (!S.bugs.length) return `<div class="empty">${t('noBugs')}</div>` + removedBugs();
  const list = visibleBugs();
  if (!list.length) return `<div class="empty">${t('filterNone')}</div>` + removedBugs();
  return list.map(bugRow).join('') + removedBugs();
}

function bugRow(b) {
  const asking = b.questionsForYou > 0;
  return `
    <div class="row${asking ? ' ask' : ''}" data-action="openbug" data-id="${esc(b.id)}">
      <span class="sev ${SEV_CLASS[b.severity]}">${esc(SEV[b.severity][S.lang])}</span>
      <div class="body">
        <div class="id">${esc(b.code)} · ${esc(b.milestone_code)}</div>
        <div class="ttl">${b.kind === 'feature' ? '✨' : '🐞'} ${esc(b.title_vi)}</div>
        <div class="sub">${esc(b.reporter)} · ${esc(b.attachments)} 📷</div>
        <div class="tags">
          <span class="tag">${t('whenL')} ${fmt(b.updated_at)}</span>
          <span class="tag">${rel(b.updated_at)}</span>
          <!-- Someone (usually an agent) is waiting on an answer from someone other
               than the reader. When it is the reader's, the badge by the state says so. -->
          ${b.openQuestions && !asking ? `<span class="tag"
            style="background:var(--high-bg,#fee2e2);color:var(--high,#b91c1c)"
            >💬 ${t('needsAnswer')}</span>` : ''}
          <!-- Whose verification this fix is waiting on — "yours" reads differently
               from "someone else has this", and both beat opening every bug. -->
          ${b.status === 'retest' ? (b.retestAssigneeId === S.me?.userId
            ? `<span class="tag" style="background:var(--med-bg);color:var(--med)">🧪 ${t('assignedYou')}</span>`
            : b.retestAssignee ? `<span class="tag">🧪 ${esc(b.retestAssignee)}</span>` : '') : ''}
        </div>
      </div>
      <!-- The state, in its colour, so a tester scanning the list can see at a glance
           which ones are waiting to be verified. Above it, a question waiting for the
           reader: whatever the state says, the next move on that report is theirs. -->
      <div class="state">
        ${asking ? `<span class="qbadge">💬 ${t('qForYou')}${
          b.questionsForYou > 1 ? ` (${b.questionsForYou})` : ''}</span>` : ''}
        <span class="st ${BUG_CLASS[b.status]}">${statusLabel('bug', b.status)}</span>
      </div>
    </div>`;
}

/**
 * "A question is waiting for you", on the screen the app opens on.
 *
 * The list marks the reports, but a tester lands on the milestones and may never open
 * the list on a day nothing is ready to verify. One click opens it narrowed.
 */
function questionsHint() {
  const waiting = askHere();
  if (!waiting) return '';
  return `
    <button type="button" class="hint ask" data-action="questionsforyou">
      💬 <b>${t('qForYouAll')}: ${waiting}</b> · ${t('bugs')} →
    </button>`;
}

/** Bugs that were removed, with a way back. Removal must not be a one-way door. */
function removedBugs() {
  if (!canDevelop() || !S.removedBugs.length) return '';
  return `
  <div class="removed-group">
    <h4 style="font-size:12px;color:#64748b;margin:0 0 8px">${t('removedL')}</h4>
    ${S.removedBugs.map((b) => `
      <div class="row removed" style="cursor:default">
        <span class="sev ${SEV_CLASS[b.severity]}">${esc(SEV[b.severity][S.lang])}</span>
        <div class="body">
          <div class="id">${esc(b.code)} · ${esc(b.reporter)}</div>
          <div class="ttl">${esc(b.title_vi)}</div>
          <div class="foot" style="margin-top:8px">
            <span class="mini go" data-action="restorebug" data-id="${esc(b.id)}">↩ ${t('restore')}</span>
          </div>
        </div>
      </div>`).join('')}
  </div>`;
}

function translationBlock(field) {
  if (S.lang === 'vi') return '';
  const t9n = S.bug.translations?.[field]?.[S.lang];
  if (!t9n) return `<div class="tag">${t('trMissing')}</div>`;
  if (t9n.status === 'done') return `<pre class="pre">${esc(t9n.text)}</pre>`;
  if (t9n.status === 'failed') {
    // A failed translation used to be the end of the story on screen — the retry
    // endpoint existed, but the reader could only read the error, not act on it.
    return `<div class="tag" style="background:var(--high-bg);color:var(--high)">
      ${t('trFailed')}: ${esc(t9n.error ?? '')}
      <a href="#" class="mini" data-action="retrytr" data-field="${esc(field)}">↻ ${t('retry')}</a></div>`;
  }
  return `<div class="tag">${t('trPending')}</div>`;
}

/**
 * The activity timeline's server-side event kinds, as words a reader recognizes.
 *
 * The timeline rendered `e.kind.replace(/^bug\./, '')` — the raw wire value — so a
 * Vietnamese or Chinese page carried "filed", "fixing" and "commented" in English
 * down the middle of it. Anything not listed here still falls back to the raw kind,
 * which is better than hiding an event the server started writing.
 */
const KIND_KEY = {
  filed: 'kFiled', attachment_added: 'kAttach', fixing: 'kFixing',
  retest: 'kRetest', retest_pass: 'kRetestPass', retest_fail: 'kRetestFail',
  closed: 'kClosed', commented: 'kComment', edited: 'kEdited',
  removed: 'kRemoved', restored: 'kRestored', watchers: 'kWatch',
  question: 'kQuestion', question_answered: 'kAnswered'
};

function kindLabel(kind) {
  const bare = String(kind ?? '').replace(/^bug\./, '');
  const key = KIND_KEY[bare];
  return key ? t(key) : bare;
}

/**
 * One attachment, shown as what it is.
 *
 * A screenshot is a thumbnail you can open; a PDF offers its page in a frame instead of
 * a download (the route serves it inline for this, and does not count a look as a
 * download); a workbook has no preview to give, so the download is the honest action.
 * `compact` is for the timeline, where a frame per file would bury the notes.
 *
 * Only the four picture types a browser can actually draw get a thumbnail — an iPhone
 * HEIC is a real screenshot, but it renders as a broken image, so it stays a download.
 */
function attachmentPreview(a, { compact = false } = {}) {
  const view = `${esc(a.url)}?preview=1`;
  const meta = `<span class="rel">${esc(a.originalFilename)} · ${(a.byteSize / 1024).toFixed(1)} KB</span>`;
  const get = `<a class="btn sm" href="${esc(a.url)}" download="${esc(a.name)}">${t('dlFile')}</a>`;
  const type = String(a.contentType ?? '');

  if (/^image\/(png|jpeg|webp|gif)$/.test(type)) {
    return `<div class="att">
      <a href="${view}" target="_blank" rel="noopener" title="${esc(a.name)}">
        <img src="${view}" alt="${esc(a.name)}" loading="lazy"
             style="display:block;max-width:100%;max-height:${compact ? 64 : 150}px;border-radius:6px">
      </a>
      <a href="${view}" target="_blank" rel="noopener">${esc(a.name)}</a> ${meta} ${get}
    </div>`;
  }

  if (type === 'application/pdf') {
    // Both places open the same full-window view: half a card is not a page.
    const open = `<a href="#" data-action="previewpdf" data-id="${esc(a.id)}"
                     style="cursor:pointer">📄 ${esc(a.name)} — ${t('previewPdf')}</a>`;
    return `<div class="att">${open} ${meta} ${get}</div>`;
  }

  return `<div class="att">
    <a href="${esc(a.url)}" download="${esc(a.name)}">${esc(a.name)}</a> ${meta} ${get}
  </div>`;
}

/**
 * A PDF, full-window.
 *
 * The Files card sits in a two-column grid, so a frame inside it is half a page wide and
 * a few hundred pixels tall — enough to prove the file opened, not enough to read a
 * drawing. This covers the window instead, with the download beside the name and three
 * ways out: the button, the backdrop, and Escape.
 */
function pdfOverlay() {
  const a = S.pdfPreview;
  const url = `${esc(a.url)}?preview=1`;
  return `
  <div style="position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center">
    <div data-action="closepdf" style="position:absolute;inset:0;background:rgba(15,23,42,.72)"></div>
    <div style="position:relative;background:var(--card,#fff);border-radius:10px;box-shadow:0 20px 60px rgba(2,6,23,.45);
                width:96vw;height:94vh;display:flex;flex-direction:column;overflow:hidden">
      <div style="display:flex;align-items:center;gap:10px;padding:9px 14px;border-bottom:1px solid var(--line,#e2e8f0);flex-wrap:wrap">
        <b style="font-size:14px">📄 ${esc(a.name)}</b>
        <span class="rel">${esc(a.originalFilename)} · ${(a.byteSize / 1024).toFixed(1)} KB</span>
        <a class="btn sm" href="${esc(a.url)}" download="${esc(a.name)}">${t('dlFile')}</a>
        <span class="mini" data-action="closepdf" style="margin-left:auto">✕ ${t('cancel')}</span>
      </div>
      <iframe src="${url}#view=FitH" title="${esc(a.name)}"
              style="flex:1;width:100%;border:0"></iframe>
    </div>
  </div>`;
}

function timelineBlock() {
  if (!S.bug.timeline?.length) return '';
  return `<h3 style="margin:22px 0 10px;font-size:14px">${t('timeline')}</h3>
    <div class="card" style="padding:8px 14px">
      ${S.bug.timeline.map((e) => {
        const note = e.note ?? e.reason;
        const tr = note ? e.noteTranslations?.[S.lang] : null;
        return `
        <div class="tl">
          <div class="tl-h">
            <b>${esc(e.actor)}</b> · <span class="tag">${esc(kindLabel(e.kind))}</span>
            <span class="rel" style="margin-left:auto">${fmt(e.at)} · ${rel(e.at)}</span>
            ${e.canRemove ? `<span class="mini bad" data-action="removecomment"
              data-id="${esc(e.id)}">🗑 ${t('remove')}</span>` : ''}
          </div>
          ${note ? `<div class="tl-n">${esc(note)}</div>` : ''}
          ${tr?.status === 'done' ? `<div class="tl-t">↳ ${esc(tr.text)}</div>` : ''}
          ${tr?.status === 'failed' ? `<div class="tl-t" style="color:var(--high)">↳ ${t('trFailed')}
            <a href="#" class="mini" data-action="retrynote" data-id="${esc(e.id)}">↻ ${t('retry')}</a></div>` : ''}
          ${(e.attachments ?? []).length ? `<div style="margin:2px 0 4px">${
            e.attachments.map((a) => attachmentPreview(a, { compact: true })).join('')}</div>` : ''}
        </div>`;
      }).join('')}
    </div>`;
}

function bugDetail() {
  const b = S.bug;
  const shots = b.attachments ?? [];
  // A question waiting for this reader opens the page rather than closing it (see
  // questionsPanel). Who it waits for is the list's answer, read from the row that
  // openBug fetched, so the page and the list cannot disagree.
  const asking = (S.projectBugs ?? []).some((r) => r.id === b.id && r.questionsForYou > 0);
  return `
  <div class="wrap">
    <a href="#" class="btn sm" data-action="closebug">${t('back')}</a>

    <div class="card" style="margin-top:14px">
      <span class="sev ${SEV_CLASS[b.severity]}">${esc(SEV[b.severity][S.lang])}</span>
      <span class="st ${BUG_CLASS[b.status]}">${statusLabel('bug', b.status, b.kind)}</span>
      ${b.kind === 'feature' ? `<span class="st verified">✨ ${t('kindFeature')}</span>` : ''}
      <h2 style="margin:10px 0 4px;font-size:17px">${esc(b.code)} — ${esc(b.titleVi)}</h2>
      <div class="meta">${esc(b.projectId ? '' : '')}${t('testerL')}: ${esc(b.reporter.name)} ·
        ${t('msL')}: ${esc(b.milestone.code)} · ${t('whenL')} ${fmt(b.createdAt)}</div>
      <div class="stamps">
        <div><em>${t('createdL')}</em><b>${fmt(b.createdAt)}</b></div>
        <div><em>${t('updatedL')}</em><b>${fmt(b.updatedAt)}</b> <span class="rel">${rel(b.updatedAt)}</span></div>
        <div><em>${t('statusL')}</em><b>${esc(b.status)}</b></div>
        ${b.closeKind ? `<div><em>${t('closedAs')}</em><b>${
          b.closeKind === 'duplicate'
            ? `${t('closeDuplicate')}${b.closeRef ? ` → ${esc(b.closeRef.code)}` : ''}`
            : t('closeRejected')}</b></div>` : ''}
        ${b.retestAttempt ? `<div><em>retest</em><b>#${b.retestAttempt}</b></div>` : ''}
      </div>
    </div>

    ${asking ? questionsPanel(b, { promoted: true }) : ''}
    ${S.editing ? editForm() : ''}

    <div class="grid2">
      <div class="card">
        <h3 style="font-size:13px;color:var(--muted)">${t('original')}</h3>
        <pre class="pre">${esc(b.bodyVi)}</pre>
        ${translationBlock('body') ? `<h3 style="font-size:13px;color:var(--muted);margin-top:14px">${t('translated')} (${langName(S.lang)})</h3>` : ''}
        ${translationBlock('body')}
      </div>
      <div class="card">
        <h3 style="font-size:13px;color:var(--muted)">${t('attachFiles')} (${shots.length})</h3>
        ${shots.length ? shots.map((a) => attachmentPreview(a)).join('') : `<div class="tag">—</div>`}
        <div class="hint" style="margin-top:12px">${t('dlHint')}</div>
        <a class="btn pri" href="#" data-action="packet" data-id="${esc(b.id)}">${t('dlAll')}</a>
      </div>
    </div>

    ${S.prompt ? `
      <h3 style="margin:22px 0 10px;font-size:14px">${t('copyT')}</h3>
      <div class="card">
        <div class="hint" style="margin:0 0 10px">${t('copyP')}</div>
        <pre class="pre scroll" id="prompttext">${esc(S.prompt)}</pre>
        <button class="btn pri" style="margin-top:10px" data-action="copy">${t('copyBtn')}</button>
      </div>` : ''}

    ${timelineBlock()}

    <h3 style="margin:22px 0 10px;font-size:14px">${t('actions')}</h3>
    <div class="card">
      ${(b.availableActions ?? []).filter((a) => a.action !== 'close').length
        ? (b.availableActions ?? []).filter((a) => a.action !== 'close').map((a) => `
        <button class="btn" data-action="transition" data-id="${esc(b.id)}"
                data-move="${esc(a.action)}" data-reason="${a.requiresReason ? '1' : ''}">
          ${esc(moveLabel(a.action))} → ${statusLabel('bug', a.to, b.kind)}
        </button>`).join(' ') : ''}
      ${(b.availableActions ?? []).some((a) => a.action === 'request_retest') && S.members.length ? `
      <!-- Handing back a fix used to always say "any tester": two testers could
           verify the same fix unknowingly. Naming one is optional, the default is
           still the open door. -->
      <div style="margin-top:10px;font-size:12.5px;display:flex;gap:8px;align-items:center">
        <label>${t('assignee')}
          <select id="retestassignee">
            <option value="">${t('anyTester')}</option>
            ${S.members.filter((m) => m.role === 'tester').map((m) => `
              <option value="${esc(m.id)}">${esc(m.display_name ?? m.email)}</option>`).join('')}
          </select>
        </label>
      </div>` : ''}
      ${(b.availableActions ?? []).some((a) => a.action === 'close') ? `
        <button class="btn" data-action="openclose" data-kind="duplicate" data-id="${esc(b.id)}">
          🔁 ${t('closeDuplicate')} → ${statusLabel('bug', 'closed', b.kind)}
        </button>
        <button class="btn" data-action="openclose" data-kind="rejected" data-id="${esc(b.id)}">
          🚫 ${t('closeRejected')} → ${statusLabel('bug', 'closed', b.kind)}
        </button>` : ''}
      ${(b.availableActions ?? []).length ? '' : `<div class="tag">—</div>`}
      ${closePanel()}

      ${['retest'].includes(b.status) && ['tester', 'admin'].includes(myRole()) ? `
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <input id="retestnote" placeholder="${t('noteL')} (${t('writVi')})"
                 style="flex:1;min-width:220px">
          <button class="btn pri" data-action="retest" data-id="${esc(b.id)}" data-result="pass">✅ ${esc(moveLabel('retest_pass', b.kind))}</button>
          <button class="btn" data-action="retest" data-id="${esc(b.id)}" data-result="fail">❌ ${esc(moveLabel('retest_fail', b.kind))}</button>
        </div>` : ''}

      <div style="margin-top:12px;display:flex;gap:8px;align-items:flex-end">
        <textarea id="commentnote" rows="3" placeholder="${t('addNote')}"
                  style="flex:1;resize:vertical">${esc(S.commentDraft ?? '')}</textarea>
        <button class="btn" data-action="comment" data-id="${esc(b.id)}">${t('addNote')}</button>
      </div>
      <div style="margin-top:8px;display:flex;gap:8px;align-items:center">
        <label style="margin:0">${t('attachFiles')}</label>
        <input id="commentfiles" type="file" accept="${FILE_ACCEPT}" multiple>
      </div>
      <div class="hint" style="margin:4px 0 0">${t('commentHint')}</div>

      ${canEditBug() || myRole() === 'admin' ? `
      <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line,#e2e8f0);display:flex;gap:8px;flex-wrap:wrap">
        ${canEditBug()
          ? `<span class="mini" data-action="editbug">✎ ${t('editBug')}</span>` : ''}
        ${myRole() === 'admin'
          ? `<span class="mini bad" data-action="removebug" data-id="${esc(b.id)}">🗑 ${t('remove')}</span>` : ''}
      </div>` : ''}

      ${asking ? '' : questionsPanel(b)}
      ${watchersPanel(b)}
    </div>
  </div>`;
}

/**
 * Questions asked about this bug — usually by the agent working it — and the box
 * to answer them.
 *
 * Deliberately not role-gated: the tester who filed the report is usually the
 * only person who can settle a question, and whoever is fixing the bug may need
 * to answer one too. An answered question stays on the page, because the answer
 * is worth as much to the next reader as the report is.
 *
 * While one is waiting for the reader the panel is `promoted` to the top of the page.
 * At the foot of the actions it sat below the prompt, the timeline and the retest
 * buttons, so the person being asked could press "verified" without ever reaching it.
 * Everyone else — the asker included — finds it where it always was.
 */
function questionsPanel(b, { promoted = false } = {}) {
  const list = b.questions?.questions ?? [];
  if (!list.length) return '';
  const frame = promoted
    ? 'class="card ask" style="margin-top:14px"'
    : 'style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line,#e2e8f0)"';
  return `
    <div ${frame}>
      <label>${t('qPanel')}</label>
      ${list.map((q) => (q.open ? `
        <div class="card" style="padding:9px 11px;margin:6px 0">
          <div style="font-size:13px"> ${esc(q.body)}</div>
          <div class="hint" style="margin:4px 0 6px">
            ${esc(q.askedBy ?? '')} · ${fmt(q.askedAt)} · ${t('qOpen')}</div>
          <textarea id="answer-${esc(q.id)}" rows="2" placeholder="${t('qAnswerPlaceholder')}"
                    style="width:100%">${esc(S.answerDrafts?.[q.id] ?? '')}</textarea>
          <div style="display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap">
            <input id="answerfiles-${esc(q.id)}" type="file" multiple accept="${FILE_ACCEPT}">
            <span class="hint" style="margin:0">${t('attachFiles')}</span>
            <button class="btn"
                    data-action="answerquestion" data-id="${esc(b.id)}" data-qid="${esc(q.id)}"
                    >${t('qAnswer')}</button>
          </div>
        </div>` : `
        <div class="tag" style="margin:4px 0;white-space:normal">
          ✓ ${esc(q.answer?.text ?? '')}${q.answer?.by ? ` — ${esc(q.answer.by)}` : ''}
        </div>`)).join('')}
    </div>`;
}

/**
 * Who hears about this bug.
 *
 * A developer lists the addresses that should get the "fixed — please verify"
 * mail — the tester who reported it, or a colleague who is not in the project
 * yet. The server mails exactly this list when the bug enters retest, so the
 * list is the authorization, and only a developer or an admin may edit it.
 */
function watchersPanel(b) {
  if (!['admin', 'developer'].includes(myRole())) return '';
  const watchers = b.watchers ?? [];
  return `
    <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line,#e2e8f0)">
      <label>${t('notifyL')}</label>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 8px">
        ${watchers.length
          ? watchers.map((w) => `<span class="tag" style="display:inline-flex;align-items:center;gap:7px">
              ${esc(w.email)}
              <a href="#" data-action="rmwatcher" data-id="${esc(b.id)}"
                 data-email="${esc(w.email)}" title="${t('remove')}"
                 style="text-decoration:none">✕</a>
            </span>`).join(' ')
          : `<span class="hint">${t('noWatchers')}</span>`}
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <input id="watcheremail" placeholder="tester@…" style="flex:1;min-width:200px"
               value="${esc(S.watcherDraft ?? '')}">
        <button class="btn" data-action="addwatcher" data-id="${esc(b.id)}">${t('addWatcher')}</button>
      </div>
      <div class="hint" style="margin:6px 0 0">${t('notifyHint')}</div>
    </div>`;
}

/** Who may correct a report: whoever filed it, or an admin, and only while it is open. */
function canEditBug() {
  const b = S.bug;
  if (!b || b.status === 'closed') return false;
  return myRole() === 'admin' || b.reporter?.id === S.me?.userId;
}

/**
 * The close panel: a reason is always required, and the developer says WHY the
 * report is being closed — it duplicates another report (naming it, so the
 * timeline and the packet can point at the survivor) or it is rejected.
 * Hidden until the Close button is pressed, so the ordinary action row stays
 * as quiet as it was.
 */
function closePanel() {
  const b = S.bug;
  if (!S.closePanel || !b || b.status === 'closed') return '';
  const others = (S.projectBugs ?? [])
    .filter((x) => x.id !== b.id && x.status !== 'closed');
  const kind = S.closePanel.kind ?? 'duplicate';
  return `
    <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line,#e2e8f0)">
      <label>${t('closeKindL')}</label>
      <select id="close-kind">
        <option value="duplicate"${kind === 'duplicate' ? ' selected' : ''}>🔁 ${t('closeDuplicate')}</option>
        <option value="rejected"${kind === 'rejected' ? ' selected' : ''}>🚫 ${t('closeRejected')}</option>
      </select>
      ${kind === 'duplicate' ? `
        <label>${t('closeRefL')}</label>
        <select id="close-ref">
          <option value="">—</option>
          ${others.map((x) => `<option value="${esc(x.code)}"${S.closePanel.ref === x.code ? ' selected' : ''}>${esc(x.code)} — ${esc(x.title_vi)}</option>`).join('')}
        </select>` : ''}
      <label>${t('reasonL')}</label>
      <textarea id="close-reason" rows="3" style="resize:vertical">${esc(S.closePanel.reason ?? '')}</textarea>
      <div style="margin-top:10px;display:flex;gap:8px">
        <button class="btn pri" data-action="confirmclose" data-id="${esc(b.id)}">${t('closeConfirm')}</button>
        <button class="btn" data-action="cancelclose">${t('cancel')}</button>
      </div>
    </div>`;
}

/**
 * The inline editor for a report.
 *
 * The Vietnamese is what gets translated, so the note says what saving will do: the
 * translation for whichever field changed is regenerated, and the developers stop
 * reading a translation of the sentence that was just corrected.
 */
function editForm() {
  const b = S.bug;
  return `
  <div class="card" style="margin-top:14px">
    <h3 style="margin:0 0 4px;font-size:14px">✎ ${t('editBug')}</h3>
    <p class="rel" style="margin:0 0 8px">${t('editHint')}</p>
    <div class="editform">
      <label for="f-etitle">${t('titleL')}</label>
      <textarea id="f-etitle" rows="2">${esc(b.titleVi)}</textarea>
      <label for="f-ebody">${t('bodyL')}</label>
      <textarea id="f-ebody" rows="6">${esc(b.bodyVi)}</textarea>
      ${myRole() === 'admin' ? `
      <label for="f-ekind">${t('kindL')}</label>
      <select id="f-ekind">
        <option value="bug"${b.kind === 'feature' ? '' : ' selected'}>🐞 ${t('kindBug')}</option>
        <option value="feature"${b.kind === 'feature' ? ' selected' : ''}>✨ ${t('kindFeature')}</option>
      </select>` : ''}
      <label for="f-eseverity">${t('sevL')}</label>
      <select id="f-eseverity">
        ${['high', 'medium', 'low'].map((s) =>
          `<option value="${s}"${s === b.severity ? ' selected' : ''}>${esc(SEV[s][S.lang])}</option>`).join('')}
      </select>
    </div>
    <div class="foot" style="gap:8px">
      <button class="btn pri" data-action="savebug" data-id="${esc(b.id)}">${t('save')}</button>
      <button class="btn" data-action="canceledit">${t('cancel')}</button>
    </div>
  </div>`;
}

function reportForm() {
  const ready = (S.milestones ?? []).filter((m) => m.status === 'ready');
  const draft = S.reportDraft;
  const reportKind = S.pendingBug?.kind ?? draft?.kind ?? S.reportKind;
  const reportFor = S.pendingBug?.milestoneId ?? draft?.milestoneId ?? S.reportFor;
  const severity = draft?.severity ?? 'medium';
  const locked = S.pendingBug ? ' disabled' : '';
  return `
  <div class="wrap">
    <a href="#" class="btn sm" data-action="cancelreport">${t('cancel')}</a>
    <div class="card" style="margin-top:14px;max-width:640px">
      <h2 style="margin:0 0 14px;font-size:16px">🐞 ${t('send')}</h2>
      <label>${t('kindL')}</label>
      <select id="f-kind"${locked}>
        <option value="bug"${reportKind === 'feature' ? '' : ' selected'}>🐞 ${t('kindBug')}</option>
        <option value="feature"${reportKind === 'feature' ? ' selected' : ''}>✨ ${t('kindFeature')}</option>
      </select>
      <label>${t('msL')}</label>
      <select id="f-ms"${locked}>${ready.map((m) => `<option value="${esc(m.id)}"${m.id === reportFor ? ' selected' : ''}>${esc(m.code)} — ${esc(titleFor(m))}</option>`).join('')}</select>
      <label>${t('sevL')}</label>
      <select id="f-sev">
        ${['high', 'medium', 'low'].map((value) =>
          `<option value="${value}"${severity === value ? ' selected' : ''}>${esc(SEV[value][S.lang])}</option>`).join('')}
      </select>
      <label>${t('titleL')}</label>
      <input id="f-title" value="${esc(draft?.titleVi ?? '')}" placeholder="Số lượng thùng không khớp">
      <label>${t('bodyL')}</label>
      <textarea id="f-body" rows="5" placeholder="Thùng thứ 3 chỉ có 47 cái, bảng đóng gói ghi 50 cái.">${esc(draft?.bodyVi ?? '')}</textarea>
      <label>${t('attachL')}</label>
      <input id="f-files" type="file" accept="image/*" multiple>
      <div style="margin-top:16px;display:flex;gap:8px">
        <button class="btn pri" data-action="submitreport" data-ms="${esc(S.reportFor)}">${t('send')}</button>
        <button class="btn" data-action="cancelreport">${t('cancel')}</button>
      </div>
    </div>
  </div>`;
}

/**
 * The create-project form.
 *
 * Shared by the first-run screen and the sidebar's "New project", so the two cannot
 * drift — and so that having one project does not remove the ability to add another.
 * (It did: this form lived only inside the first-run screen, which renders only when
 * you have no projects at all.)
 */
function createProjectForm() {
  return `
    <label>${t('nameL')}</label>
    <input id="f-pname" placeholder="Packing List Automation">
    <label>${t('envL')}</label>
    <select id="f-penv">
      <option value="staging" selected>staging</option>
      <option value="production">production</option>
    </select>
    <div style="margin-top:14px">
      <button class="btn" data-action="createproject">${t('create')}</button>
      ${S.creatingProject ? `<button class="btn" data-action="cancelproject">${t('cancel')}</button>` : ''}
    </div>`;
}

/**
 * The screen a signed-in user sees before any project exists.
 *
 * A site admin gets a working create form: the API has always allowed
 * POST /api/projects for them, but the screen offered no way to do it, so a fresh
 * install was a dead end whose own sentence promised a capability it did not
 * provide. Everyone else is told what to wait for.
 */
function firstRun() {
  const me = S.me;
  return `
      <main style="margin:auto;padding:60px">
        ${S.notice ? `<div class="toast ${S.notice.kind}">${esc(S.notice.text)}</div>` : ''}
        <div class="card" style="max-width:520px;margin:auto">
          <h2 style="margin-top:0">${t('projects')}</h2>
          ${me.isSiteAdmin ? `
            <p class="rel">${t('noProjects')}</p>
            ${createProjectForm()}
          ` : `
            <p>${t('noMembership').replace('{email}', () => esc(me.email))}</p>
            <p class="rel">${t('inviteHint')}</p>
          `}
          <div style="margin-top:16px">
            <button class="btn" data-action="signout">${t('signOut')}</button>
          </div>
          <!-- The switcher belongs here too: this screen renders before any sidebar,
               so without it a first-run operator cannot change the language at all. -->
          <div class="langbox" style="margin-top:18px;border-top:1px solid var(--border);padding-top:14px">
            <h4>${t('lang')}</h4>
            <div class="langrow">
              ${LANGS.map((l) => `<div class="lang ${l === S.lang ? 'on' : ''}" data-action="lang" data-lang="${l}">${langName(l)}</div>`).join('')}
            </div>
          </div>
        </div>
      </main>`;
}

function render() {
  const app = document.getElementById('app');

  // A signed-in user with no project gets the first-run screen — through here, not
  // painted once by boot(). Otherwise any later render (changing the language, say)
  // replaced it with a shell containing no project, losing the create form.
  if (!S.me?.projects.length) {
    app.innerHTML = firstRun();
    return;
  }

  const body = S.creatingProject ? `
    <div class="card" style="max-width:560px">
      <h2 style="margin:0 0 12px;font-size:15px">＋ ${t('create')}</h2>
      ${createProjectForm()}
    </div>`
    : S.bug ? bugDetail()
    : S.reporting ? reportForm()
    : S.view === 'milestones' ? questionsHint() + milestoneCards()
    : S.view === 'team' ? teamPanel()
    : S.view === 'agent' ? agentPanel()
    : bugsView();

  app.innerHTML = sidebar() + `
    <main>
      ${topbar()}
      ${S.notice ? `<div class="toast ${S.notice.kind}">${esc(S.notice.text)}</div>` : ''}
      <div class="wrap">${body}</div>
    </main>` + (S.pdfPreview ? pdfOverlay() : '');

  // A re-render on every keystroke of the list search would otherwise drop the
  // caret mid-word, which is unusable. Whoever asked for the re-render says
  // where the caret belongs.
  if (S.keepFocus) {
    const el = document.getElementById(S.keepFocus);
    if (el) {
      el.focus();
      const v = el.value; el.value = ''; el.value = v;
    }
    S.keepFocus = null;
  }
}

// ───────────────────────── actions ─────────────────────────

function syncReportDraft(event) {
  if (!S.reporting || !['f-ms', 'f-kind', 'f-sev', 'f-title', 'f-body'].includes(event.target.id)) return;
  const value = (id) => document.getElementById(id)?.value ?? '';
  S.reportDraft = {
    milestoneId: value('f-ms'), kind: value('f-kind') || 'bug',
    severity: value('f-sev'), titleVi: value('f-title'), bodyVi: value('f-body')
  };
  saveReportDraft();
}

/**
 * A half-written report survives a page refresh, not just a re-render: a long
 * defect description typed over ten minutes should not hinge on the tab staying
 * open. sessionStorage scopes it to this tab and drops it when the tab closes.
 */
function saveReportDraft() {
  try {
    if (S.reportDraft) sessionStorage.setItem('rgm.reportDraft', JSON.stringify(S.reportDraft));
    else sessionStorage.removeItem('rgm.reportDraft');
  } catch { /* private mode or quota — the draft simply stops surviving refreshes */ }
}

function restoreReportDraft() {
  try {
    const raw = sessionStorage.getItem('rgm.reportDraft');
    const draft = raw ? JSON.parse(raw) : null;
    if (draft && typeof draft === 'object') S.reportDraft = draft;
  } catch { /* a corrupt draft is no draft */ }
}

document.getElementById('app').addEventListener('input', syncReportDraft);
document.getElementById('app').addEventListener('change', syncReportDraft);

/**
 * The close panel re-renders on every state change, so its current choices live
 * in S rather than in the DOM: an input event copies them back before the next
 * render can discard them. Selects fire `input` in every browser we support, so
 * one listener covers the kind, the reference and both textareas.
 */
document.getElementById('app').addEventListener('input', (event) => {
  if (event.target.id === 'bugsearch') {
    S.bugQuery = event.target.value; S.keepFocus = 'bugsearch';
    render();
    return;
  }
  if (event.target.id === 'commentnote') S.commentDraft = event.target.value;
  if (event.target.id === 'watcheremail') S.watcherDraft = event.target.value;
  if (event.target.id === 'tokenname') S.tokenDraft = event.target.value;
  // An answer being typed survives a re-render (a poll can arrive mid-sentence).
  if (event.target.id?.startsWith('answer-')) {
    S.answerDrafts[event.target.id.slice('answer-'.length)] = event.target.value;
  }
  if (!S.closePanel) return;
  if (event.target.id === 'close-kind') {
    S.closePanel = { ...S.closePanel, kind: event.target.value, ref: '' };
    render();
  } else if (event.target.id === 'close-ref') {
    S.closePanel = { ...S.closePanel, ref: event.target.value };
  } else if (event.target.id === 'close-reason') {
    S.closePanel = { ...S.closePanel, reason: event.target.value };
  }
});

/** Ctrl+Enter sends the multi-line comment, from inside the textarea. */
document.getElementById('app').addEventListener('keydown', (event) => {
  if (event.target.id !== 'commentnote') return;
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    document.querySelector('[data-action="comment"]')?.click();
  }
});

/** Escape closes the full-window PDF, the way every reader does. */
document.getElementById('app').addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !S.pdfPreview) return;
  event.preventDefault();
  S.pdfPreview = null;
  render();
});

document.getElementById('app').addEventListener('click', async (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  event.preventDefault();
  if (S.busy && !['project', 'view', 'questionsforyou', 'cancelreport', 'newproject']
    .includes(action)) return;

  try {
    switch (action) {
      // ── revealing the forms that used to be unreachable ──
      case 'newproject':
        S.reporting = false;
        abandonPendingReport();
        S.creatingProject = true;
        render();
        break;
      case 'cancelproject':
        S.creatingProject = false;
        render();
        break;
      case 'showaddms':
        S.addingMilestone = true;
        render();
        break;
      case 'canceladdms':
        S.addingMilestone = false;
        render();
        break;
      case 'mstransition': {
        // `reset` needs a reason, and the server records it. A prompt answered with
        // nothing means the move was abandoned, so nothing is sent.
        const needsReason = el.dataset.reason === '1';
        const reason = needsReason ? (window.prompt(t('reasonL')) ?? '').trim() : undefined;
        if (needsReason && !reason) break;
        try {
          await api('POST', `/api/milestones/${el.dataset.id}/status`,
            { action: el.dataset.move, reason });
          notice(t('saved'));
          await refresh();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      // ── editing and removing ──
      // Each of these does the thing and then reloads, so what is on screen is what
      // the server now holds rather than what was hoped for.
      case 'renameproject': {
        const name = (window.prompt(t('renameProject')) ?? '').trim();
        if (!name) break;
        try {
          await api('PATCH', `/api/projects/${S.projectId}`, { name });
          notice(t('renamed'));
          await boot();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'removeproject': {
        if (!window.confirm(t('confirmRemoveProject'))) break;
        try {
          await api('DELETE', `/api/projects/${S.projectId}`);
          S.projectId = null; S.bug = null;
          S.reporting = false; abandonPendingReport();
          notice(t('removed'));
          await boot();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'renamemilestone': {
        const current = S.milestones.find((m) => m.id === el.dataset.id);
        const titleEn = (window.prompt(t('msTitleL'), current?.title_en ?? '') ?? '').trim();
        if (!titleEn) break;
        try {
          await api('PATCH', `/api/milestones/${el.dataset.id}`, { titleEn });
          notice(t('renamed'));
          await refresh();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'removemilestone': {
        if (!window.confirm(t('confirmRemoveMilestone'))) break;
        try {
          await api('DELETE', `/api/milestones/${el.dataset.id}`);
          notice(t('removed'));
          await refresh();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'restoremilestone': {
        try {
          await api('POST', `/api/milestones/${el.dataset.id}/restore`, {});
          notice(t('restored'));
          await refresh();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'editbug':
        S.editing = true;
        render();
        break;
      case 'canceledit':
        S.editing = false;
        render();
        break;
      case 'savebug': {
        const titleVi = document.getElementById('f-etitle').value.trim();
        const bodyVi = document.getElementById('f-ebody').value.trim();
        const severity = document.getElementById('f-eseverity').value;
        if (!titleVi || !bodyVi) {
          notice(t('needBugText'), 'bad');
          break;
        }
        try {
          const patch = { titleVi, bodyVi, severity };
          // Only an admin is shown the kind select, and only an admin may send it —
          // the server refuses it from anyone else whatever the browser sends.
          const kindEl = document.getElementById('f-ekind');
          const picked = kindEl?.value;
          const kindChanged = !!picked && picked !== S.bug?.kind;
          // Only a kind that was actually chosen is sent: a form without the select
          // (anyone but an admin) must not put an empty `kind` on the request, where
          // the server would refuse the whole edit.
          if (kindChanged) patch.kind = picked;

          const saved = await api('PATCH', `/api/bugs/${el.dataset.id}`, patch);
          S.editing = false;
          // The code changes with the kind (BUG-7 → REQ-7); say which one it is now,
          // because a tester quoting the old code in a chat will not find it.
          notice(kindChanged && saved?.code ? `${t('saved')} — ${saved.code}` : t('saved'));
          await refresh();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'removebug': {
        if (!window.confirm(t('confirmRemoveBug'))) break;
        try {
          await api('DELETE', `/api/bugs/${el.dataset.id}`);
          S.bug = null; S.editing = false;
          notice(t('removed'));
          await refresh();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'restorebug': {
        try {
          await api('POST', `/api/bugs/${el.dataset.id}/restore`, {});
          notice(t('restored'));
          await refresh();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'setrole': {
        try {
          await api('PATCH', `/api/projects/${S.projectId}/members/${el.dataset.id}`,
            { role: el.dataset.role });
          notice(t('saved'));
          await refresh();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'removemember': {
        if (!window.confirm(t('confirmRemoveMember'))) break;
        try {
          await api('DELETE', `/api/projects/${S.projectId}/members/${el.dataset.id}`);
          notice(t('removed'));
          await refresh();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'project':
        S.projectId = el.dataset.id; S.bug = null; S.prompt = null; S.closePanel = null;
        S.commentDraft = null; S.watcherDraft = null; S.answerDrafts = {};
        // A filter written for one project's bug flood must not silence another
        // project's list on arrival.
        S.bugQuery = ''; S.bugStatus = 'all';
        // Leaving the report screen abandons any half-uploaded report (IR-036):
        // the next Send is a fresh one, not a silent edit of the old bug.
        S.reporting = false; abandonPendingReport();
        await refresh();
        break;
      case 'view':
      case 'questionsforyou':
        // The hint on the milestones screen is the bug list, already narrowed to the
        // reports waiting for this reader.
        S.view = action === 'questionsforyou' ? 'bugs' : el.dataset.view;
        if (action === 'questionsforyou') { S.bugStatus = 'forYou'; S.bugQuery = ''; }
        S.bug = null; S.reporting = false; S.closePanel = null;
        S.commentDraft = null; S.watcherDraft = null; S.answerDrafts = {};
        // A minted plaintext token does not survive leaving the screen it was
        // shown on: the one-time reveal is the whole of its visibility.
        S.newToken = null;
        abandonPendingReport();
        await refresh();
        break;
      case 'bugfilter':
        S.bugStatus = el.dataset.status;
        render();
        break;
      case 'retrytr':
        await retryTranslationAction(S.bug.id, { field: el.dataset.field });
        break;
      case 'retrynote':
        await retryTranslationAction(S.bug.id, { eventId: el.dataset.id });
        break;
      case 'minttoken':
        await mintToken();
        break;
      case 'revoketoken':
        await revokeToken(el.dataset.id);
        break;
      case 'copytoken':
        await copyToken();
        break;
      case 'lang':
        S.lang = el.dataset.lang;
        rememberLang(S.lang);
        render();
        break;
      case 'signout':
        await api('POST', '/api/auth/logout');
        location.replace('/login');
        break;
      case 'createproject': {
        // The first thing a new install needs. Failures are surfaced rather than
        // swallowed, because there is nothing else on this screen to try.
        const name = document.getElementById('f-pname').value.trim();
        const env = document.getElementById('f-penv').value;
        if (!name) {
          notice(t('needName'), 'bad');
          break;
        }
        try {
          const created = await api('POST', '/api/projects', { name, env });
          S.notice = null;
          S.creatingProject = false;
          // Adding a second project: stay where you are and switch to it, rather than
          // dropping the operator back into whatever they were looking at.
          if (S.me?.projects.length && created?.id) {
            S.projectId = created.id;
            S.reporting = false;
            abandonPendingReport();
          }
          await boot();
        } catch (err) {
          console.error(err);
          notice(String(err.message || 'Could not create the project.'), 'bad');
        }
        break;
      }
      case 'addmilestone': {
        const code = document.getElementById('f-mscode').value.trim();
        const titleEn = document.getElementById('f-mstitle').value.trim();
        if (!code || !titleEn) {
          notice(t('needMs'), 'bad');
          break;
        }
        try {
          await api('POST', `/api/projects/${S.projectId}/milestones`, { code, titleEn });
          S.addingMilestone = false;
          notice(t('saved'));
          await refresh();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'invite': {
        const people = document.getElementById('f-mpeople').value.trim();
        const role = document.getElementById('f-mrole').value;
        if (!people) { notice(t('peopleL'), 'bad'); break; }
        try {
          // Applied immediately: no invite token to deliver and no mailer to deliver
          // it with. Whoever is named can sign in with that address straight away.
          // The server parses the paste and adds each address on its own, so one bad
          // line does not cost the rest — and it says which ones it skipped.
          const out = await api('POST', `/api/projects/${S.projectId}/members`,
            { people, role });
          const skipped = out.skipped ?? [];
          notice(`${(out.added ?? []).length} ${t('addedCount')}`
            + (skipped.length
              ? ` · ${skipped.length} ${t('skippedL')}: ${skipped.map((s) => s.email).join(', ')}`
              : ''));
          await refresh();
        } catch (err) { console.error(err); notice(String(err.message), 'bad'); }
        break;
      }
      case 'previewpdf': {
        const found = (S.bug?.attachments ?? []).find((a) => a.id === el.dataset.id);
        if (!found) { window.open(`/api/attachments/${el.dataset.id}?preview=1`, '_blank'); break; }
        S.pdfPreview = found;
        render();
        break;
      }
      case 'closepdf':
        S.pdfPreview = null;
        render();
        break;
      case 'openbug':
        S.commentDraft = null; S.closePanel = null; S.watcherDraft = null;
        S.answerDrafts = {};
        await openBug(el.dataset.id);
        break;
      case 'closebug':
        S.bug = null; S.prompt = null; S.closePanel = null; S.commentDraft = null;
        S.watcherDraft = null; S.answerDrafts = {};
        await refresh();
        break;
      case 'report':
      case 'cancelreport':
        abandonPendingReport();
        if (action === 'report') {
          // Walking away from the form no longer costs the text: the saved
          // draft comes back until it is sent or deliberately cancelled.
          restoreReportDraft();
        } else {
          try { sessionStorage.removeItem('rgm.reportDraft'); } catch {}
        }
        S.bug = null; S.reporting = action === 'report';
        S.reportFor = action === 'report' ? el.dataset.ms : null;
        // The button you pressed decides; the form lets you change your mind.
        S.reportKind = action === 'report' ? (el.dataset.kind ?? 'bug') : 'bug';
        // Cancelling abandons any half-uploaded report: the next Send is a fresh
        // one, not an edit of the bug whose screenshots failed to land (IR-036).
        if (action === 'report') await loadMilestones();
        render();
        break;
      case 'submitreport':
        await submitReport();
        break;
      case 'transition':
        await transition(el.dataset.id, el.dataset.move, el.dataset.reason === '1');
        break;
      case 'openclose':
        S.closePanel = { kind: el.dataset.kind === 'rejected' ? 'rejected' : 'duplicate',
                         ref: '', reason: '' };
        render();
        break;
      case 'cancelclose':
        S.closePanel = null;
        render();
        break;
      case 'confirmclose':
        await confirmClose(el.dataset.id);
        break;
      case 'addwatcher':
        await addWatcher(el.dataset.id);
        break;
      case 'answerquestion':
        await answerQuestion(el.dataset.id, el.dataset.qid);
        break;
      case 'rmwatcher':
        await removeWatcher(el.dataset.id, el.dataset.email);
        break;
      case 'retest':
        await retest(el.dataset.id, el.dataset.result);
        break;
      case 'comment':
        await comment(el.dataset.id);
        break;
      case 'removecomment':
        await removeComment(S.bug.id, el.dataset.id);
        break;
      case 'copy':
        await copyPrompt();
        break;
      case 'packet':
        await downloadPacket(el.dataset.id);
        break;
    }
  } catch (err) {
    // Logged as well as shown: a notice vanishes after four seconds, and a silently
    // swallowed error is the hardest kind to diagnose — including in tests.
    console.error(err);
    notice(String(err.message), 'bad');
  }
});

async function submitReport() {
  let milestoneId = document.getElementById('f-ms').value;
  let kind = document.getElementById('f-kind')?.value ?? 'bug';
  const severity = document.getElementById('f-sev').value;
  const titleVi = document.getElementById('f-title').value.trim();
  const bodyVi = document.getElementById('f-body').value.trim();
  const files = [...document.getElementById('f-files').files];

  const restoreDraft = () => {
    for (const [id, value] of [['f-ms', milestoneId], ['f-kind', kind],
                               ['f-sev', severity], ['f-title', titleVi], ['f-body', bodyVi]]) {
      const fieldEl = document.getElementById(id);
      if (fieldEl) fieldEl.value = value;
    }
  };

  // A navigation invalidates the report session. This defensive check also prevents
  // a stale async completion from ever being reused if one somehow survived a render.
  if (S.pendingBug && (S.pendingBug.projectId !== S.projectId
                       || S.pendingBug.session !== S.reportSession)) {
    abandonPendingReport();
  }

  const rememberDraft = () => {
    S.reportDraft = { milestoneId, kind, severity, titleVi, bodyVi };
  };
  rememberDraft();

  if (!titleVi || !bodyVi) {
    notice(t('needBugText'), 'bad');
    restoreDraft();
    return;
  }

  const pending = S.pendingBug;
  if (pending && (pending.milestoneId !== milestoneId || pending.kind !== kind)) {
    milestoneId = pending.milestoneId;
    kind = pending.kind;
    rememberDraft();
    notice(t('finishPendingReport'), 'bad');
    restoreDraft();
    return;
  }

  const projectId = S.projectId;
  const session = S.reportSession;
  const active = () => S.reporting && S.projectId === projectId && S.reportSession === session;
  const occurrences = new Map();
  const selectedFiles = files.map((file) => ({
    file,
    identity: uploadIdentity(file, occurrences),
    name: file.name,
    size: file.size,
    type: file.type,
    lastModified: file.lastModified ?? 0
  }));
  S.busy = true;

  try {
    let bug = S.pendingBug;
    if (bug) {
      // Only fields the tester changed after filing are PATCHed. Unchanged values are
      // never sent back, so a concurrent edit to another field is not overwritten.
      const changes = {};
      if (titleVi !== bug.draft.titleVi) changes.titleVi = titleVi;
      if (bodyVi !== bug.draft.bodyVi) changes.bodyVi = bodyVi;
      if (severity !== bug.draft.severity) changes.severity = severity;
      if (Object.keys(changes).length) {
        await api('PATCH', `/api/bugs/${bug.id}`, changes);
        if (!active()) return;
        bug.draft = { titleVi, bodyVi, severity };
      }
    } else {
      const created = await api('POST', `/api/projects/${projectId}/bugs`,
        { milestoneId, severity, titleVi, bodyVi, kind });
      if (!active()) return;
      bug = {
        ...created, projectId, milestoneId, kind, session,
        draft: { titleVi, bodyVi, severity }
      };
      S.pendingBug = bug;
      S.pendingUploads = selectedFiles.map(({ file: _file, ...slot }) => ({ ...slot, done: false }));
    }

    // Two-phase upload: issue an app-local capability, PUT the bytes, then complete.
    // Slots preserve completed uploads and keep duplicate-file occurrence numbers stable.
    const usedSlots = new Set();
    for (const selected of selectedFiles) {
      if (!active()) return;
      const { file } = selected;
      let slot = S.pendingUploads.find((candidate) =>
        candidate.identity === selected.identity && !usedSlots.has(candidate));
      if (!slot) {
        // A changed file with the same name replaces an unfinished slot rather than
        // colliding with a completed upload merely because its name stayed the same.
        slot = S.pendingUploads.find((candidate) =>
          !candidate.done && candidate.name === selected.name && !usedSlots.has(candidate));
        if (slot) Object.assign(slot, selected, { file: undefined });
        else {
          const { file: _file, ...newSlot } = selected;
          slot = { ...newSlot, done: false };
          S.pendingUploads.push(slot);
        }
      }
      usedSlots.add(slot);
      if (slot.done) continue;
      const signed = await api('POST', `/api/bugs/${bug.id}/attachments/presign`,
        { contentType: file.type || 'image/png', byteSize: file.size });
      if (!active()) return;

      const put = await fetch(signed.uploadUrl, {
        method: 'PUT',
        body: file,
        // The signed headers must be sent verbatim, or the signature will not match.
        headers: signed.uploadHeaders ?? { 'content-type': file.type || 'image/png' }
      });
      if (!active()) return;
      if (!put.ok) throw new Error(`upload failed for ${file.name}`);

      await api('POST', `/api/bugs/${bug.id}/attachments/complete`, {
        storageKey: signed.storageKey,
        uploadToken: signed.uploadToken ?? undefined,
        filename: file.name,
        contentType: file.type || 'image/png'
      });
      if (!active()) return;
      slot.done = true;
    }

    if (S.pendingUploads.some((slot) => !slot.done)) {
      throw new Error(t('reattachPendingFiles'));
    }
    if (!active()) return;
    S.pendingBug = null;
    S.pendingUploads = null;
    S.reportDraft = null;
    saveReportDraft(); // sent — the saved draft is spent
    S.reporting = false;
    // A new report has no question on it, so a list still narrowed to the questions
    // would say "saved" and not show it.
    S.view = 'bugs';
    if (S.bugStatus === 'forYou') S.bugStatus = 'all';
    notice(`${bug.code} ${t('saved')} · ${files.length} 📷`);
    await refresh();
  } catch (err) {
    if (!active()) return;
    // The report remains filed and retryable. notice() rebuilds the form, so text
    // values are restored; browsers intentionally do not allow restoring file inputs.
    console.error(err);
    notice(`${err.message} — ${S.pendingBug?.code ?? t('send')}`, 'bad');
    restoreDraft();
  } finally { S.busy = false; }
}

async function transition(id, action, needsReason) {
  let reason;
  if (needsReason) {
    reason = prompt(`${t('reasonL')} (${action.replace(/_/g, ' ')}):`);
    if (!reason) return;
  }
  S.busy = true;
  try {
    // Only the hand-back into verification carries an assignee; the picker is
    // optional, and leaving it on "any tester" sends nothing extra.
    const assigneeId = action === 'request_retest'
      ? (document.getElementById('retestassignee')?.value || undefined)
      : undefined;
    const res = await api('POST', `/api/bugs/${id}/status`,
      { action, reason, ...(assigneeId ? { assigneeId } : {}) });
    // "Mark as fixed" queues the notices that bring the tester back, so the answer
    // says who heard about it — a silent zero once meant a fix nobody came to check.
    const notified = action === 'request_retest' ? res?.json?.notified : null;
    notice(notified?.recipients
      ? t('notifiedN').replace('{n}', notified.recipients)
      : t('saved'), notified && !notified.recipients ? 'bad' : undefined);
    await openBug(id);
    await loadProjects();
  } finally { S.busy = false; }
}

/**
 * Re-queue a translation that failed, in the language the reader is viewing.
 *
 * The queue drains in the background and this app does not poll, so one guarded
 * delayed re-read follows the retry — otherwise the honest answer "put back in
 * the queue" would show as a permanent "Translating…".
 */
function retryTranslationAction(bugId, { field = null, eventId = null } = {}) {
  S.busy = true;
  const path = eventId
    ? `/api/bugs/${bugId}/events/${eventId}/translations/${S.lang}/retry`
    : `/api/bugs/${bugId}/translations/${S.lang}/retry`;
  return api('POST', path, eventId ? undefined : { field })
    .then(() => { notice(t('retried')); return openBug(bugId); })
    .then(() => new Promise((r) => setTimeout(r, 2500)))
    .then(() => { if (S.bug?.id === bugId) return openBug(bugId).catch(() => {}); })
    .catch((err) => notice(String(err.message), 'bad'))
    .finally(() => { S.busy = false; });
}

async function confirmClose(id) {
  const kind = document.getElementById('close-kind')?.value;
  const ref = document.getElementById('close-ref')?.value ?? '';
  const reason = document.getElementById('close-reason')?.value.trim();
  if (kind === 'duplicate' && !ref) return notice(t('needCloseRef'), 'bad');
  if (!reason) return notice(t('needReason'), 'bad');
  S.busy = true;
  try {
    await api('POST', `/api/bugs/${id}/status`,
      { action: 'close', reason, closeKind: kind,
        closeRefCode: kind === 'duplicate' ? ref : undefined });
    S.closePanel = null;
    notice(t('saved'));
    await openBug(id);
    await loadProjects();
  } finally { S.busy = false; }
}

/** Answer a question asked about this bug — whoever asked is waiting on it. */
async function answerQuestion(bugId, questionId) {
  const box = document.getElementById(`answer-${questionId}`);
  const answer = (box?.value ?? '').trim();
  if (!answer) { notice(t('answerMissing'), 'bad'); return; }
  S.busy = true;
  try {
    // The file goes up first, so the answer and the file the question asked for are
    // one record rather than two things the reader has to connect themselves.
    const attachmentIds = await uploadPickedFiles(bugId, `answerfiles-${questionId}`);
    await api('POST', `/api/bugs/${bugId}/questions/${questionId}/answer`,
      attachmentIds.length ? { answer, attachmentIds } : { answer });
    delete S.answerDrafts[questionId];
    notice(t('saved'));
    await openBug(bugId);
  } finally { S.busy = false; }
}

async function mintToken() {
  const name = (document.getElementById('tokenname')?.value ?? '').trim();
  if (!name) return notice(t('needTokenName'), 'bad');
  const scopes = ['bug:read',
    ...(document.getElementById('sc-write')?.checked ? ['bug:write'] : []),
    ...(document.getElementById('sc-admin')?.checked ? ['admin'] : [])];
  S.busy = true;
  try {
    const created = await api('POST', '/api/tokens', { name, scopes });
    // The plaintext exists only in this response and in this in-memory field;
    // navigation drops it, exactly as the server forgets it.
    S.newToken = { token: created.token, name: created.name };
    S.tokenDraft = null;
    notice(t('saved'));
    await loadTokens();
  } catch (err) {
    notice(String(err.message), 'bad');
  } finally { S.busy = false; render(); }
}

async function revokeToken(id) {
  S.busy = true;
  try {
    await api('DELETE', `/api/tokens/${id}`);
    notice(t('saved'));
    await loadTokens();
  } finally { S.busy = false; render(); }
}

async function copyToken() {
  try {
    await navigator.clipboard.writeText(S.newToken?.token ?? '');
    notice(t('agentCopied'));
  } catch {
    document.getElementById('newtoken')?.select();
  }
}

async function addWatcher(id) {
  const email = (document.getElementById('watcheremail')?.value ?? '').trim();
  // The same shape check the server applies, so a typo is answered here rather
  // than by a round trip that also loses what was typed.
  if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email)) return notice(t('needEmail'), 'bad');
  S.busy = true;
  try {
    await api('POST', `/api/bugs/${id}/watchers`, { email });
    S.watcherDraft = null;
    notice(t('saved'));
    await openBug(id);
  } finally { S.busy = false; }
}

async function removeWatcher(id, email) {
  S.busy = true;
  try {
    await api('DELETE', `/api/bugs/${id}/watchers/${encodeURIComponent(email)}`);
    notice(t('saved'));
    await openBug(id);
  } finally { S.busy = false; }
}

async function retest(id, result) {
  const note = document.getElementById('retestnote')?.value.trim() || undefined;
  S.busy = true;
  try {
    // expectedAttempt carries the caller's view so a stale tab cannot close a
    // newer cycle — the server rejects the mismatch.
    await api('POST', `/api/bugs/${id}/retest`,
      { result, note, expectedAttempt: S.bug.retestAttempt });
    notice(t('saved'));
    await openBug(id);
    await loadProjects();
  } finally { S.busy = false; }
}

/**
 * Upload the files picked in one input and return their attachment ids.
 *
 * The same three steps the report form uses (presign → PUT → complete), run BEFORE
 * the reply that names them is posted: a reply referencing an upload that never
 * landed would show a broken link to whoever reads it next.
 *
 * The type travels with the file: an .xlsx is not an image, and the app-local
 * capability upload stores what it is told the file is.
 */
async function uploadPickedFiles(bugId, inputId) {
  const files = [...(document.getElementById(inputId)?.files ?? [])];
  const ids = [];
  for (const file of files) {
    const type = file.type || 'application/octet-stream';
    const signed = await api('POST', `/api/bugs/${bugId}/attachments/presign`,
      { contentType: type, byteSize: file.size });
    const put = await fetch(signed.uploadUrl, {
      method: 'PUT',
      body: file,
      // The signed headers must be sent verbatim, or the signature will not match.
      headers: signed.uploadHeaders ?? { 'content-type': type }
    });
    if (!put.ok) throw new Error(`upload failed for ${file.name}`);
    const done = await api('POST', `/api/bugs/${bugId}/attachments/complete`, {
      storageKey: signed.storageKey,
      uploadToken: signed.uploadToken ?? undefined,
      filename: file.name,
      contentType: type
    });
    ids.push(done.id);
  }
  return ids;
}

async function comment(id) {
  const note = document.getElementById('commentnote')?.value.trim();
  if (!note) return;
  S.busy = true;
  try {
    const attachmentIds = await uploadPickedFiles(id, 'commentfiles');
    await api('POST', `/api/bugs/${id}/comments`,
      attachmentIds.length ? { note, attachmentIds } : { note });
    S.commentDraft = null;
    notice(t('saved'));
    await openBug(id);
  } finally { S.busy = false; }
}

/**
 * Take back a comment nobody has answered yet.
 *
 * The server decides whether this is allowed — the author, or a project admin, and
 * only while no one has replied — and its refusal names who answered it, so a "no"
 * here explains itself instead of just being a no. The button only renders for the
 * comments it would accept (see canRemove in timelineFor).
 */
async function removeComment(bugId, eventId) {
  if (!window.confirm(t('confirmRemoveComment'))) return;
  S.busy = true;
  try {
    await api('DELETE', `/api/bugs/${bugId}/comments/${eventId}`);
    notice(t('commentRemoved'));
    await openBug(bugId);
  } finally { S.busy = false; }
}

/**
 * Put `text` on the clipboard, and answer whether it really went.
 *
 * `navigator.clipboard` exists only in a secure context, and this app is served
 * over plain HTTP on a LAN address (http://192.168.x.x:3000), which is not one —
 * so the one API the button used was missing precisely where the app runs, and
 * every copy reported a failure. When it is absent (or refuses), fall back to a
 * hidden textarea plus execCommand('copy'), which still works on an insecure
 * origin. The caller is told the truth either way.
 */
async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
  }
  const box = document.createElement('textarea');
  box.value = text;
  box.setAttribute('readonly', '');
  box.style.position = 'fixed';
  box.style.top = '-1000px';
  box.style.opacity = '0';
  document.body.appendChild(box);
  box.select();
  box.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  box.remove();
  return ok;
}

async function copyPrompt() {
  const text = S.prompt ?? '';
  if (!text) return;
  if (await copyText(text)) { notice(t('copied')); return; }

  // Nothing was copied. Put the text in front of the reader and tell them what
  // to press, rather than claiming a copy that did not happen.
  const pre = document.getElementById('prompttext');
  if (pre) {
    const range = document.createRange();
    range.selectNodeContents(pre);
    const sel = getSelection();
    sel.removeAllRanges(); sel.addRange(range);
  }
  notice(t('copyFail'), 'bad');
}

async function downloadPacket(id) {
  const res = await fetch(`/api/bugs/${id}/packet`);
  // The packet is fetched raw (binary), so it must notice a dead session the
  // same way api() does — otherwise the user sees "download failed (401)".
  if (res.status === 401) { location.replace('/login'); throw new Error('signed out'); }
  if (!res.ok) throw new Error(`packet download failed (${res.status})`);
  const blob = await res.blob();
  const disposition = res.headers.get('content-disposition') ?? '';
  const name = /filename="([^"]+)"/.exec(disposition)?.[1] ?? 'packet.zip';
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  // Releasing the blob in the same breath as the click can cancel the download
  // in browsers that start it asynchronously.
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  notice(`${name} (${(blob.size / 1024).toFixed(0)} KB)`);
}

// ───────────────────────── boot ─────────────────────────

async function boot() {
  let me;
  try {
    me = await api('GET', '/api/me');
  } catch { return; } // api() already redirected to /login
  if (!me) { location.replace('/login'); return; }

  S.me = me;
  // No longer forced to Vietnamese when there are no projects: the language an
  // operator chose (or their browser's) is what they get. Forcing it meant the only
  // language switcher — in the sidebar — was hidden on the very screen that was
  // stuck in a language they could not read.

  if (!me.projects.length) {
    // One definition of this screen, in firstRun(). It used to live here as well, and
    // a second copy is a copy that can drift — this one had already lost the language
    // switcher and the create form's neighbours.
    render();
    return;
  }

  await loadProjects();
  await refresh();
}

boot();

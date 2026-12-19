// Dữ liệu minh họa. Mọi thay đổi nghiệp vụ chỉ tồn tại trong phiên mở trang.
const today = '2026-12-19'
const roles = {
  student: {
    user: 'An Nguyễn', name: 'Học viên', area: 'Không gian học tập',
    nav: [
      ['home', 'House', 'Trang chủ'], ['summary', 'LayoutDashboard', 'Tổng quan'],
      ['classes', 'GraduationCap', 'Lớp của tôi', 'Lớp'], ['path', 'Route', 'Lộ trình & điểm', 'Lộ trình'],
      ['calendar', 'CalendarDays', 'Lịch học', 'Lịch'], ['tasks', 'ClipboardList', 'Bài tập']
    ]
  },
  teacher: {
    user: 'Minh An', name: 'Giảng viên', area: 'Không gian giảng viên',
    nav: [['teach', 'CalendarDays', 'Lịch giảng dạy','Lịch dạy'], ['teachingClasses','GraduationCap','Lớp tôi dạy','Lớp dạy'], ['create', 'ClipboardList', 'Giao bài'], ['review', 'Inbox', 'Bài nộp']]
  },
  office: {
    user: 'Mai Vy', name: 'Giáo vụ', area: 'Quản lý giáo vụ',
    nav: [['office', 'GraduationCap', 'Quản lý lớp'], ['members', 'Users', 'Thành viên'], ['assign', 'UserRoundCheck', 'Phân công']]
  }
}
const instructors = ['Minh An', 'Bảo Linh', 'Hoàng Nam']
const groups = [
  {
    code: 'ĐH-01', name: 'Thiết kế đồ họa cơ bản', teacher: 'Minh An', art: 'type', room: 'A2',
    days: [1,5,8,12,15,19,22,26], time: '18:30 – 20:30',
    lessons: ['Làm quen công cụ','Tư duy thiết kế','Hình khối cơ bản','Màu sắc và tương phản','Lưới và bố cục','Chữ trong thiết kế','Thiết kế ấn phẩm','Trình bày đồ án'],
    notes: ['Tạo khổ giấy mới và thực hành căn chỉnh đối tượng.', 'Phác họa ba ý tưởng cho cùng một thông điệp.', 'Sắp xếp hình tròn và hình vuông để tạo nhịp điệu.', 'Dùng hai màu có độ sáng khác nhau để làm nổi bật nội dung.', 'Dựng lưới ba cột, căn tiêu đề và hình ảnh theo đường lưới.', 'Dùng cỡ chữ, độ đậm và khoảng cách để phân cấp thông tin. Chọn một tiêu đề, một dòng phụ và phần nội dung. Kiểm tra xem mắt người đọc có đi đúng thứ tự đó khi thu nhỏ trang hay không.', 'Áp dụng hệ thống chữ cho một ấn phẩm.', 'Trình bày ý tưởng và lựa chọn màu sắc.']
  },
  {
    code: 'MH-02', name: 'Minh họa kỹ thuật số', teacher: 'Minh An', art: 'color', room: 'B1',
    days: [3,10,17,24], time: '18:00 – 20:00',
    lessons: ['Nét vẽ cơ bản','Phác thảo nhân vật','Ánh sáng và chất liệu','Hoàn thiện minh họa'],
    notes: ['Thử nét thanh và nét đậm.', 'Dựng nhân vật từ các khối lớn.', 'Đặt một nguồn sáng bên trái. Tách vùng sáng, vùng tối và bóng đổ trên ba lớp riêng.', 'Hoàn thiện nét và màu.']
  },
  {
    code: 'NA-03', name: 'Nhiếp ảnh cơ bản', teacher: 'Hoàng Nam', art: 'shape', room: 'C3',
    days: [6,13,20,27], time: '08:00 – 10:00',
    lessons: ['Làm quen máy ảnh','Khẩu độ và tốc độ','Ánh sáng tự nhiên','Chọn bộ ảnh'],
    notes: ['Làm quen với các chế độ chụp.', 'Chụp cùng một chủ thể với ba khẩu độ khác nhau. So sánh độ rõ của hậu cảnh.', 'Thử chụp ngược sáng.', 'Chọn ba bức ảnh cùng chủ đề.']
  }
]
const sampleNames = ['An Nguyễn','Linh Trần','Khánh Lê','Thảo Mai','Duy Lâm','Hà My','Gia Bảo','Tú Anh','Kim Ngân','Đăng Khoa','Hải Yến','Quang Huy','Đức Minh','Phương Vy']
groups.forEach((group, i) => { group.members = sampleNames.slice(0,[12,10,14][i]) })
const curriculum = [
  ['Nhập môn thiết kế','PanelsTopLeft','8,5','2026-10-10',[
    ['Bố cục hình học','8,5','2026-10-06','bo-cuc','Hình khối cân đối. Em có thể thử thêm khoảng trống quanh tiêu đề.']
  ]],
  ['Nguyên lý màu sắc','Palette','8,8','2026-11-25',[
    ['Bài tập phối màu','8,5','2026-11-08','bai-tap','Em đã phối màu hài hòa, phần chuyển sắc có thể mềm hơn.'],
    ['Bảng màu thương hiệu','9,0','2026-11-15','bang-mau','Bảng màu có tính nhất quán. Em có thể tăng tương phản chữ trên nền sáng để dễ đọc hơn.'],
    ['Poster theo bảng màu','8,9','2026-11-22','do-an','Màu nhấn nổi bật. Nên giảm bớt chi tiết ở góc phải.']
  ]],
  ['Bố cục thị giác','Grid2X2','9,0','2026-11-30',[
    ['Nghiên cứu nhịp điệu','9,0','2026-11-28','bo-cuc','Nhịp điệu rõ ràng, bố cục cân bằng.']
  ]],
  ['Thiết kế đồ họa cơ bản','PenTool'], ['Minh họa kỹ thuật số','Brush'], ['Nhiếp ảnh cơ bản','Camera'],
  ['Thiết kế thương hiệu','Shapes'], ['Đồ án tốt nghiệp','FolderOpen']
]
const tasks = [
  ['Thiết kế poster âm nhạc',0,20,'Thiết kế poster cho một sự kiện âm nhạc. Ghi rõ tên sự kiện, thời gian và địa điểm. Xuất bài làm thành một tệp PDF.'],
  ['Phác thảo nhân vật',1,21,'Phác thảo ba tư thế của cùng một nhân vật.'],
  ['Bộ ảnh ánh sáng',2,22,'Chọn ba ảnh chụp cùng chủ thể trong các điều kiện ánh sáng khác nhau.'],
  ['Dàn trang tạp chí',0,23,'Thiết kế hai trang tạp chí theo lưới ba cột.'],
  ['Bộ nhận diện cá nhân',0,27,'Trình bày logo, màu sắc và kiểu chữ cho thương hiệu cá nhân.'],
  ['Thực hành phối màu',0,17,'Tạo một bảng màu tương phản nóng và lạnh.'],
  ['Bố cục hình học',0,14,'Tạo một bố cục cân bằng bằng các hình cơ bản.']
].map(([name,group,day,description],id)=>({
  id, name, group, description, date: '2026-12-'+day, time: '23:59', published:true, submissions:[],
  attachment: id===0 ? {name:'de-bai-poster.pdf',url:'assets/poster.pdf'} : null
}))
function seedSubmissions(id, names, file, count) {
  const task=tasks[id]
  task.submissions=names.map((name,i)=>({
    name, url:'assets/'+file+'.pdf', filename:file+'.pdf', stamp: task.date.split('-').reverse().join('/')+' · 20:16',
    feedback:i<count?'Bảng màu hài hòa. Em thử tăng tương phản ở tiêu đề để chữ dễ đọc hơn nhé.':'', draft:''
  }))
}
seedSubmissions(5,sampleNames.slice(0,8),'phoi-mau',5)
seedSubmissions(6,sampleNames.slice(0,1),'bo-cuc',0)
seedSubmissions(0,sampleNames.slice(1,3),'do-an',0)
tasks[0].submissions.forEach(item=>{item.stamp='18/12/2026 · 14:05'})
const learners = [...sampleNames]
tasks.forEach(t => {
  t.lesson = [5,1,2,4,6,3,2][t.id]
  t.mode = 'pdf'
})
// Mỗi học liệu có mã riêng để việc chỉnh sửa không phụ thuộc vị trí trong buổi.
let nextResource = 0
const resources = groups.flatMap((g,group)=>g.notes.slice(0,g.days.filter(day=>day<=19).length).map((body,lesson)=>({
  id:nextResource++, group, lesson, kind:'note', title:g.lessons[lesson], body,
  readers:new Set(g.members.filter((_,i)=>i ? (i+lesson)%4!==0 : lesson<2 && group===0))
})))

tasks.push({
  id:tasks.length, group:1, lesson:1, mode:'text', name:'Ý tưởng nhân vật',
  description:'Nhân vật của bạn có tính cách gì? Hãy mô tả cách bạn sử dụng hình khối và màu sắc để thể hiện tính cách ấy.',
  date:'2026-12-23', time:'20:00', published:true, submissions:[], attachment:null
})

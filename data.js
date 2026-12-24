// Dữ liệu minh họa. Mọi thay đổi nghiệp vụ chỉ tồn tại trong phiên mở trang.
const today = '2026-12-19'
const roles = {
  student: {
    user: 'An Nguyễn', name: 'Học viên', area: 'Không gian học tập',
    nav: [
      ['home', 'House', 'Trang chủ'],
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
    nav: [
      ['office','GraduationCap','Quản lý lớp','Lớp'],
      ['accounts','Users','Học viên'],
      ['faculty','UserRoundCheck','Giảng viên'],
      ['assign','CalendarDays','Phân công']
    ]
  }
}
const instructors = ['Minh An', 'Bảo Linh', 'Hoàng Nam']
const courseCovers = {
  studio:'IDC mặc định', 'digital-marketing':'Digital Marketing', 'kien-truc':'Kiến trúc',
  'do-hoa':'Đồ họa', 'phan-mem':'Phần mềm', 'minh-hoa':'Minh họa kỹ thuật số', 'nhiep-anh':'Nhiếp ảnh',
  'noi-that':'Thiết kế nội thất', 'do-hoa-chuyen-nghiep':'Thiết kế đồ họa chuyên nghiệp',
  'ky-nang-do-hoa':'Kỹ năng đồ họa', 'nhap-mon-thiet-ke':'Nhập môn thiết kế',
  'nguyen-ly-mau':'Nguyên lý màu sắc', 'bo-cuc-thi-giac':'Bố cục thị giác',
  'do-an-tot-nghiep':'Đồ án tốt nghiệp'
}
const groups = [
  {
    code: 'ĐH2D-01', name: 'Thiết kế đồ họa 2D', teacher: 'Minh An', art: 'type', cover:'do-hoa', room: 'A2',
    days: [1,5,8,12,15,19,22,26], time: '18:30 – 20:30',
    lessons: ['Làm quen công cụ','Tư duy thiết kế','Hình khối cơ bản','Màu sắc và tương phản','Lưới và bố cục','Chữ trong thiết kế','Thiết kế ấn phẩm','Trình bày đồ án'],
    notes: ['Tạo khổ giấy mới và thực hành căn chỉnh đối tượng.', 'Phác họa ba ý tưởng cho cùng một thông điệp.', 'Sắp xếp hình tròn và hình vuông để tạo nhịp điệu.', 'Dùng hai màu có độ sáng khác nhau để làm nổi bật nội dung.', 'Dựng lưới ba cột, căn tiêu đề và hình ảnh theo đường lưới.', 'Dùng cỡ chữ, độ đậm và khoảng cách để phân cấp thông tin. Chọn một tiêu đề, một dòng phụ và phần nội dung. Kiểm tra xem mắt người đọc có đi đúng thứ tự đó khi thu nhỏ trang hay không.', 'Áp dụng hệ thống chữ cho một ấn phẩm.', 'Trình bày ý tưởng và lựa chọn màu sắc.']
  },
  {
    code: 'KNĐH-02', name: 'Kỹ năng đồ họa', teacher: 'Minh An', art: 'color', cover:'ky-nang-do-hoa', room: 'B1',
    days: [3,10,17,24], time: '18:00 – 20:00',
    lessons: ['Photoshop · Vùng chọn và mặt nạ','Photoshop · Ghép ảnh và chỉnh màu','Illustrator · Đường Bézier','Illustrator · Thiết kế bộ biểu tượng'],
    notes: ['Tách chủ thể bằng vùng chọn rồi tinh chỉnh cạnh trên mặt nạ.', 'Ghép hai ảnh, cân lại sắc độ và thống nhất hướng ánh sáng.', 'Đặt điểm neo ở nơi đường cong đổi hướng và điều chỉnh tay nắm để nét chạy mượt.', 'Thiết kế ba biểu tượng trên cùng một lưới và xuất tệp SVG.']
  },
  {
    code: 'NT-03', name: 'Thiết kế nội thất', teacher: 'Hoàng Nam', art: 'shape', cover:'noi-that', room: 'C3',
    days: [6,13,20,27], time: '08:00 – 10:00',
    lessons: ['Đọc mặt bằng nội thất','Phân khu và bố trí đồ đạc','Vật liệu và ánh sáng','Trình bày phương án nội thất'],
    notes: ['Xác định cửa, cột và kích thước thông thủy trên mặt bằng.', 'Vẽ hai phương án bố trí phòng khách, lưu ý lối đi và khoảng mở cửa.', 'Chọn nhóm vật liệu, vị trí lấy sáng tự nhiên và hệ đèn cho từng khu vực.', 'Trình bày mặt bằng, bảng vật liệu và góc nhìn chính.']
  },
  {
    code: 'DM-04', name: 'Digital Marketing', teacher: 'Bảo Linh', art: 'grid', cover:'digital-marketing', room: 'B2',
    days: [4,11,18,25], time: '18:00 – 20:00',
    lessons: ['Chân dung khách hàng','Kế hoạch nội dung','Kênh truyền thông số','Đo lường chiến dịch'],
    notes: ['Mô tả nhu cầu và thói quen của một nhóm khách hàng cụ thể.', 'Viết ba chủ đề nội dung cho các giai đoạn tìm hiểu, cân nhắc và đăng ký.', 'Chọn kênh theo mục tiêu và hành vi của nhóm khách hàng.', 'Đọc các chỉ số tiếp cận, lượt nhấp và chuyển đổi.']
  },
  {
    code: 'HVKT-05', name: 'Họa viên kiến trúc cao cấp', teacher: 'Hoàng Nam', art: 'grid', cover:'kien-truc', room: 'C2',
    days: [2,9,16,23], time: '18:00 – 20:00',
    lessons: ['Quy chuẩn trình bày hồ sơ','Triển khai mặt bằng','Mặt đứng và mặt cắt','Xuất bộ bản vẽ'],
    notes: ['Thiết lập khung tên, lớp nét và tỷ lệ bản vẽ.', 'Thể hiện trục, tường, cửa và chuỗi kích thước trên mặt bằng.', 'Đối chiếu cao độ giữa mặt bằng, mặt đứng và mặt cắt.', 'Kiểm tra tỷ lệ và tên bản vẽ trước khi xuất PDF.']
  },
  {
    code: 'ĐHCN-06', name: 'Thiết kế đồ họa chuyên nghiệp', teacher: 'Minh An', art: 'type', cover:'do-hoa-chuyen-nghiep', room: 'A1',
    days: [7,14,17,28], time: '09:00 – 11:00',
    lessons: ['Phân tích đề bài thương hiệu','Hệ thống nhận diện','Ứng dụng trên ấn phẩm','Thuyết trình đồ án'],
    notes: ['Tóm tắt mục tiêu, đối tượng và yêu cầu của đề bài.', 'Xây dựng hệ màu, kiểu chữ và quy tắc ứng dụng dấu hiệu thương hiệu.', 'Dựng ấn phẩm in và phiên bản dùng trên môi trường số.', 'Trình bày các quyết định thiết kế và cách áp dụng hệ nhận diện.']
  }
]
const sampleNames = ['An Nguyễn','Linh Trần','Khánh Lê','Thảo Mai','Duy Lâm','Hà My','Gia Bảo','Tú Anh','Kim Ngân','Đăng Khoa','Hải Yến','Quang Huy','Đức Minh','Phương Vy']
groups.forEach((group, i) => { group.members = sampleNames.slice(0,[12,10,14,9,11,8][i]) })
const professionalProgram = 5
const curriculum = [
  {name:'Nhập môn thiết kế', glyph:'PanelsTopLeft', cover:'nhap-mon-thiet-ke', description:'Làm quen với hình khối và tư duy thiết kế.', grade:'8,5', date:'2026-10-10', works:[
    ['Bố cục hình học','8,5','2026-10-06','bo-cuc','Hình khối cân đối. Em có thể thử thêm khoảng trống quanh tiêu đề.']
  ]},
  {name:'Nguyên lý màu sắc', glyph:'Palette', cover:'nguyen-ly-mau', description:'Phối màu và kiểm soát tương phản trong ấn phẩm.', grade:'8,8', date:'2026-11-25', works:[
    ['Bài tập phối màu','8,5','2026-11-08','bai-tap','Em đã phối màu hài hòa, phần chuyển sắc có thể mềm hơn.'],
    ['Bảng màu thương hiệu','9,0','2026-11-15','bang-mau','Bảng màu có tính nhất quán. Em có thể tăng tương phản chữ trên nền sáng để dễ đọc hơn.'],
    ['Poster theo bảng màu','8,9','2026-11-22','do-an','Màu nhấn nổi bật. Nên giảm bớt chi tiết ở góc phải.']
  ]},
  {name:'Bố cục thị giác', glyph:'Grid2X2', cover:'bo-cuc-thi-giac', description:'Tổ chức thông tin bằng lưới, nhịp điệu và điểm nhấn.', grade:'9,0', date:'2026-11-30', works:[
    ['Nghiên cứu nhịp điệu','9,0','2026-11-28','bo-cuc','Nhịp điệu rõ ràng, bố cục cân bằng.']
  ]},
  {name:groups[0].name, glyph:'PenTool', group:0, description:'Thiết kế poster và dàn trang ấn phẩm 2D.'},
  {name:groups[1].name, glyph:'Brush', group:1, description:'Thực hành chỉnh ảnh và dựng đồ họa vector.'},
  {name:'Thiết kế thương hiệu', glyph:'Shapes', cover:'do-hoa-chuyen-nghiep', description:'Xây dựng hệ thống nhận diện và áp dụng lên ấn phẩm.'},
  {name:'Đồ án tốt nghiệp', glyph:'FolderOpen', cover:'do-an-tot-nghiep', description:'Hoàn thiện và trình bày một dự án thiết kế trọn vẹn.'}
]
const tasks = [
  ['Thiết kế poster âm nhạc',0,20,'Thiết kế poster cho một sự kiện âm nhạc. Ghi rõ tên sự kiện, thời gian và địa điểm. Xuất bài làm thành một tệp PDF.'],
  ['Ghép ảnh và chỉnh màu',1,21,'Ghép hai ảnh thành một bố cục, dùng mặt nạ để xử lý viền và cân chỉnh màu. Xuất bản trình bày PDF.'],
  ['Bảng vật liệu và ánh sáng',2,22,'Chọn vật liệu chủ đạo và đề xuất các lớp chiếu sáng cho một phòng khách.'],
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
  id:tasks.length, group:1, lesson:1, mode:'text', name:'Phân tích bản ghép ảnh',
  description:'Mô tả cách bạn xử lý mặt nạ, hướng sáng và cân bằng màu giữa hai ảnh.',
  date:'2026-12-23', time:'20:00', published:true, submissions:[], attachment:null
})
const extraPractice = [
  {group:1, lesson:3, day:28, name:'Bộ biểu tượng vector', description:'Tạo ba biểu tượng bằng đường Bézier trên cùng một lưới và nộp bản trình bày PDF.'},
  {group:3, lesson:2, day:24, name:'Đề xuất kênh cho chiến dịch', description:'Chọn hai kênh truyền thông cho một đợt tuyển sinh và giải thích cách đo hiệu quả.'},
  {group:4, lesson:2, day:26, name:'Bản vẽ mặt đứng và mặt cắt', description:'Triển khai một mặt đứng và một mặt cắt, thể hiện cao độ và tỷ lệ trên bản PDF.'},
  {group:5, lesson:1, day:27, name:'Hệ nhận diện thương hiệu', description:'Trình bày dấu hiệu, bảng màu, kiểu chữ và một ví dụ ứng dụng trong tệp PDF.'}
]
for(const {group,lesson,day,name,description} of extraPractice){
  tasks.push({
    id:tasks.length, group, lesson, name, description, mode:'pdf',
    date:'2026-12-'+day, time:'23:59', published:true, submissions:[], attachment:null
  })
}
// Một lượt nộp sau hạn trong dữ liệu minh họa của lớp đồ họa 2D.
Object.assign(tasks[5].submissions[7],{stamp:'18/12/2026 · 09:15',late:true})

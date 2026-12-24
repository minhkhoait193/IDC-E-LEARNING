const pausedMemberships=new Map()
const membershipKey=(index,id)=>index+'/'+id
const classEnabled=(index,id)=>!groups[id]?.closed&&!pausedMemberships.has(membershipKey(index,id))
const studentHasClass=id=>groups[id]?.members.includes(roles.student.user)&&classEnabled(studentIndex,id)
const accountLabels={pending:['Chờ kích hoạt','amber'],active:['Đang hoạt động','green'],locked:['Đã khóa','rose']}

function support(){
  const publicView=!demoRole
  const topics=[
    ['Đăng nhập và mật khẩu','Nếu dùng tài khoản mẫu, chọn đúng vai trò và kiểm tra mã học viên. Khi đổi mật khẩu, dùng email đã đăng ký để lấy mã xác minh.',publicView?link('forgot','Đặt lại mật khẩu'):''],
    ['Không thấy lớp học','Kiểm tra vai trò đang dùng. Nếu lớp vẫn vắng, liên hệ giáo vụ để đối chiếu mã học viên và quyền vào lớp.'],
    ['Không mở được học liệu','Thử tải lại nội dung hoặc mở liên kết gốc nếu có. Gửi tên lớp, buổi học và tên học liệu cho giảng viên nếu lỗi lặp lại.'],
    ['Không nộp được bài','Kiểm tra định dạng và giới hạn dung lượng. Nếu kết nối gián đoạn sau khi bấm nộp, chọn Kiểm tra bài nộp trước khi gửi lại.']
  ]
  return title('Trợ giúp',publicView?link('login','Về đăng nhập','secondary',''):'')+
    `<div class="split">
      <section class="panel list support-topics">${topics.map(([question,answer,extra])=>`<details class="person" data-match="${esc(question+' '+answer)}">
        <summary><strong class="grow">${question}</strong>${icon('ChevronDown')}</summary><p>${answer}</p>${extra||''}</details>`).join('')}</section>
      <div><section class="panel inset">${section('Tìm hướng dẫn')}${filterBox('Tìm theo vấn đề')}
        <p>Nếu cần giáo vụ hỗ trợ, hãy chuẩn bị mã học viên, lớp và thông báo lỗi bạn thấy.</p>
      </section>
      ${publicView?'':`<section class="panel inset">${section('Thử trạng thái giao diện')}
        <div class="inline">${link('status/unassigned','Chưa được xếp lớp','secondary','')}${link('status/denied','Mất quyền vào lớp','secondary','')}${action('expireDemo','Mô phỏng hết phiên','secondary')}</div>
      </section>`}</div>
    </div>`
}
function accessPage(state){
  const unassigned=state==='unassigned'
  return title(unassigned?'Chưa được xếp lớp':'Không mở được nội dung')+
    `<section class="panel inset access-message"><span class="course-icon">${icon(unassigned?'GraduationCap':'CircleHelp')}</span>
      <p>${unassigned?'Khi giáo vụ xếp lớp, lớp sẽ xuất hiện ở mục Lớp của tôi.':'Nội dung có thể đã thay đổi hoặc tài khoản demo hiện tại chưa có quyền truy cập.'}</p>
      <div class="inline">${link(roles[demoRole].nav[0][0],'Về trang chính','primary','ArrowRight')}
        ${link('help','Xem cách xử lý','secondary','')}</div></section>`
}
const pilotActions={
  changeAccount(index){
    const i=Number(index)
    if(demoRole!=='office'||!learners[i])return
    const status=demoAccountStatus(i)==='active'?'locked':'active'
    demoLearnerStatus.set(i,status)
    render()
    notify(status==='active'?'Đã kích hoạt tài khoản demo.':'Đã khóa tài khoản demo.')
  },
  membership(index,id){
    const i=Number(index),group=Number(id)
    if(demoRole!=='office'||groups[group]?.closed||!groups[group]?.members.includes(learners[i]))return
    movementDialog(i,group)
  }
}

const maxDemoUpload=10*1024*1024
const uncertainSubmissions=new Set()
function submissionScenarios(){
  return `${errorSlot()}
  <details class="submission-demo"><summary>Thử tình huống nộp bài ${icon('ChevronDown')}</summary>
    <label>Kết nối mô phỏng<select name="connection"><option value="normal">Bình thường</option>
      <option value="offline">Mất kết nối trước khi nhận bài</option>
      <option value="noReceipt">Mất kết nối sau khi nhận bài</option></select></label>
    <small>Tệp PDF tối đa 10 MB trong bản thử.</small>
  </details>`
}
function submissionReceiptCheck(id){
  return `<div class="submission-state" role="status">${badge('Chưa có xác nhận','amber')}
    <p>Kết nối bị gián đoạn. Kiểm tra bài nộp để biết hệ thống đã nhận hay chưa.</p>
    ${action('checkReceipt:'+id,'Kiểm tra bài nộp','primary')}</div>`
}
function submitDemoTask(form,data){
  const t=visibleTasks().find(item=>item.id===param)
  if(!t||mine(t))return
  if(data.connection==='offline'){
    form.elements.connection.value='normal'
    return formError(form,'Mất kết nối trước khi nhận bài. Nội dung vẫn còn, bạn có thể bấm xác nhận để thử lại.')
  }
  if(t.mode!=='text'&&(!data.file?.name||!/\.pdf$/i.test(data.file.name)||data.file.size>maxDemoUpload))
    return formError(form,'Vui lòng chọn tệp PDF tối đa 10 MB.')
  const content=t.mode==='text'?{answer:data.answer.trim()}:{filename:data.file.name,url:URL.createObjectURL(data.file)}
  t.submissions.push({name:student,...content,late:overdue(t),stamp:'19/12/2026 · 16:00',ref:'BN-'+(100+t.id),feedback:'',draft:''})
  if(data.connection==='noReceipt')uncertainSubmissions.add(t.id)
  render()
  if(!uncertainSubmissions.has(t.id))notify('Đã nhận bài trong phiên thử.')
}


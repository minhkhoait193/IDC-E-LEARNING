// Xác thực mô phỏng. Tài khoản và mã dưới đây là dữ liệu mẫu dùng trong tab.
const demoPassword='IdcDemo123'
const demoMailCode='261219'
const demoAccounts={
  student:{login:'26120001',email:'hv1@example.com',password:demoPassword},
  teacher:{login:'gv.minhan',email:'minhan@example.com',password:demoPassword},
  office:{login:'gv.mai-vy',email:'maivy@example.com',password:demoPassword}
}
const authPages=new Set(['login','forgot','verify','reset'])
const demoLearnerStatus=new Map([[1,'pending'],[4,'locked']])
const demoAccountStatus=index=>demoLearnerStatus.get(index)||'active'
let demoRole=null
let requestedPage=''
let recovery=null
let authNotice=null
let loginName=''
let recoveryEmail=''

function roleFor(route,index){
  const extra={cohorts:'office',cohort:'office',archive:'office',marks:'teacher',report:'teacher',officeReport:'office',studio:'teacher',tracking:'teacher',
    compose:'teacher',learner:'office',officeTask:'office',accounts:'office',faculty:'office',members:'office',manageProgram:'office'}
  if(route==='profile')return Object.keys(roles)[Number(index)]||'student'
  if(route==='help'||route==='status')return demoRole
  return extra[route]||Object.keys(roles).find(key=>roles[key].nav.some(([keyRoute])=>keyRoute===route))||'student'
}

function authScreen(route){
  if(route==='verify'&&!recovery)return go('forgot')
  if(route==='reset'&&!hasVerifiedCode())return go(recovery?'verify':'forgot')
  const screens={
    login:['Đăng nhập','Vào lớp, xem học liệu và theo dõi kết quả học tập.',loginForm],
    forgot:['Quên mật khẩu','Nhập email của tài khoản demo để lấy mã xác minh.',forgotForm],
    verify:['Nhập mã xác minh','Kiểm tra hộp thư demo bên dưới và nhập mã gồm 6 chữ số.',verifyForm],
    reset:['Đặt mật khẩu mới','Dùng mật khẩu mới cho lần đăng nhập tiếp theo trong tab này.',resetForm]
  }
  const [heading,description,form]=screens[route]
  document.title=heading+' · IDC E-learning'
  main.innerHTML=`<div class="auth-grid">
    <figure class="auth-art" aria-hidden="true"></figure>
    <section class="auth-content">
      ${route==='login'?'':link(route==='verify'?'forgot':'login',icon('ArrowLeft')+(route==='verify'?'Đổi địa chỉ email':'Về đăng nhập'),'back','')}
      <h1>${heading}</h1><p class="auth-intro">${description}</p>
      ${authNotice?`<div class="form-note auth-notice ${authNotice.tone||'success'}" role="status">${esc(authNotice.message)}</div>`:''}
      ${form()}
      <footer class="auth-help">${link('help',icon('CircleHelp')+'Trợ giúp đăng nhập','link','')}</footer>
    </section>
  </div>`
  authNotice=null
}

const errorSlot=()=>'<p class="form-note urgent" role="alert" hidden></p>'
function passwordInput(name,label,autocomplete,minLength=0){
  return `<div class="password-field">
    <label for="${name}">${label}</label>
    <div><input id="${name}" name="${name}" type="password" autocomplete="${autocomplete}" ${minLength?`minlength="${minLength}"`:''} required>
      <button type="button" data-act="password:${name}" aria-label="Hiện ${label.toLowerCase()}" title="Hiện ${label.toLowerCase()}">${icon('Eye')}</button></div>
  </div>`
}
function loginForm(){
  return `<form id="loginForm">
    <label>Mã học viên hoặc tài khoản<input name="login" value="${esc(loginName)}" autocomplete="username" autocapitalize="none" required placeholder="Ví dụ 26120001"></label>
    ${passwordInput('loginPassword','Mật khẩu','current-password')}
    <div class="form-links">${link('forgot','Quên mật khẩu?','link','')}</div>
    ${errorSlot()}
    <button class="primary auth-submit">Đăng nhập ${icon('ArrowRight')}</button>
  </form>
  <div class="demo-access">
    <h2>Tài khoản demo</h2>
    <p>Chọn vai trò để điền thông tin. Mật khẩu ban đầu là <strong>${demoPassword}</strong>.</p>
    <div class="inline">${Object.entries(roles).map(([key,role])=>action('fillDemo:'+key,role.name,'secondary')).join('')}</div>
  </div>`
}
function forgotForm(){
  return `<form id="forgotForm">
    <label>Email đã đăng ký<input name="email" type="email" value="${esc(recoveryEmail)}" autocomplete="email" required placeholder="hv1@example.com"></label>
    <small>Email học viên mẫu là <strong>${esc(demoAccounts.student.email)}</strong>.</small>
    ${errorSlot()}
    <button class="primary auth-submit">Lấy mã email demo ${icon('ArrowRight')}</button>
  </form>`
}
function verifyForm(){
  return `<div class="demo-mail">
    <span class="course-icon">${icon('Inbox')}</span><div>
      <strong>Hộp thư demo</strong><small>${esc(recovery.account.email)} · Mã có hiệu lực 5 phút</small>
      <code>${demoMailCode}</code>
    </div>
  </div>
  <form id="verifyForm">
    <label>Mã xác minh<input class="verification-code" name="code" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required placeholder="000000"></label>
    ${errorSlot()}
    <button class="primary auth-submit">Xác minh mã ${icon('ArrowRight')}</button>
    <div class="form-links">${action('resendDemo','Lấy mã lại','link')}</div>
  </form>`
}
function resetForm(){
  return `<form id="resetForm">
    ${passwordInput('newPassword','Mật khẩu mới','new-password',8)}
    <small>Dùng ít nhất 8 ký tự cho bản demo.</small>
    ${passwordInput('confirmPassword','Nhập lại mật khẩu','new-password',8)}
    ${errorSlot()}
    <button class="primary auth-submit">Đặt lại mật khẩu ${icon('ArrowRight')}</button>
  </form>`
}

function formError(form,message,field){
  const alert=form.querySelector('[role=alert]')
  alert.textContent=message
  alert.hidden=false
  field?.focus()
}
function hasVerifiedCode(){
  return recovery?.verified && Date.now()<recovery.until
}
function issueCode(account){
  recovery={account,until:Date.now()+5*60_000,verified:false}
}
function openDemo(key,personIndex=0){
  if(key==='student'){
    if(demoAccountStatus(personIndex)!=='active')return false
    if(studentIndex!==personIndex){
      lastStudentClass=undefined
      taskGroup=taskFilter=calendarGroup=pathFilter='all'
      uncertainSubmissions.clear()
    }
    studentIndex=personIndex
    student=roles.student.user=learners[personIndex]
  }
  if(key==='teacher'){
    if(teacherFiles[personIndex].locked)return false
    teacherIndex=personIndex
    roles.teacher.user=instructors[personIndex]
  }
  demoRole=key
  const [route,index]=requestedPage.split('/')
  const destination=route && roleFor(route,index)===key ? requestedPage : roles[key].nav[0][0]
  requestedPage=''
  recovery=null
  go(destination)
  return true
}
function handleAuth(form,data){
  if(form.id==='loginForm'){
    const login=data.login.trim().toLowerCase()
    const user=loginAccount(login)
    if(!user||data.loginPassword!==user.account.password)
      return formError(form,'Thông tin đăng nhập chưa đúng. Kiểm tra mã tài khoản và mật khẩu.',form.elements.login)
    if(!openDemo(user.key,user.index))formError(form,'Tài khoản đang bị khóa hoặc chờ kích hoạt. Chọn vai trò Giáo vụ để kiểm tra.')
  }
  if(form.id==='forgotForm'){
    recoveryEmail=data.email.trim().toLowerCase()
    const user=loginAccount(recoveryEmail,true)
    if(!user)return formError(form,'Hãy nhập email có trong bộ tài khoản demo, ví dụ hv1@example.com.',form.elements.email)
    issueCode(user.account)
    go('verify')
  }
  if(form.id==='verifyForm'){
    if(!recovery||Date.now()>=recovery.until)return formError(form,'Mã đã hết hạn. Chọn Lấy mã lại để tiếp tục.')
    if(data.code!==demoMailCode)return formError(form,'Mã chưa đúng. Kiểm tra lại 6 chữ số trong hộp thư demo.',form.elements.code)
    recovery.verified=true
    go('reset')
  }
  if(form.id==='resetForm'){
    if(!hasVerifiedCode())return go(recovery?'verify':'forgot')
    if(data.newPassword!==data.confirmPassword)
      return formError(form,'Mật khẩu nhập lại chưa khớp.',form.elements.confirmPassword)
    loginName=recovery.account.login
    recovery.account.password=data.newPassword
    recovery=null
    authNotice={message:'Đã đặt lại mật khẩu. Bạn có thể đăng nhập bằng mật khẩu mới.'}
    go('login')
  }
}

function teacherPasswordDialog(index){
  if(!teacherFiles[index]||!['office','teacher'].includes(demoRole)||(demoRole==='teacher'&&teacherIndex!==index))return
  const own=demoRole==='teacher'
  showDialog(own?'Đổi mật khẩu':'Đặt lại mật khẩu giảng viên',`<form id="teacherPassword" data-index="${index}">
    <div><strong>${esc(instructors[index])}</strong><small>${esc(teacherFiles[index].account.login)}</small></div>
    ${own?passwordInput('oldPassword','Mật khẩu hiện tại','current-password'):''}
    ${passwordInput('newPassword','Mật khẩu mới','new-password',8)}
    ${passwordInput('confirmPassword','Nhập lại mật khẩu','new-password',8)}
    <small>Dùng ít nhất 8 ký tự. Thay đổi có hiệu lực trong phiên demo này.</small>
    ${errorSlot()}<button class="primary">Lưu mật khẩu</button></form>`)
}
function saveTeacherPassword(form,data){
  const index=Number(form.dataset.index),file=teacherFiles[index]
  if(!file||!['office','teacher'].includes(demoRole)||(demoRole==='teacher'&&teacherIndex!==index))return
  if(demoRole==='teacher'&&data.oldPassword!==file.account.password)
    return formError(form,'Mật khẩu hiện tại chưa đúng.',form.elements.oldPassword)
  if(data.newPassword!==data.confirmPassword)
    return formError(form,'Mật khẩu nhập lại chưa khớp.',form.elements.confirmPassword)
  if(data.newPassword.length<8)return formError(form,'Dùng ít nhất 8 ký tự.',form.elements.newPassword)
  file.account.password=data.newPassword
  dialog.close()
  notify('Đã cập nhật mật khẩu giảng viên.')
}
const authActions={
  changeOwnTeacherPassword(){
    if(demoRole==='teacher')teacherPasswordDialog(teacherIndex)
  },
  fillDemo(key){
    const form=$('#loginForm'),account=demoAccounts[key]
    form.elements.login.value=account.login
    form.elements.loginPassword.value=account.password
    form.elements.loginPassword.focus()
  },
  password(id){
    const field=document.getElementById(id),button=document.querySelector(`[data-act="password:${id}"]`)
    const hidden=field.type==='password'
    field.type=hidden?'text':'password'
    const label=(hidden?'Ẩn ':'Hiện ')+field.labels[0].textContent.toLowerCase()
    button.setAttribute('aria-label',label)
    button.title=label
  },
  resendDemo(){
    if(!recovery)return go('forgot')
    issueCode(recovery.account)
    authNotice={message:'Đã làm mới mã xác minh trong hộp thư demo.'}
    render()
  },
  switchDemo(key){
    if(!demoRole||!(key in roles))return
    if(!openDemo(key))notify('Tài khoản đang bị khóa hoặc chờ kích hoạt.')
  },
  logout(){
    loginName=demoRole==='student'?learnerCode(studentIndex):demoRole==='teacher'?teacherFiles[teacherIndex].account.login:demoAccounts.office.login
    demoRole=null
    requestedPage=''
    recovery=null
    recoveryEmail=''
    authNotice={message:'Bạn đã đăng xuất.'}
    go('login')
  },
  expireDemo(){
    demoRole=null
    authNotice={message:'Phiên demo đã hết. Đăng nhập lại để tiếp tục.',tone:'urgent'}
    go('login')
  }
}


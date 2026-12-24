// Dữ liệu nhập tay chỉ dùng trong phiên mở bản demo.
let studentIndex=0
let teacherIndex=0
const studentFiles=learners.map((name,index)=>{
  const account=index===0?demoAccounts.student:{
    login:'2612'+String(index+1).padStart(4,'0'),email:'hv'+(index+1)+'@example.com',password:demoPassword
  }
  const completed=index===0?3:index%4
  const subjects=curriculum.map((subject,i)=>{
    if(i<completed)return {state:0,grade:index?(7+(index*3+i*7)%30/10).toFixed(1).replace('.',','):subject.grade,date:subject.date}
    return {state:groups[subject.group]?.members.includes(name)?1:2,grade:''}
  })
  return {account,subjects,phone:'',note:'',complete:false,paid:[index===0,index===0,false]}
})
const teacherFiles=instructors.map((name,i)=>({
  account:i===0?demoAccounts.teacher:{login:'GV00'+(i+1),email:'gv'+(i+1)+'@example.com',password:demoPassword},
  phone:'',locked:false
}))
const teacherOptions=()=>instructors.map((name,i)=>[name,i]).filter(([,i])=>!teacherFiles[i].locked).map(([name])=>[name,name])
const hasProgram=i=>!groups[professionalProgram].deleted&&groups[professionalProgram].members.includes(learners[i])
const paidCount=i=>studentFiles[i].paid.filter(Boolean).length
const completedCount=i=>studentFiles[i].subjects.filter(s=>s.state===0).length
const availableGroups=i=>activeGroupChoices().filter(([id])=>!groups[id].members.includes(learners[i]))
function enroll(index,id,log=true){
  const name=learners[index]
  const group=groups[id]
  if(!name||!group||group.closed||group.members.includes(name))return
  group.members.push(name)
  if(log)recordChange(index,'Xếp lớp',[group.code+' · '+group.name])
  const subjectIndex=curriculum.findIndex(subject=>subject.group===id)
  const record=studentFiles[index].subjects[subjectIndex]
  if(record?.state===2)record.state=1
}
function loginAccount(value,emailOnly=false){
  const query=value.trim().toLowerCase()
  const matches=account=>account.email.toLowerCase()===query||(!emailOnly&&account.login.toLowerCase()===query)
  if(matches(demoAccounts.office))return {key:'office',index:0,account:demoAccounts.office}
  for(const [key,files] of [['student',studentFiles],['teacher',teacherFiles]]){
    const index=files.findIndex(file=>matches(file.account))
    if(index>=0)return {key,index,account:files[index].account}
  }
}
function directory(isTeacher){
  const names=isTeacher?instructors:learners
  const files=isTeacher?teacherFiles:studentFiles
  const label=isTeacher?'giảng viên':'học viên'
  const create=action(isTeacher?'newTeacher':'newStudent',icon('Plus')+'Thêm '+label,'primary')
  return title(isTeacher?'Giảng viên':'Học viên',isTeacher?create:directoryTools(create))+
    `<section class="panel inset directory">
      ${isTeacher?section(names.length+' '+label,filterBox('Tìm tên, mã, email, điện thoại')):learnerFilters()}
      <div class="account-list">${names.map((name,i)=>{
        const {account,phone,locked}=files[i]
        const status=isTeacher?(locked?'locked':'active'):demoAccountStatus(i)
        const count=isTeacher?groups.filter(g=>!g.closed&&g.teacher===name).length:enrolled(name).length
        const summary=isTeacher?count+' lớp phụ trách':hasProgram(i)?
          (files[i].complete?'Đã hoàn thành khóa':completedCount(i)+'/'+curriculum.length+' môn hoàn thành'):count+' lớp'
        const route=(isTeacher?'faculty/':'learner/')+i
        return `<a class="row" href="#${route}" data-index="${i}" data-match="${esc([name,account.login,account.email,phone].join(' '))}">
          <span class="avatar">${initials(name)}</span>
          <span class="grow"><strong>${esc(name)}</strong><small>${esc(account.login)} · ${esc(account.email)}</small></span>
          <span class="record-summary">${summary}${isTeacher?'':'<small>Đã đóng '+paidCount(i)+'/3 đợt</small>'+studyStatus(i)}</span>
          ${badge(...accountLabels[status])}${icon('ChevronRight')}</a>`
      }).join('')}</div>${isTeacher?'':'<p id="noLearners" class="empty" hidden>Không có học viên phù hợp.</p>'+learnerPager('directory','Danh sách học viên')}
    </section>`
}
function accounts(){
  if(learners[param])return accountDetail(param)
  return directory(false)
}
function accountDetail(i){
  const status=demoAccountStatus(i)
  const account=studentFiles[i].account
  const labels={pending:'Kích hoạt tài khoản',locked:'Mở khóa tài khoản',active:'Khóa tài khoản'}
  return title(learners[i],badge(...accountLabels[status]),['learner/'+i,'Hồ sơ học viên'])+`
    <div class="split"><section class="panel inset">
      ${section('Quyền vào lớp',action('enrollStudent:'+i,'Xếp lớp','link'))}
      ${enrolled(learners[i]).map(id=>{
        const g=groups[id],enabled=classEnabled(i,id)
        return `<div class="row account-access"><span class="grow"><strong>${esc(g.name)}</strong>
          <small>${esc(g.code)}${enabled?' · Có quyền vào lớp':''}</small>
          ${enabled?'':`<span class="study-states">${studyStatusBadge(pausedMemberships.get(membershipKey(i,id)))}</span>`}</span>
          ${movementButton(i,id)}</div>`
      }).join('')||empty('Chưa xếp lớp.')}
    </section>
    <section class="panel inset">${section('Thông tin đăng nhập')}
      ${loginFacts(account)}
      <div class="inline">${action('changeAccount:'+i,labels[status],status==='active'?'secondary':'primary')}
      ${action('resetDemoPassword:student:'+i,'Đặt lại mật khẩu','link')}</div>
    </section></div>`
}
function loginFacts(account){
  return `<dl class="account-facts"><div><dt>Tài khoản</dt><dd>${esc(account.login)}</dd></div>
    <div><dt>Email</dt><dd>${esc(account.email)}</dd></div></dl>`
}
function faculty(){
  if(!instructors[param])return directory(true)
  const name=instructors[param],file=teacherFiles[param]
  const assignedClasses=groups.map((g,id)=>({g,id})).filter(({g})=>!g.closed&&g.teacher===name)
  const assignButton=file.locked?'':action('assignTeacher:'+param,icon('Plus')+'Phân lớp','primary')
  return title(name,badge(...accountLabels[file.locked?'locked':'active']),['faculty','Giảng viên'])+`
    <div class="split"><section class="panel inset">${section('Lớp phụ trách',assignButton)}
      ${assignedClasses.map(({g,id})=>link('members/'+id,`
        <span class="grow"><strong>${esc(g.name)}</strong><small>${esc(g.code)} · ${g.members.length} học viên</small></span>`,'row','ChevronRight')).join('')||empty('Chưa phân công lớp.')}
    </section>
    <section class="panel inset">${section('Tài khoản',action('editTeacher:'+param,'Chỉnh sửa','link'))}
      ${loginFacts(file.account)}<p>${esc(file.phone)}</p>
      <div class="inline">${action('toggleTeacher:'+param,file.locked?'Mở khóa tài khoản':'Khóa tài khoản',file.locked?'primary':'secondary')}
        ${action('setTeacherPassword:'+param,'Đặt lại mật khẩu','secondary')}</div>
    </section></div>`
}
function studyPanel(i,editable){
  const file=studentFiles[i]
  const showProgram=hasProgram(i)&&(editable||classEnabled(i,professionalProgram))
  const count=completedCount(i)
  const paymentRows=file.paid.map((paid,n)=>`<div class="row"><span class="grow">Đợt ${n+1}</span>
    ${badge(paid?'Đã đóng':'Chưa đóng',paid?'green':'neutral')}</div>`).join('')
  const fees=`<section class="panel inset fee-panel">
    ${section('Học phí · '+paidCount(i)+'/3 đợt',editable?action('editFees:'+i,'Cập nhật','link'):'')}
    ${paymentRows}
    ${editable&&file.note?`<p class="prose">${esc(file.note)}</p>`:''}
  </section>`
  const program=showProgram?`
  <section class="panel inset office-path">
    ${section('Khóa dài hạn',badge(file.complete?'Đã hoàn thành khóa':'Đang học',file.complete?'green':'blue'))}
    <strong>${esc(groups[professionalProgram].name)}</strong>
    <div class="program-progress"><div class="inline"><span class="grow">${count}/${curriculum.length} môn hoàn thành</span><b>${(count*100/curriculum.length).toLocaleString('vi-VN',{maximumFractionDigits:1})}%</b></div>
      <progress value="${count}" max="${curriculum.length}" aria-label="Số môn hoàn thành"></progress></div>
    ${curriculum.map((subject,n)=>{
      const entry=file.subjects[n]
      const grade=entry.grade||scoreText(groups[subject.group]?scoreOf(subject.group,learners[i]):null)
      return `<div class="row"><span class="grow">${esc(subject.name)}${grade!=='—'?'<small>'+grade+' / 10</small>':''}</span>${badge(progressLabels[entry.state],progressTones[entry.state])}</div>`
    }).join('')}
  </section>`:''
  return {fees,program}
}
function personEditor(teacher,i,groupId){
  const name=(teacher?instructors:learners)[i]
  const file=(teacher?teacherFiles:studentFiles)[i]
  const label=teacher?'giảng viên':'học viên'
  const enrollment=teacher||file?'':`<label>Lớp hoặc khóa học${picker('initialGroup',[['','Xếp lớp sau'],...activeGroupChoices()],groupId??'','Lớp hoặc khóa học')}</label>`
  showDialog((file?'Sửa thông tin ':'Thêm ')+label,`<form id="personEditor" data-kind="${teacher?'teacher':'student'}" data-index="${i??''}">
    <label>Họ và tên<input name="fullName" maxlength="80" value="${esc(name||'')}" required></label>
    <label>${teacher?'Tài khoản giảng viên':'Mã học viên trên Sheet'}<input name="login" value="${esc(file?.account.login||'')}" maxlength="32" required></label>
    <label>Email<input type="email" name="email" value="${esc(file?.account.email||'')}" required></label>
    <label>Điện thoại<input type="tel" name="phone" maxlength="22" value="${esc(file?.phone||'')}"></label>
    ${enrollment}
    ${file?'':'<small>Mật khẩu demo ban đầu là '+demoPassword+'.</small>'}
    ${errorSlot()}<button class="primary">${file?'Lưu thay đổi':'Thêm '+label}</button></form>`)
}
function renamePerson(teacher,i,name){
  const list=teacher?instructors:learners
  const old=list[i]
  if(old===name)return
  list[i]=name
  if(teacher){
    for(const g of groups)if(g.teacher===old)g.teacher=name
    if(i===teacherIndex)roles.teacher.user=name
    return
  }
  for(const g of groups){
    const position=g.members.indexOf(old)
    if(position>=0)g.members[position]=name
    if(g.marks?.has(old)){
      g.marks.set(name,g.marks.get(old))
      g.marks.delete(old)
    }
  }
  for(const task of tasks)for(const item of task.submissions)if(item.name===old)item.name=name
  for(const item of resources)if(item.readers.delete(old))item.readers.add(name)
  if(i===studentIndex)student=roles.student.user=name
}
function savePerson(form,data){
  const teacher=form.dataset.kind==='teacher'
  const names=teacher?instructors:learners
  const files=teacher?teacherFiles:studentFiles
  const creating=form.dataset.index===''
  const i=creating?files.length:Number(form.dataset.index)
  const login=data.login.trim(),email=data.email.trim().toLowerCase()
  const account=files[i]?.account
  const name=data.fullName.trim().replace(/\s+/g,' ')
  if(!/^[\p{L}\p{M}\d .’'()_-]+$/u.test(name))return formError(form,'Vui lòng kiểm tra lại họ tên.',form.elements.fullName)
  if(!/^[\p{L}\d_.-]+$/u.test(login))return formError(form,'Mã chỉ gồm chữ, số, dấu chấm, gạch ngang hoặc gạch dưới.',form.elements.login)
  for(const value of [login,email]){
    const match=loginAccount(value)
    if(match&&match.account!==account)return formError(form,'Mã hoặc email đã được sử dụng.',form.elements[value===login?'login':'email'])
  }
  const duplicate=names.some((n,j)=>i!==j&&n.toLowerCase()===name.toLowerCase())
  const uniqueName=duplicate?name+' ('+login+')':name
  if(names.some((n,j)=>i!==j&&n.toLowerCase()===uniqueName.toLowerCase()))return formError(form,'Tên hiển thị này đã có, vui lòng thêm mã phân biệt.',form.elements.fullName)
  if(creating){
    names.push(uniqueName)
    const file={account:{password:demoPassword},locked:false}
    if(!teacher)Object.assign(file,{paid:[false,false,false],note:'',complete:false,subjects:curriculum.map(()=>({state:2,grade:''}))})
    files.push(file)
    if(!teacher&&data.initialGroup!=='')enroll(i,Number(data.initialGroup))
  }else renamePerson(teacher,i,uniqueName)
  Object.assign(files[i].account,{login,email})
  files[i].phone=data.phone.trim()
  go((teacher?'faculty/':'learner/')+i)
}

const officeActions={
  manageMovement(i){
    const id=enrolled(learners[i])[0]
    if(id!=null)movementDialog(+i,id,true)
  },
  setTeacherPassword:i=>teacherPasswordDialog(+i),
  editClass:i=>classEditor({id:+i}),
  deleteClass:i=>deleteClassPrompt(+i),
  confirmDeleteClass:i=>deleteClass(+i),
  createCohort:()=>createCohort(),
  exportCohorts:()=>writeCohorts(),
  planClass:(i,subject)=>planClass(i,subject),
  finishClass:i=>finishClass(+i),
  confirmFinish:i=>confirmFinish(+i),
  historyLog:i=>showHistory(i),
  resetFilters:()=>resetLearnerFilter(),
  importRoster:()=>importRoster(),
  exportRoster:()=>writeRoster(false),
  templateRoster:()=>writeRoster(true),
  confirmRoster:()=>confirmRoster(),
  newStudent(group){personEditor(false,undefined,group)},
  newTeacher(){personEditor(true)},
  editStudent(i){personEditor(false,+i)},
  editTeacher(i){personEditor(true,+i)},
  toggleTeacher(i){
    const file=teacherFiles[i]
    file.locked=!file.locked
    render()
    notify(file.locked?'Đã khóa đăng nhập. Các lớp đã phân công vẫn được giữ.':'Đã mở khóa tài khoản.')
  },
  resetDemoPassword(role,i){
    const file=role==='student'&&studentFiles[i]
    if(!file)return
    file.account.password=demoPassword
    notify('Đã đặt lại mật khẩu demo thành '+demoPassword+'.')
  },
  assignTeacher(i){
    const choices=activeGroupChoices().filter(([id])=>groups[id].teacher!==instructors[i]).map(([id,name])=>[id,name+' — '+groups[id].teacher])
    if(!choices.length)return notify('Giảng viên đã phụ trách tất cả lớp.')
    showDialog('Phân lớp cho '+instructors[i],`<form id="assignTeacher" data-index="${i}">
      <label>Lớp và giảng viên hiện tại${picker('targetGroup',choices,choices[0][0],'Lớp giảng dạy')}</label>
      <small>Khi lưu, ${esc(instructors[i])} sẽ thay giảng viên phụ trách lớp đã chọn.</small>
      ${scheduleWarning()}
      <button class="primary">Lưu phân công</button></form>`)
  },
  enrollStudent(i){
    const choices=availableGroups(+i)
    if(!choices.length)return notify('Học viên đã có trong tất cả lớp.')
    showDialog('Xếp lớp cho '+learners[i],`<form id="enrollStudent" data-index="${i}">
      <label>Lớp hoặc khóa học${picker('targetGroup',choices,choices[0][0],'Lớp hoặc khóa học')}</label>
      <button class="primary">Xếp lớp</button></form>`)
  },
  editFees(i){
    const file=studentFiles[i]
    showDialog('Đợt đóng học phí',`<form id="editFees" data-index="${i}">
      <strong>${esc(learners[i])} · ${learnerCode(i)}</strong>
      ${file.paid.map((paid,n)=>`<label class="fee-check"><input type="checkbox" name="paid${n}" ${paid?'checked':''}>Đợt ${n+1} đã đóng</label>`).join('')}
      <label>Ghi chú đối chiếu Sheet<textarea name="note" rows="2" maxlength="400">${esc(file.note)}</textarea></label>
      <button class="primary">Lưu học phí</button></form>`)
  },
  editProgress(i){
    const file=studentFiles[i]
    if(!hasProgram(+i))return
    showDialog('Điều chỉnh lộ trình',`<form id="editProgress" data-index="${i}">
      <div><strong>${esc(learners[i])} · ${learnerCode(i)}</strong><small>${esc(groups[professionalProgram].name)}</small></div>
      <div class="office-subjects">${file.subjects.map((item,n)=>{
        const name=curriculum[n].name
        return `<div class="office-subject"><strong>${esc(name)}</strong>
          ${picker('state'+n,progressLabels.map((label,value)=>[value,label]),item.state,'Trạng thái '+name)}
          <input type="number" name="grade${n}" min="0" max="10" step="0.1" aria-label="Điểm ${esc(name)}" placeholder="Điểm" value="${item.grade.replace(',','.')}"></div>`
      }).join('')}</div>
      <label>Trạng thái khóa học${picker('completion',[['studying','Đang học'],['complete','Đã hoàn thành khóa']],file.complete?'complete':'studying','Trạng thái khóa học')}</label>
      <small>Nhập kết quả theo Sheet. Điểm có thể để trống. Xếp lớp riêng để cấp quyền học trên LMS.</small>
      <button class="primary">Lưu lộ trình</button></form>`)
  }
}
function saveOfficeForm(form,data){
  if(demoRole!=='office')return
  const i=Number(form.dataset.index)
  const file=studentFiles[i]
  switch(form.id){
    case 'personEditor':return savePerson(form,data)
    case 'assignTeacher':{
      if(teacherFiles[i].locked)return notify('Tài khoản giảng viên đã bị khóa.')
      const target=Number(data.targetGroup)
      if(!checkClassSchedule(form,target,{...groups[target],teacher:instructors[i]}))return
      groups[target].teacher=instructors[i]
      break
    }
    case 'enrollStudent':
      enroll(i,Number(data.targetGroup))
      break
    case 'editFees':
      logFeeChanges(i,data)
      file.paid=file.paid.map((_,n)=>data['paid'+n]==='on')
      file.note=data.note.trim()
      break
    case 'editProgress':
      if(!hasProgram(i))return
      logProgramChanges(i,data)
      file.subjects=file.subjects.map((entry,n)=>({
        ...entry,state:Number(data['state'+n]),grade:data['grade'+n].replace('.',',')
      }))
      file.complete=data.completion==='complete'
      break
  }
  render()
  notify('Đã lưu trong phiên demo.')
}

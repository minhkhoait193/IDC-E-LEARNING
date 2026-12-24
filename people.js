const learnerCode = i=>studentFiles[i].account.login
const enrolled = name=>groups.map((g,i)=>i).filter(i=>!groups[i].closed&&groups[i].members.includes(name))
const normalizeText = text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim()
const initials = name=>esc(name.split(/\s+/).slice(-2).map(s=>s[0]).join('').toUpperCase())
function filterBox(placeholder){
  return `<input class="filterbox" type="search" aria-label="${placeholder}" placeholder="${placeholder}…">`
}
function historyFor(index){
  if(!hasProgram(index)||(activeRole==='student'&&!classEnabled(index,professionalProgram)))return []
  return studentFiles[index].subjects.flatMap((entry,i)=>entry.state===0?
    [{name:curriculum[i].name,date:entry.date,mark:entry.grade,index:i}]:[])
}
function submissionRows(id,name,teacher=false){
  return inClass(id).map(t=>{
    const index=t.submissions.findIndex(s=>s.name===name), s=t.submissions[index]
    const detail=`<span class="grow"><strong>${esc(t.name)}</strong><small>Buổi ${t.lesson+1} · ${s?'Nộp '+s.stamp:'Hạn '+dateText(t.date)+' · '+t.time}</small></span>`+
      (s?lateTag(s)||badge(s.feedback?'Đã nhận xét':'Đã nộp','green'):overdue(t)?badge('Quá hạn','rose'):badge('Chưa nộp','amber'))
    if(activeRole==='student')return link('task/'+t.id,detail,'row','ChevronRight')
    if(activeRole==='office')return link('officeTask/'+t.id,detail,'row','ChevronRight')
    return teacher&&s?link('review/'+t.id+(s?'/'+index:''),detail,'row','ChevronRight'):`<div class="row">${detail}</div>`
  }).join('')||empty('Chưa giao bài tập.')
}
function learnerReport(index,quick=false){
  const name=learners[index], past=historyFor(index)
  const ids=enrolled(name).filter(id=>activeRole!=='student'||classEnabled(index,id))
  const due=tasks.filter(t=>t.published&&ids.includes(t.group)&&classEnabled(index,t.group))
  const left=due.filter(t=>!t.submissions.some(s=>s.name===name))
  const late=left.filter(t=>overdue(t)).length
  const identity=`<div class="inline identity"><span class="avatar">${initials(name)}</span><div class="grow"><h2>${esc(name)}</h2><small>Mã học viên ${learnerCode(index)}<br>${esc(studentFiles[index].account.email)}<br>${esc(studentFiles[index].phone)}</small></div></div>`
  const editable=activeRole==='office'
  const paused=enrolled(name).filter(id=>pausedMemberships.has(membershipKey(index,id)))
  const controls=editable?`<div class="inline profile-controls">${action('editStudent:'+index,'Sửa hồ sơ','secondary')}${link('accounts/'+index,'Tài khoản','secondary','')}${action('enrollStudent:'+index,'Xếp lớp','link')}</div>`:''
  const counts=`<div class="figures"><div><b>${past.length}</b>Môn xong</div><div><b>${ids.length}</b>Lớp đã xếp</div><div><b>${due.length-left.length}/${due.length}</b>Đã nộp</div></div>`+
    (!due.length?badge('Chưa có bài tập','neutral'):left.length?badge(left.length+' bài chưa nộp · '+late+' quá hạn',late?'rose':'amber'):badge('Đã nộp đủ bài','green'))
  const completed=past.map(item=>`<div class="row"><div class="grow"><strong>${item.name}</strong><small>${item.date?dateText(item.date):"Theo Sheet"}</small></div>${badge(item.mark?item.mark+' / 10':'Hoàn thành','green')}</div>`).join('')||empty('Chưa có môn hoàn thành.')
  if(quick)return identity+counts+`<p>Lớp đã xếp</p>${ids.map(id=>`<div class="row"><strong class="grow">${esc(groups[id].name)}</strong>${studyStatusBadge(pausedMemberships.get(membershipKey(index,id)))||'<b>'+stats(id,name).percent+'%</b>'}</div>`).join('')}${link('learner/'+index,'Xem chi tiết','primary','ArrowRight')}`
  const {fees,program}=studyPanel(index,editable)
  return `<div class="split"><div>${editable?program:''}${ids.map(id=>{
    const g=groups[id]
    const state=pausedMemberships.get(membershipKey(index,id))
    return `<section class="panel inset">${section(esc(g.name),state?studyStatusBadge(state):id===professionalProgram&&studentFiles[index].complete?badge('Đã hoàn thành','green'):badge('Đã xếp lớp','blue'))}<div class="inline"><small class="grow">${esc(g.code)} · Giảng viên ${esc(g.teacher)}</small>${editable?movementButton(index,id):''}</div>${scoreBadge(id,name)}${meter(id,name,true)}
      <details class="person" ${id===officeGroup||activeRole==='student'?'open':''}><summary><b class="grow">Tình hình nộp bài</b>${icon('ChevronDown')}</summary>${submissionRows(id,name)}</details>
      <details class="person"><summary><b class="grow">Lịch sử mở học liệu</b>${icon('ChevronDown')}</summary>
        ${materials(id).map(r=>`<div class="row"><span class="grow"><strong>${esc(r.title)}</strong><small>Buổi ${r.lesson+1} · ${kinds[r.kind]}</small></span>${r.readers.has(name)?badge('Đã mở','green'):badge('Chưa mở','neutral')}</div>`).join('')||empty('Chưa có học liệu.')}
      </details>${activeRole==='student'?link(studentClassRoute(id),id===professionalProgram?'Xem các môn':'Vào lớp'):''}</section>`
  }).join('')||empty(editable?'Chọn Xếp lớp để thêm khóa hoặc lớp học.':'Chưa có lớp đang học.')}</div>
  <div class="bio"><section class="panel inset">${identity}${counts}${controls}
    ${paused.length?`<div class="study-management"><strong>Lớp đang tạm dừng</strong>${paused.map(id=>`<div class="study-management-row">
      ${studyStatusBadge(pausedMemberships.get(membershipKey(index,id)))}
      <small><strong>${esc(groups[id].code)}</strong> · ${esc(groups[id].name)}</small></div>`).join('')}</div>`:''}</section>
    ${fees}${editable?'':program}
    ${activeRole==='student'&&index===0?receiptList():''}
    ${activeRole==='student'&&studentHasClass(professionalProgram)?`<section>${section('Môn đã hoàn thành',link('path','Bảng điểm'))}<div class="panel list">${completed}</div></section>`:''}
  </div></div>`
}
function personal(){
  const role=roles[activeRole]
  const top=title('Hồ sơ cá nhân',action('roles','Đổi vai trò'),[role.nav[0][0],role.area])
  if(activeRole==='student')return top+learnerReport(studentIndex)
  const teacher=activeRole==='teacher',list=teacher?teaching():groups.map((g,i)=>[i,g.name])
  return top+`<div class="split equal"><section class="panel inset"><div class="inline identity"><span class="avatar">${initials(role.user)}</span><div class="grow"><h2>${role.user}</h2><small>${role.name} · ${teacher?esc(teacherFiles[teacherIndex].account.login):'GDV001'}</small></div></div>
    <p>${teacher?esc(teacherFiles[teacherIndex].account.email):'maivy@example.com'}</p>${link(role.nav[0][0],role.nav[0][2])}</section>
    <section>${section(teacher?'Lớp phụ trách':'Lớp quản lý')}<div class="panel list">${list.map(([id,name])=>link((teacher?'studio/':'members/')+id,thumb(groups[id].art)+`<span class="grow"><strong>${esc(name)}</strong><small>${esc(groups[id].code)} · ${groups[id].members.length} học viên</small></span>`,'row','ChevronRight')).join('')||empty('Chưa có lớp.')}</div></section></div>`
}
function learner(){
  if(!learners[param])return officeDetails()
  const status=badge(...accountLabels[demoAccountStatus(param)])
  const edit=hasProgram(param)?action('editProgress:'+param,'Điều chỉnh lộ trình','primary'):''
  const movement=enrolled(learners[param]).length?action('manageMovement:'+param,icon('CalendarClock')+'Bảo lưu / tạm nghỉ','secondary study-action'):''
  return title('Hồ sơ học viên',`<div class="inline">${status}${movement}${historyButton(param)}${edit}</div>`,['accounts','Học viên'])+learnerReport(param)
}
function rosterRow(name){
  const i=learners.indexOf(name),code=learnerCode(i),s=stats(officeGroup,name)
  return `<div class="row member" data-match="${esc(name+' '+code)}"><span class="avatar">${initials(name)}</span>
    <span class="grow"><strong>${esc(name)}</strong><small>${code} · ${s.done}/${s.work} bài đã nộp</small>
    ${pausedMemberships.has(membershipKey(i,officeGroup))?`<span class="study-states">${studyStatusBadge(pausedMemberships.get(membershipKey(i,officeGroup)))}</span>`:''}
    ${groups[officeGroup].sources?.length?`<small>${esc(groups[officeGroup].sources.filter(j=>cohorts[j].students.includes(i)).map(j=>cohorts[j].code).join(' · ')||'Xếp riêng')}</small>`:''}</span>
    <div class="inline">${action('quick:'+i,icon('Eye')+'Xem nhanh','quiet')}${link('learner/'+i,'Xem chi tiết','secondary','ChevronRight')}</div></div>`
}
function officeTask(){
  const task=tasks.find(t=>t.id===param&&t.published)
  if(!task||groups[task.group].deleted)return office()
  const g=groups[task.group]
  officeGroup=task.group
  return title(task.name,badge(esc(g.code),'blue'),['members/'+task.group,g.name])+
    `<section class="panel inset">${section('Tình hình nộp bài',filterBox('Tìm học viên'))}
    <p>Buổi ${task.lesson+1} · Hạn ${dateText(task.date)}, ${task.time} · ${currentSubmissions(task).length}/${g.members.length} đã nộp</p>
    ${g.members.map(name=>{
      const item=task.submissions.find(s=>s.name===name)
      return `<a class="row" data-match="${esc(name)}" href="#learner/${learners.indexOf(name)}"><span class="grow"><strong>${esc(name)}</strong><small>${item?.stamp||''}</small></span>${item?lateTag(item)||badge('Đã nộp','green'):overdue(task)?badge('Quá hạn','rose'):badge('Chưa nộp','amber')}${icon('ChevronRight')}</a>`
    }).join('')||empty('Chưa có học viên.')}</section>`
}
function searchResults(value){
  const query=normalizeText(value),items=[]
  const teacher=activeRole==='teacher',office=activeRole==='office'
  const ids=office?groups.flatMap((g,i)=>g.deleted?[]:[i]):(teacher?teaching():myClasses()).map(([i])=>i)
  function add(route,glyph,name,description){
    if(normalizeText(name+' '+description).includes(query))
      items.push(link(route,icon(glyph)+`<span class="grow"><strong>${esc(name)}</strong><small>${esc(description)}</small></span>`,'row','ChevronRight'))
  }
  ids.forEach(id=>{
    const g=groups[id]
    const route=office?officeClassRoute(id):teacher?'studio/'+id:studentClassRoute(id)
    const details=id===professionalProgram&&!teacher?curriculum.length+' môn học':'Lớp '+g.code+' · '+g.teacher
    add(route,'GraduationCap',g.name,details)
  })
  if(office)cohorts.forEach((c,i)=>add('cohort/'+i,'Route',c.code,tracks[c.track].name))
  if(office)instructors.forEach((name,i)=>add('faculty/'+i,'UserRoundCheck',name,'Giảng viên · '+teacherFiles[i].account.login))
  if(teacher||office)learners.forEach((name,i)=>{
    const classes=enrolled(name).filter(id=>ids.includes(id))
    if(office)add('learner/'+i,'Users',name,learnerCode(i)+' · '+classes.map(id=>groups[id].code).join(', '))
    if(teacher)classes.forEach(id=>add('tracking/'+id+'/'+i,'Users',name,learnerCode(i)+' · '+groups[id].code))
  })
  for(const t of tasks){
    if(!ids.includes(t.group)||(!teacher&&!t.published))continue
    const g=groups[t.group]
    add(office?'officeTask/'+t.id:teacher?(t.published?'review/':'create/')+t.id:'task/'+t.id,'ClipboardList',t.name,(t.published?'Bài tập':'Bản nháp')+' · '+g.code+' · Buổi '+(t.lesson+1))
  }
  if(!office)resources.filter(r=>ids.includes(r.group)&&(teacher||!r.draft)).forEach(r=>add((teacher?'studio/':'course/')+r.group+'/'+r.lesson,'BookOpen',r.title,kinds[r.kind]+' · '+groups[r.group].code+' · Buổi '+(r.lesson+1)))
  if(!teacher&&!office)historyFor(studentIndex).forEach(({name,index})=>add('grade/'+index,'FileCheck2',name,'Môn đã hoàn thành'))
  $('#matches').innerHTML=items.join('')||empty('Không tìm thấy kết quả phù hợp.')
}
const peopleActions={
  profile(){go('profile/'+Object.keys(roles).indexOf(activeRole))},
  quick(i){showDialog('Xem nhanh',learnerReport(+i,true))},
  search(){
    showDialog('Tìm kiếm',`<input type="search" id="query" aria-label="Tìm kiếm" placeholder="${activeRole==='student'?'Môn học, bài tập, học liệu…':'Lớp, học viên, bài tập…'}"><div id="matches"></div>`)
    searchResults('')
    $('#query').focus()
  }
}
document.addEventListener('input',e=>{
  if(e.target.id==='query')searchResults(e.target.value)
  if(e.target.matches('.filterbox')){
    if(e.target.closest('.learner-filters'))return refreshLearnerPager($('[data-pagination="directory"]'),true)
    if(e.target.closest('.member-filter'))return refreshLearnerPager($('[data-pagination="members"]'),true)
    const rows=[...document.querySelectorAll('[data-match]')]
    rows.forEach(row=>row.hidden=!normalizeText(row.dataset.match).includes(normalizeText(e.target.value)))
    let message=$('#noMatch')
    if(!message){
      message=document.createElement('p')
      message.id='noMatch'
      message.textContent='Không tìm thấy kết quả phù hợp.'
      e.target.parentElement.after(message)
    }
    message.hidden=rows.some(row=>!row.hidden)
    if(e.target.closest('.board-head')){
      const visible=rows.filter(row=>!row.hidden).length
      $('.board-info strong').textContent=visible+' khóa · '+(document.querySelectorAll('.plan-grid thead th').length-1)+' môn'
    }
  }
})
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&demoRole&&!dialog.open){e.preventDefault();peopleActions.search()}
  if(e.key==='Enter'&&e.target.id==='query')$('#matches a')?.click()
})

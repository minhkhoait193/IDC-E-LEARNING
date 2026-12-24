const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const main = $('main')
const profile = $('#profile')
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`
const badge = (label,tone='') => `<span class="badge ${tone}">${label}</span>`
const link = (route,label,kind='link',glyph='ArrowUpRight') => `<a class="${kind}" href="#${route}">${label}${glyph?icon(glyph):''}</a>`
const action = (key,label,kind='secondary') => `<button type="button" class="${kind}" data-act="${key}">${label}</button>`
const section = (title,extra='') => `<div class="section"><h2>${title}</h2>${extra}</div>`
const thumb = art => `<span class="art ${art}" aria-hidden="true"></span>`
const empty = message => `<p class="empty">${message}</p>`
const dateText = iso => iso.split('-').reverse().join('/')
const dateISO = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const dayGap = iso => (Date.parse(iso)-Date.parse(today))/86400000
const options = (items,selected) => items.map(([id,name])=>`<option value="${id}" ${String(id)===String(selected)?'selected':''}>${esc(name)}</option>`).join('')
const picker = (id,items,value,label) => `<select aria-label="${label}" id="${id}" name="${id}">${options(items,value)}</select>`
const dateLabel = 'Thứ Bảy, 19 tháng 12 năm 2026'
let student = roles.student.user
const myClasses = () => groups.map((g,i)=>[i,g.name]).filter(([i])=>studentHasClass(i))
const teaching = () => groups.map((g,i)=>[i,g.name]).filter(([i])=>!groups[i].closed&&groups[i].teacher===roles.teacher.user)
const visibleTasks = () => tasks.filter(t=>t.published && studentHasClass(t.group))
const mine = t => t.submissions.find(s=>s.name===student)
const pending = list => list.filter(t=>!mine(t)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
const currentLesson = group => group.schedule.reduce((recent,s,i)=>s&&s.date<=today&&(recent<0||s.date+s.start>group.schedule[recent].date+group.schedule[recent].start)?i:recent,-1)
const headings = {home:'Chào buổi sáng, An!', classes:'Lớp của tôi',calendar:'Lịch học',tasks:'Bài tập',path:'Lộ trình học tập',teach:'Lớp được giao',create:'Giao bài tập',review:'Nhận xét bài nộp',office:'Quản lý lớp học',members:'Thành viên lớp',assign:'Phân công giảng viên'}
let activeRole, page, param, sub
let lastStudentClass
let taskGroup='all', taskFilter='all', pathFilter='all', officeGroup=0
let selectedDay=today, calendarGroup='all'
let noticeTimer
function notify(message){
  if(dialog.open){
    let error=dialog.querySelector('[role="alert"]')
    if(!error){
      error=document.createElement('p')
      error.setAttribute('role','alert')
      error.className='urgent'
      dialog.append(error)
    }
    error.textContent=message
    error.hidden=false
    return
  }
  $('#toast').dataset.route=location.hash
  $('#toast').textContent=message
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>$('#toast').textContent='',3600)
}
function showDialog(title,body){
  dialog.innerHTML=`<div class="section"><h2 id="dialogTitle">${esc(title)}</h2><button aria-label="Đóng" data-act="close">${icon('X')}</button></div>${body}`
  if(!dialog.open) dialog.showModal()
}
function themeLabel(){
  const dark=document.documentElement.dataset.theme==='dark'
  const button=$('#theme')
  button.title=dark?'Chuyển sang giao diện sáng':'Chuyển sang giao diện tối'
  button.setAttribute('aria-label',button.title)
  button.innerHTML=icon(dark?'Sun':'Moon')+`<span>${dark?'Light':'Dark'}</span>`
}
function railLabel(){
  const collapsed=document.documentElement.classList.contains('compact'),button=$('#collapse')
  button.title=collapsed?'Mở rộng thanh bên':'Thu gọn thanh bên'
  button.setAttribute('aria-label',button.title)
  button.setAttribute('aria-expanded',String(!collapsed))
}
function frame(){
  document.body.dataset.page=page
  railLabel()
  const {name,area,user,nav}=roles[activeRole]
  const selected={course:'classes',program:'classes',manageProgram:'office',grade:'path',old:'path',task:'tasks',studio:'teachingClasses',tracking:'teachingClasses',compose:'create',learner:'accounts',members:'office',marks:'teachingClasses',report:'teachingClasses',officeReport:'office',officeTask:'office',cohorts:'office',cohort:'office',archive:'office'}[page]||page
  $('#roleName').textContent=name
  $('.context').innerHTML=icon('GraduationCap')+area
  document.querySelectorAll('.brand').forEach(a=>a.href='#'+nav[0][0])
  $('nav').innerHTML=nav.map(([route,glyph,label,short])=>{
    const count=route==='tasks'?pending(visibleTasks()).length:0
    return `<a title="${label}" aria-label="${label}" href="#${route}" ${route===selected?'aria-current="page"':''}>${icon(glyph)}<span>${label}</span><small>${short||label}</small>${count?'<b>'+count+'</b>':''}</a>`
  }).join('')
  profile.innerHTML=`<span class="avatar">${user.split(' ').map(part=>part[0]).join('')}</span><span>${user}<small>${name}</small></span>`
  profile.setAttribute('aria-label','Hồ sơ cá nhân · '+user)
  themeLabel()
}
function title(label,other='',back=''){
  document.title=label+' · IDC E-learning'
  return (back?link(back[0],icon('ArrowLeft')+back[1],'back',''):'')+`<div class="title"><h1>${esc(label)}</h1>${other}</div>`
}
function coverUrl(key){
  return key!=='studio'&&Object.hasOwn(courseCovers,key)?'assets/art/'+key+'.webp':'assets/studio.webp'
}
function courseCover(key){
  return `<img class="course-cover" src="${coverUrl(key)}" alt="" decoding="async">`
}
function coverPicker(selected='studio',label='Ảnh bìa lớp'){
  return `<label class="cover-picker"><img src="${coverUrl(selected)}" alt="">
    <span>${label}${picker('cover',Object.entries(courseCovers),selected,label)}</span></label>`
}
const studentClassRoute=id=>(id===professionalProgram?'program/':'course/')+id
const officeClassRoute=id=>(id===professionalProgram&&!groups[id].closed?'manageProgram/':'members/')+id
function hero(id,detail=false){
  const g=groups[id],lesson=currentLesson(g)
  if(lesson<0) return ''
  return `<div class="hero"><img class="hero-art" src="${coverUrl(g.cover)}" alt=""><div class="hero-inner">
    <div class="hero-label">${detail?'Lớp '+esc(g.code):icon('BookOpen')+'Tiếp tục học'}</div>
    ${detail?'<strong>':'<h2>'}${esc(detail?g.name:g.lessons[lesson])}${detail?'</strong>':'</h2>'}
    <p>${detail?'Giảng viên '+esc(g.teacher):esc(g.name)+'&nbsp;· Buổi&nbsp;'+(lesson+1)}</p>
    ${action('lesson:'+id+':'+lesson,(detail?'Mở học liệu':'Học tiếp')+icon('ArrowRight'),'primary')}</div></div>`
}
function sessionRow({id,i,g,start,end,room}){
  return link('course/'+id+'/'+i,`<div class="grow"><strong>${esc(g.code)} · ${esc(g.lessons[i])}</strong><small>${icon('Clock3')}${start} – ${end} ${icon('MapPin')}Phòng ${esc(room)}</small></div>`,'session','ChevronRight')
}
function dueRow(t){
  const gap=dayGap(t.date), date=dateText(t.date)
  const status=mine(t)?'':overdue(t)?'Quá hạn':gap===0?'Hôm nay':gap===1?'Ngày mai':''
  return link('task/'+t.id,`<span class="datebox deadline-date">${date.slice(0,2)}<small>Thg ${date.slice(3,5)}</small></span>
    <span class="grow"><strong>${esc(t.name)}</strong><small>${esc(groups[t.group].code)} <span aria-hidden="true">·</span> ${t.time}
      ${status?`<span class="${overdue(t)?'urgent':'deadline-status'}"> · ${status}</span>`:''}</small></span>`,'row','ChevronRight')
}
function home(){
  const classes=myClasses(), work=visibleTasks(), due=pending(work)
  const started=classes.filter(([i])=>currentLesson(groups[i])>=0)
  const next=started.find(([i])=>i===lastStudentClass)??started[0]
  const currentSessions=sessions(classes).filter(s=>s.date===today)
  const reviewed=work.filter(t=>mine(t)?.feedback).sort((a,b)=>b.date.localeCompare(a.date))
  return title('Chào buổi sáng, '+student.split(' ')[0]+'!',`<span class="date">${icon('CalendarDays')}${dateLabel}</span>`)+`
  <div class="home-layout">
    ${next?hero(next[0]):''}
    <section class="home-deadlines panel list">${section('Bài cần nộp',link('tasks','Tất cả bài tập'))}
      ${due.slice(0,3).map(dueRow).join('')||empty(work.length?'Bạn đã nộp đủ bài.':'Chưa có bài tập.')}
      ${work.length?`<p class="home-submissions">Đã nộp <b>${work.length-due.length}/${work.length}</b> bài tập</p>`:''}</section>
    <section class="home-feedback">${section('Nhận xét của giảng viên')}
      <div class="panel list">${reviewed.slice(0,3).map(t=>link('task/'+t.id,`
        <span class="course-icon">${icon('MessageSquareText')}</span>
        <span class="grow"><strong>${esc(t.name)}</strong><small>${esc(mine(t).feedback)}</small></span>`,'row','ChevronRight')).join('')||empty('Chưa có nhận xét.')}</div></section>
    <section class="home-today">${section('Buổi học hôm nay',link('calendar','Lịch học'))}
      ${currentSessions.map(sessionRow).join('')||`<div class="panel list">${empty('Hôm nay bạn không có buổi học.')}</div>`}</section>
  </div>`
}
function classesPage(){
  const active=myClasses(),rest=enrolled(student).filter(id=>!classEnabled(studentIndex,id))
  if(!active.length&&!rest.length)return accessPage('unassigned')
  const suspended=rest.length?`<section class="panel inset paused-classes">
    ${section('Lớp đang tạm dừng')}<small>Tiến độ được giữ lại. Liên hệ giáo vụ khi bạn muốn học lại.</small>
    ${rest.map(id=>`<div class="row" data-match="${esc(groups[id].name+' '+groups[id].code+' '+groups[id].teacher)}">
      <span class="grow">${esc(groups[id].code)} · ${esc(groups[id].name)}</span>
      ${studyStatusBadge(pausedMemberships.get(membershipKey(studentIndex,id)))}</div>`).join('')}</section>`:''
  return title(headings.classes,filterBox("Tìm lớp học"))+`<div class="cards">${active.map(([id])=>{
    const g=groups[id]
    const program=id===professionalProgram
    const info=program?`${curriculum.length} môn học`:'Giảng viên '+esc(g.teacher)
    return `<a data-match="${esc(g.name+' '+g.code+' '+g.teacher)}" class="panel course" href="#${studentClassRoute(id)}">${courseCover(g.cover)}
      <div class="inset">${badge(esc(g.code),'blue')}<h2>${esc(g.name)}</h2><p>${info}</p>
        ${program?'':meter(id)}<span class="primary">${program?'Xem các môn':'Vào lớp'} ${icon('ArrowRight')}</span></div></a>`
  }).join('')}</div>`+suspended
}
function taskStatus(t){
  if(uncertainSubmissions.has(t.id))return badge('Chưa có xác nhận','amber')
  const s=mine(t)
  if(s) return lateTag(s)||badge(s.feedback?'Có nhận xét':'Đã nộp','green')
  if(overdue(t))return badge('Quá hạn','rose')
  return badge('Chưa nộp',dayGap(t.date)<=2?'rose':'amber')
}
function tasksPage(){
  let list=visibleTasks().filter(t=>taskGroup==='all'||t.group===Number(taskGroup))
  const submitted=list.filter(mine)
  list=taskFilter==='late'?submitted.filter(t=>mine(t).late):taskFilter==='done'?submitted:taskFilter==='pending'?pending(list):[...pending(list),...submitted]
  return title(headings.tasks,filterBox('Tìm bài tập'))+`<div class="filters">${picker('taskGroup',[['all','Tất cả môn'],...myClasses()],taskGroup,'Môn học')}
    ${picker('taskFilter',[['all','Tất cả trạng thái'],['pending','Chưa nộp'],['done','Đã nộp'],['late','Nộp muộn']],taskFilter,'Trạng thái')}</div>
    <div class="panel table"><div class="task header-row"><span>Bài tập</span><span>Hạn nộp</span><span>Trạng thái</span><span>Thao tác</span></div>
    ${list.map(t=>{
      const g=groups[t.group],gap=dayGap(t.date)
      const urgency=mine(t)?'':overdue(t)?'Đã qua hạn':gap===0?'Hôm nay':gap===1?'Ngày mai':'Còn '+gap+' ngày'
      return `<a class="task" data-match="${esc(t.name+' '+g.code+' '+g.name)}" href="#task/${t.id}"><div class="inline">${thumb(g.art)}<div><strong>${esc(t.name)}</strong><small>${esc(g.code)} · ${esc(g.name)} · Buổi ${t.lesson+1}</small><small>${t.mode==='text'?'Trả lời trực tuyến':'Nộp PDF'}</small></div></div>
        <span class="${!mine(t)&&gap<=2?'urgent':''}">${dateText(t.date)} · ${t.time}<small>${urgency}</small></span>
        ${taskStatus(t)}<span class="secondary">${mine(t)?.feedback?'Xem nhận xét':mine(t)?'Xem bài nộp':'Mở bài tập'}${icon('ArrowUpRight')}</span></a>`
    }).join('')||empty('Không có bài tập khớp bộ lọc.')}</div>`
}
function fileLink(file){
  return `<a class="file" href="${file.url}" download="${esc(file.filename||file.name)}">${icon('FileText')}<span class="grow">${esc(file.filename||file.name)}</span>${icon('Download')}</a>`
}
function pdfPicker(label,required=false){
  return `<label class="drop">${icon('Upload')}${label}
    <input class="sr" type="file" name="file" accept=".pdf,application/pdf" ${required?'required':''}>
    <span class="file-name">Chọn tệp từ thiết bị</span></label>`
}
function taskDetail(){
  const task=visibleTasks().find(t=>t.id===param)
  if(!task)return accessPage('denied')
  const s=mine(task),g=groups[task.group]
  return title(task.name,taskStatus(task),['course/'+task.group,g.name])+`
    <div class="split"><section class="panel inset">${section('Yêu cầu bài tập')}${badge('Buổi '+(task.lesson+1),'blue')} ${badge('Hạn '+dateText(task.date)+' · '+task.time,'rose')}
    <p class="prose">${esc(task.description)}</p>${task.attachment?section('Tệp đề bài')+fileLink(task.attachment):''}</section>
    <section class="panel inset">${section('Bài nộp của tôi')}${s&&!uncertainSubmissions.has(task.id)?meter(task.group,student,true):''}
    ${uncertainSubmissions.has(task.id)?submissionReceiptCheck(task.id):s?submissionContent(s)+'<p>Mã bài nộp '+(s.ref||'BN-0'+task.id)+' · '+s.stamp+'</p>'+section('Nhận xét')+esc(s.feedback||'Chờ giảng viên nhận xét.'):
    `<form id="submitTask">${overdue(task)?'<strong class="urgent">Đã quá hạn. Bạn vẫn có thể nộp bài và bài sẽ được ghi nhận là nộp muộn.</strong>':''}${task.mode==='text'?'<label>Câu trả lời<textarea name="answer" rows="7" required placeholder="Nhập câu trả lời của bạn…"></textarea></label>':pdfPicker('Bài làm dạng PDF',true)}
    <button class="primary" ${task.mode==='text'?'':'disabled'}>Xác nhận nộp bài</button>${submissionScenarios()}</form>`}
    </section></div>`
}
function calendar(){
  const selected=new Date(selectedDay+'T12:00:00')
  const year=selected.getFullYear(),month=selected.getMonth()
  const first=new Date(year,month,1)
  const offset=(first.getDay()+6)%7
  const count=Math.ceil((offset+new Date(year,month+1,0).getDate())/7)*7
  const allowed=id=>calendarGroup==='all'||id===Number(calendarGroup)
  const items=visibleTasks().filter(t=>allowed(t.group))
  const classes=myClasses().filter(([id])=>allowed(id))
  const timetable=sessions(classes)
  const lessonsOn=date=>timetable.filter(s=>s.date===date)
  const dueOn=date=>items.filter(t=>t.date===date)
  const days=Array.from({length:count},(_,i)=>{
    const d=new Date(year,month,1-offset+i),iso=dateISO(d)
    const classesToday=lessonsOn(iso),due=dueOn(iso)
    const notation=classesToday.map(({id})=>badge(esc(groups[id].code),'blue')).join('')+(due.length?badge(due.length+' hạn nộp','rose'):'')
    return `<button class="day ${iso===selectedDay?'chosen':''} ${d.getMonth()===month?'outside':''}" data-act="day:${iso}" aria-label="${dateText(iso)}, ${classesToday.length} buổi học, ${due.length} hạn nộp"><b>${d.getDate()}</b><span>${notation}</span></button>`
  }).join('')
  return title(headings.calendar,picker('calendarGroup',[['all','Tất cả lớp'],...myClasses()],calendarGroup,'Lịch lớp'))+
  `<div class="split"><section class="panel inset"><div class="section"><h2>Tháng ${month+1}/${year}</h2><div class="inline">
  ${action('month:-1',icon('ChevronLeft')+'<span class="sr">Tháng trước</span>','quiet')}${action('day:'+today,'Hôm nay')}${action('month:1',icon('ChevronRight')+'<span class="sr">Tháng sau</span>','quiet')}</div></div>
  <div class="month">${['T2','T3','T4','T5','T6','T7','CN'].map(d=>'<strong>'+d+'</strong>').join('')}${days}</div>
  <div class="legend">${badge('Buổi học','blue')}${badge('Hạn nộp','rose')}</div></section>
  <div><section>${section('Ngày '+dateText(selectedDay))}
  ${lessonsOn(selectedDay).map(sessionRow).join('')||empty('Không có buổi học.')}
  <div class="panel list">${dueOn(selectedDay).map(dueRow).join('')||empty('Không có bài đến hạn.')}</div></section>
  <section>${section('Hạn nộp tiếp theo')}<div class="panel list">${pending(items).filter(t=>t.date>selectedDay).slice(0,3).map(dueRow).join('')||empty('Chưa có hạn nộp tiếp theo.')}</div></section></div></div>`
}
const progressLabels=['Hoàn thành','Đang học','Chưa học']
const progressTones=['green','blue','neutral']
function subjectState(subject){
  return studentFiles[studentIndex].subjects[curriculum.indexOf(subject)].state
}
function academicRecord(i){
  const subject=curriculum[i]
  if(!subject||!studentHasClass(professionalProgram))return
  const entry=studentFiles[studentIndex].subjects[i]
  if(entry.state!==0)return
  const grade=entry.grade||(groups[subject.group]?scoreText(scoreOf(subject.group,student)):'')
  return {...subject,...entry,grade,works:studentIndex===0?subject.works||[]:[]}
}
function subjectCover(subject){
  return groups[subject.group]?.cover??subject.cover
}
function programPage(){
  const managing=page==='manageProgram'
  if(param!==professionalProgram||groups[param].deleted||(!managing&&!studentHasClass(param)))return accessPage('denied')
  const program=groups[param]
  const back=managing?['office',headings.office]:['classes',headings.classes]
  const complete=curriculum.filter(subject=>subjectState(subject)===0).length
  document.title=program.name+' · IDC E-learning'
  return link(back[0],icon('ArrowLeft')+back[1],'back','')+`
  <section class="hero program-hero">
    <img class="hero-art" src="${coverUrl(program.cover)}" alt="">
    <div class="hero-inner"><h1>${esc(program.name)}</h1>
      <p>${curriculum.length} môn học${managing?'':studentFiles[studentIndex].complete?' · Đã hoàn thành khóa':' · '+complete+' môn hoàn thành'}</p>
      ${managing?link('members/'+param,'Danh sách học viên','program-link','ChevronRight'):link('path','Lộ trình & điểm','program-link')}
    </div>
  </section>
  <section class="program-subjects">
    ${section('Môn trong khóa',filterBox('Tìm môn học'))}
    <div class="cards">${curriculum.map((subject,index)=>programSubjectCard(subject,index,managing)).join('')}</div>
  </section>`
}
function programSubjectCard(subject,index,managing){
  const group=groups[subject.group]
  const state=subjectState(subject)
  let controls=''
  if(managing){
    controls=action('editSubjectCover:'+index,icon('Eye')+'Đổi banner','secondary')
    if(group)controls+=link('members/'+subject.group,'Quản lý lớp','link')
  }else if(state===0){
    controls=link('grade/'+index+'/'+professionalProgram,'Xem điểm','secondary','ChevronRight')
  }else if(state===1&&studentHasClass(subject.group)){
    controls=link('course/'+subject.group,'Vào lớp','primary','ArrowRight')
  }
  return `<article class="panel course program-subject" data-match="${esc(subject.name+' '+(group?.code||''))}">
    ${courseCover(subjectCover(subject))}
    <div class="inset">
      ${managing?(group?badge(esc(group.code),'blue'):''):badge(progressLabels[state],progressTones[state])}
      <h3>${esc(subject.name)}</h3><p>${esc(subject.description)}</p>
      ${controls?`<div class="inline">${controls}</div>`:''}
    </div>
  </article>`
}
function pathPage(){
  if(!studentHasClass(professionalProgram))return title(headings.path)+empty('Chưa có lộ trình khóa dài hạn được cấp quyền.')
  const records=curriculum.map((subject,i)=>{
    const state=subjectState(subject)
    const mark=groups[subject.group]&&studentHasClass(subject.group)?scoreOf(subject.group,student):null
    return {...subject,i,state,mark,grade:studentFiles[studentIndex].subjects[i].grade}
  })
  const counts=progressLabels.map((_,i)=>records.filter(r=>r.state===i).length)
  const percent=counts[0]*100/records.length
  return title(headings.path)+`<div class="path-panel"><h2>Thiết kế đồ họa chuyên nghiệp</h2><p>${studentFiles[studentIndex].complete?'Đã hoàn thành khóa':'Tiến độ toàn chương trình'}</p>
    <div class="section"><b>${counts[0]} / ${records.length} môn hoàn thành</b><strong>${percent.toLocaleString('vi-VN',{maximumFractionDigits:1})}%</strong></div>
    <progress value="${counts[0]}" max="${records.length}" aria-label="Số môn đã hoàn thành"></progress>
    <div class="counts">${progressLabels.map((label,i)=>`<div><b>${counts[i]}</b>${label}</div>`).join('')}</div></div>
    <section>${section('Môn trong chương trình',picker('pathFilter',[['all','Tất cả trạng thái'],...progressLabels.map((l,i)=>[i,l])],pathFilter,'Lọc theo trạng thái'))}
    <div class="panel table"><div class="subject header-row"><span>Môn học</span><span>Trạng thái</span><span>Điểm môn</span></div>
    ${records.filter(r=>pathFilter==='all'||r.state===Number(pathFilter)).map(({name,glyph,grade,mark,i,group,state})=>{
      const tone=progressTones[state]
      const content=`<strong class="inline"><i class="tile ${tone}">${icon(glyph)}</i>${name}</strong>${badge(progressLabels[state],tone)}<b>${grade?grade+' / 10':mark!=null?scoreText(mark)+' / 10':'—'}</b>`
      if(state===2||(state===1&&!studentHasClass(group)))return '<div class="subject">'+content+'</div>'
      return link(state===0?'grade/'+i:'course/'+group,content,'subject','ChevronRight')
    }).join('')}</div></section>`
}
function grades(){
  const subject=academicRecord(param)
  if(!subject)return pathPage()
  const {name,grade,date,works}=subject
  const back=sub===professionalProgram&&studentHasClass(sub)?['program/'+sub,'Môn trong khóa']:['path','Lộ trình & điểm']
  return title(name,'',back)+`<div class="panel inset">${badge('Hoàn thành','green')}
    <p>Điểm tổng kết</p><div class="grade">${grade&&grade!=='—'?grade+' <span>/ 10</span>':'Chưa nhập điểm'}</div>${date?'<small>Công bố ngày '+dateText(date)+'</small>':''}</div>
    <section>${section('Điểm và bài đã nộp')}<div class="panel table">
    ${works.map(([label,score,date],idx)=>link('old/'+param+'/'+idx,`
      <span class="inline">${thumb(['color','grid','shape'][idx])}<span><strong>${label}</strong><small>Đã nộp ${dateText(date)}</small></span></span>
      ${badge(score+' / 10','green')}<span class="secondary">Xem bài đã nộp ${icon('ArrowUpRight')}</span>`,'work','')).join('')||empty('Chưa có bài nộp trên LMS.')}</div></section>`
}
function oldSubmission(){
  const subject=academicRecord(param),entry=subject?.works?.[sub]
  if(!entry)return pathPage()
  const [label,score,date,slug,feedback]=entry
  const file={url:'assets/'+slug+'.pdf',name:slug+'.pdf'}
  return title('Bài tập đã nộp','',['grade/'+param,subject.name+' · Bảng điểm'])+`
  <div class="split"><section class="panel inset">${section(label,badge('Đã nộp','green'))}<small>${dateText(date)} · 20:16</small>
    <a class="preview" href="${file.url}" target="_blank" rel="noopener"><small>${label}</small><strong>${slug==='bang-mau'?'Mộc':label}</strong>
    <div class="swatches ${slug}"><i></i><i></i><i></i><i></i><i></i></div><span>${icon('Eye')} Mở bản PDF</span></a>
    ${section('Tệp đã nộp')}${fileLink(file)}</section>
    <section class="panel inset">${section('Điểm và nhận xét')}<div class="grade">${score} <span>/ 10</span></div>
    <p>Minh An · Giảng viên</p><p class="prose">${feedback}</p></section></div>`
}
const teacherTasks=()=>tasks.filter(t=>assigned(t.group))
function review(){
  const list=teacherTasks().filter(t=>t.published)
  if(!list.length)return title(headings.review)+empty('Chưa có bài đã công bố.')
  if(param!=null&&!list.some(t=>t.id===param))return title(headings.review)+empty('Không tìm thấy bài tập.')+link('teach','Lịch giảng dạy')
  const t=list.find(t=>t.id===param)||list.find(t=>t.id===5)||list[0]
  const current=currentSubmissions(t)
  const s=current.find(item=>item===t.submissions[sub])||current.find(item=>!item.feedback)||current[0]
  const members=groups[t.group].members
  return title(headings.review,picker('reviewTask',list.map(t=>[t.id,groups[t.group].code+' · '+t.name]),t.id,'Chọn bài tập'))+`
    <div class="split equal"><section class="panel inset">${section(esc(t.name),action('share:'+t.id,'Link làm bài','quiet'))}${link('tracking/'+t.group,'Tiến độ lớp')} · ${link('create/'+t.id,'Sửa bài tập')}
    <p>Đã nhận ${current.length}/${members.length} bài nộp · ${esc(groups[t.group].code)}</p><div class="roster">
    ${members.map(name=>{
      const j=t.submissions.findIndex(v=>v.name===name),item=t.submissions[j]
      if(!item)return '<div class="row"><span class="grow">'+esc(name)+'</span>'+badge('Chưa nộp')+'</div>'
      return link('review/'+t.id+'/'+j,`<strong class="grow">${esc(name)}</strong>${lateTag(item)}${item.feedback?badge('Đã nhận xét','green'):badge(item.draft?'Bản nháp':'Chưa nhận xét','amber')}`,'row '+(item===s?'selected':''),'ChevronRight')
    }).join('')}</div></section>
    <section class="panel inset">${s?section('Bài nộp của '+esc(s.name))+lateTag(s)+submissionContent(s)+'<small>'+s.stamp+'</small>'+
      (s.feedback?'<h3>Nhận xét đã công bố</h3><p class="prose">'+esc(s.feedback)+'</p>':`<form id="feedback" data-id="${t.id}" data-index="${t.submissions.indexOf(s)}">
      <label>Nhận xét<textarea name="body" rows="5" required placeholder="Nhập nhận xét cho học viên…">${esc(s.draft)}</textarea></label>
      <div class="inline"><button class="secondary" value="draft">Lưu nháp</button><button class="primary" value="publish">Công bố nhận xét</button></div></form>`):empty('Chưa có bài nộp.')}</section></div>`
}
function office(){return classDirectory()}
function officeDetails(){
  if(groups[param]?.deleted)return title('Lớp đã xóa',link('office','Về danh sách'))
  if(groups[param])officeGroup=param
  const assign=page==='assign',choices=activeGroupChoices()
  if(assign&&!choices.length)return title(headings.assign)+empty('Chưa có lớp để phân công.')
  if(assign&&groups[officeGroup].closed)officeGroup=choices[0][0]
  const g=groups[officeGroup],closed=g.closed
  const back=closed?['archive','Lớp đã kết thúc']:['office','Lớp hiện tại']
  const select=closed?badge('Đã kết thúc','green'):picker('officeGroup',choices,officeGroup,'Chọn lớp')
  const controls=assign?'':`<div class="inline">${action('editClass:'+officeGroup,'Sửa thông tin lớp')}
    ${link('officeReport/'+officeGroup,'Tổng kết lớp','secondary','ChartPie')}
    ${closed?action('finishClass:'+officeGroup,'Mở lại lớp','secondary'):''}
    ${action('deleteClass:'+officeGroup,'Xóa lớp','link')}</div>`
  const details=`<section class="panel inset">${section(esc(g.name),controls)}
    <p>${esc(g.code)} · ${g.members.length} học viên · Giảng viên ${esc(g.teacher)}</p>${classInfo(g)}
    ${assign||closed?'':action('editCover','Ảnh bìa · '+esc(courseCovers[g.cover]||courseCovers.studio)+icon('ChevronRight'),'link')}
    ${assign?`<form id="assign"><label>Giảng viên phụ trách${picker('teacher',teacherOptions(),g.teacher,'Giảng viên')}</label>${scheduleWarning()}<button class="primary">Lưu phân công</button></form>`:''}</section>`
  const list=section('Danh sách lớp',`<div class="inline member-filter">${filterBox('Tìm tên, mã học viên')}${closed?'':action('addMember','Thêm học viên','primary')}</div>`)+
    '<div class="panel list">'+g.members.map(rosterRow).join('')+'<p id="noMembers" class="empty" hidden>Không có học viên phù hợp.</p>'+learnerPager('members','Thành viên lớp')+'</div>'
  const history=closed&&inClass(officeGroup).length?`<section>${section('Bài tập đã giao')}<div class="panel list">
    ${inClass(officeGroup).map(t=>link('officeTask/'+t.id,`<span class="grow">${esc(t.name)}</span><small>${currentSubmissions(t).length}/${g.members.length} đã nộp</small>`,'row','ChevronRight')).join('')}</div></section>`:''
  return title(headings[page],select,assign?'':back)+details+history+(assign?'':list)
}
const views={help:support,status:()=>accessPage(location.hash.endsWith('/unassigned')?'unassigned':'denied'),accounts,faculty,marks:markPage,report:classReport,officeReport:classReport,officeTask,studio,teachingClasses,tracking:studio,profile:personal,learner,compose:createTask,home,classes:classesPage,program:programPage,manageProgram:programPage,course,calendar,tasks:tasksPage,task:taskDetail,path:pathPage,grade:grades,old:oldSubmission,teach,create:createTask,review,office,members:officeDetails,assign:officeDetails}
Object.assign(views,{cohorts:cohortBoard,cohort:cohortDetail,archive:office})
function render(){
  if(location.hash.startsWith('#roster'))history.replaceState(null,'','#accounts')
  if(location.hash==='#summary')history.replaceState(null,'','#home')
  const hash=location.hash.slice(1)
  const [route,first,second]=hash.split('/')
  if(dialog.open)dialog.close()
  const shell=document.body
  shell.classList.toggle('public',!demoRole)
  if(!demoRole){
    if(authPages.has(route)){
      page=route
      shell.dataset.page=page
      shell.querySelector('header .brand').href='#login'
      themeLabel()
      return authScreen(route)
    }
    if(route==='help'){
      page=route
      shell.dataset.page=page
      shell.querySelector('header .brand').href='#login'
      themeLabel()
      main.innerHTML=support()
      return
    }
    requestedPage=Object.hasOwn(views,route)&&route!=='status'?hash:''
    return go('login')
  }
  if(!route||authPages.has(route))return go(roles[demoRole].nav[0][0])
  page=Object.hasOwn(views,route)?route:'status'
  param=first===undefined?undefined:Number(first)
  sub=second===undefined?undefined:Number(second)
  activeRole=demoRole
  frame()
  main.innerHTML=roleFor(page,first)===demoRole?views[page]():accessPage('denied')
  if($('.learner-filters'))applyLearnerFilter()
  if($('.member-filter'))applyMembersFilter()
  if(['studio','course'].includes(page)&&Number.isInteger(sub)) $('#session-'+sub)?.scrollIntoView({block:'nearest'})
  if(page==='tracking'&&learners[sub]) $('.person[open]')?.scrollIntoView({block:'nearest'})
}
function go(route){
  if(location.hash==='#'+route)render()
  else location.hash=route
}
const actions={
  receipt,release:releaseScores,print(){window.print()},cell:inspectCell,copy:copyLesson,
  newLesson(){scheduleEditor()},schedule(i){scheduleEditor(+i)},
  collapse(){
    const closed=document.documentElement.classList.toggle('compact')
    try{localStorage.setItem('idc-rail',closed?'compact':'open')}catch{}
    railLabel()
  },
  ...officeActions,...peopleActions,...teachingActions,...authActions,...pilotActions,
  theme(){
    const root=document.documentElement
    root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
    try {localStorage.setItem('idc-theme',root.dataset.theme)} catch {}
    themeLabel()
  },
  roles(){
    showDialog('Tài khoản',`<div class="account-menu">
      ${link('profile/'+Object.keys(roles).indexOf(activeRole),icon('Users')+'<span class="grow">Hồ sơ cá nhân</span>','row','ChevronRight')}
      ${activeRole==='teacher'?action('changeOwnTeacherPassword','<span class="grow">Đổi mật khẩu</span>','row'):''}
      ${link('help',icon('CircleHelp')+'<span class="grow">Trợ giúp</span>','row','ChevronRight')}
      ${action('logout',icon('ArrowRight')+'<span class="grow">Đăng xuất</span>','row')}</div>
      <div class="demo-switch"><h3>Chuyển vai trò demo</h3>
      ${Object.entries(roles).map(([key,r])=>action('switchDemo:'+key,icon(r.nav[0][1])+`<span class="grow">${r.name} · ${r.user}</span>`+(demoRole===key?icon('Check'):icon('ChevronRight')),'row')).join('')}</div>`)
  },
  close(){dialog.close()},
  help(){go('help')},
  checkReceipt(id){uncertainSubmissions.delete(+id);render();notify('Đã tìm thấy bài nộp. Xem mã bài nộp bên dưới.')},
  lesson(id,i){
    const docs=materials(+id,+i)
    if(docs.length===1&&!inClass(+id).some(t=>t.lesson===+i))return openResource(docs[0].id)
    showDialog(sessionName(+id,+i),sessionItems(+id,+i)+link('course/'+id+'/'+i,'Về buổi học','primary'))
  },
  day(iso){selectedDay=iso;render()},
  month(step){
    const d=new Date(selectedDay+'T12:00:00')
    selectedDay=dateISO(new Date(d.getFullYear(),d.getMonth()+Number(step),1))
    render()
  },
  newGroup(){
    classEditor()
  },
  editCover(){
    const g=groups[officeGroup]
    showDialog('Ảnh bìa · '+g.code,`<form id="editCover">${coverPicker(g.cover)}
      <small>Ảnh hiển thị trên thẻ lớp, mục Tiếp tục học và trang chi tiết lớp.</small>
      <button class="primary">Lưu ảnh bìa</button></form>`)
  },
  editSubjectCover(index){
    const subject=curriculum[index]
    if(activeRole!=='office'||page!=='manageProgram'||param!==professionalProgram||!subject)return
    showDialog(subject.name,`<form id="editSubjectCover" data-index="${esc(index)}">
      ${coverPicker(subjectCover(subject),'Banner môn học')}
      <button class="primary">Lưu banner</button></form>`)
  },
  addMember(){
    if(groups[officeGroup].closed)return
    const choices=learners.map((name,i)=>[i,name+' · '+learnerCode(i)]).filter(([i])=>!groups[officeGroup].members.includes(learners[i]))
    const form=choices.length?`<form id="addMember"><label>Học viên đã có tài khoản${picker('memberId',choices,choices[0][0],'Chọn học viên')}</label>
      <button class="primary">Thêm vào lớp</button></form>`:empty('Các học viên hiện có đều đã được xếp vào lớp này.')
    showDialog('Thêm học viên',form+action('newStudent:'+officeGroup,icon('Plus')+'Tạo học viên mới','link new-person'))
  }
}
document.addEventListener('click',event=>{
  const trigger=event.target.closest('[data-act]')
  if(trigger){
    const [name,...args]=trigger.dataset.act.split(':')
    if(Object.hasOwn(officeActions,name)&&demoRole!=='office')return
    actions[name]?.(...args)
  }
  if(event.target.closest('dialog a'))dialog.close()
})
document.addEventListener('change',event=>{
  const el=event.target
  if(el.name==='planned')return toggleTime()
  switch(el.id){
    case 'cover':el.closest('.cover-picker').querySelector('img').src=coverUrl(el.value);return
    case 'destination':$('#destLesson').innerHTML=options(targetLessons(+el.value),'new');return
    case 'classId':
      $('#lessonId').innerHTML=options(lessonOptions(+el.value),0)
      $('#lessonWarning').innerHTML=lessonWarning(+el.value)
      return
    case 'kind':{
      const old=resources.find(r=>String(r.id)===el.form.dataset.key&&r.kind===el.value)
      $('#fields').innerHTML=resourceFields(el.value,old)
      return
    }
    case 'taskGroup':taskGroup=el.value;break
    case 'taskFilter':taskFilter=el.value;break
    case 'calendarGroup':calendarGroup=el.value;break
    case 'pathFilter':pathFilter=el.value;break
    case 'reviewTask':return go('review/'+el.value)
    case 'officeGroup':return go(page+'/'+el.value)
    default:
      if(el.type==='file'&&el.name==='file'){
        const file=el.files[0]
        if(file&&!/\.pdf$/i.test(file.name)){el.value='';notify('Vui lòng chọn tệp PDF.')}
        if(el.form?.id==='submitTask'&&file?.size>maxDemoUpload){el.value='';notify('Tệp vượt quá 10 MB. Chọn tệp nhỏ hơn rồi thử lại.')}
        el.nextElementSibling.textContent=el.files[0]?.name||'Chọn tệp từ thiết bị'
        if(el.form.id==='submitTask')el.form.querySelector('button[type=submit], button.primary').disabled=!el.files.length
      }
      return
  }
  render()
  document.getElementById(el.id)?.focus({preventScroll:true})
})
document.addEventListener('submit',event=>{
  event.preventDefault()
  const form=event.target
  const data=Object.fromEntries(new FormData(form))
  if(['loginForm','forgotForm','verifyForm','resetForm'].includes(form.id))return handleAuth(form,data)
  for(const field of form.querySelectorAll('input[required],textarea[required]')){
    if(!field.value.trim()){field.focus();notify('Vui lòng điền đầy đủ nội dung.');return}
  }
  const publish=event.submitter?.value==='publish'
  switch(form.id){
    case 'teacherPassword':return saveTeacherPassword(form,data)
    case 'planClass':
    case 'newGroup':return saveClassEditor(form,data)
    case 'newCohort':return saveCohort(form,data)
    case 'movement':return saveMovement(form,data)
    case 'personEditor':
    case 'editFees':
    case 'editProgress':
    case 'enrollStudent':
    case 'assignTeacher':return saveOfficeForm(form,data)
    case 'resourceForm':return saveResource(form,data,event.submitter?.value)
    case 'scheduleForm':return saveSession(form,data)
    case 'gradeForm':return saveScores(data,publish)
    case 'copyForm':return saveCopy(form,data)
    case 'submitTask':return submitDemoTask(form,data)
    case 'publishTask':{
      const draft=page==='create'&&teacherTasks().find(t=>t.id===param)
      const t=draft||{id:tasks.length,submissions:[]}
      const group=Number(data.classId),lesson=Number(data.lessonId)
      if(!assigned(group)||!groups[group].lessons[lesson])return notify('Cần thêm buổi học trước khi giao bài.')
      Object.assign(t,{name:data.name.trim(),group,lesson,mode:data.mode,description:data.description.trim(),date:data.day,time:data.time,published:t.published||publish})
      if(data.file.name)t.attachment={name:data.file.name,url:URL.createObjectURL(data.file)}
      if(!draft)tasks.push(t)
      taskGroup=taskFilter='all'
      go('studio/'+group+'/'+lesson);notify(t.published?'Đã cập nhật bài tập trong lớp.':'Đã lưu bản nháp.');break
    }
    case 'feedback':{
      const s=tasks[form.dataset.id].submissions[form.dataset.index]
      if(s.feedback)return
      if(publish){s.feedback=data.body.trim();s.draft=''}
      else s.draft=data.body.trim()
      render();notify(publish?'Học viên có thể xem nhận xét.':'Đã lưu nhận xét nháp.');break
    }
    case 'editCover':
      groups[officeGroup].cover=data.cover
      render();notify('Đã cập nhật ảnh bìa lớp.');break
    case 'editSubjectCover':{
      const subject=curriculum[form.dataset.index]
      if(activeRole!=='office'||page!=='manageProgram'||param!==professionalProgram||!subject||!Object.hasOwn(courseCovers,data.cover))return
      const target=groups[subject.group]||subject
      target.cover=data.cover
      render()
      document.querySelector(`[data-act="editSubjectCover:${form.dataset.index}"]`)?.focus({preventScroll:true})
      notify('Đã cập nhật banner môn học.')
      break
    }
    case 'assign':
      if(!teacherOptions().some(([name])=>name===data.teacher))return notify('Chọn giảng viên đang hoạt động.')
      if(!checkClassSchedule(form,officeGroup,{...groups[officeGroup],teacher:data.teacher}))return
      groups[officeGroup].teacher=data.teacher
      go('members/'+officeGroup);notify('Đã cập nhật giảng viên.');break
    case 'addMember':
      enroll(Number(data.memberId),officeGroup)
      render()
      notify('Đã thêm học viên.')
      break
  }
})
dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren()})
window.addEventListener('hashchange',()=>{if($('#toast').dataset.route!==location.hash)$('#toast').textContent='';window.scrollTo(0,0);render()})
render()

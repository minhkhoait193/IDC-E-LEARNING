const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const main = $('main')
const profile = $('#profile')
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`
const badge = (label,tone='') => `<span class="badge ${tone}">${label}</span>`
const link = (route,label,kind='link',glyph='ArrowUpRight') => `<a class="${kind}" href="#${route}">${label}${glyph?icon(glyph):''}</a>`
const action = (key,label,kind='secondary') => `<button class="${kind}" data-act="${key}">${label}</button>`
const section = (title,extra='') => `<div class="section"><h2>${title}</h2>${extra}</div>`
const thumb = art => `<span class="art ${art}" aria-hidden="true"></span>`
const empty = message => `<p class="empty">${message}</p>`
const dateText = iso => iso.split('-').reverse().join('/')
const dateISO = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const dayGap = iso => (Date.parse(iso)-Date.parse(today))/86400000
const options = (items,selected) => items.map(([id,name])=>`<option value="${id}" ${String(id)===String(selected)?'selected':''}>${esc(name)}</option>`).join('')
const picker = (id,items,value,label) => `<select aria-label="${label}" id="${id}" name="${id}">${options(items,value)}</select>`
const dateLabel = 'Thứ Bảy, 19 tháng 12 năm 2026'
const student = roles.student.user
const myClasses = () => groups.map((g,i)=>[i,g.name]).filter(([i])=>groups[i].members.includes(student))
const teaching = () => groups.map((g,i)=>[i,g.name]).filter(([i])=>groups[i].teacher===roles.teacher.user)
const visibleTasks = () => tasks.filter(t=>t.published && groups[t.group].members.includes(student))
const mine = t => t.submissions.find(s=>s.name===student)
const pending = list => list.filter(t=>!mine(t)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
const currentLesson = group => group.days.filter(day=>day<=19).length-1
const headings = {home:'Chào buổi sáng, An!', summary:'Tổng quan học tập', classes:'Lớp của tôi',calendar:'Lịch học',tasks:'Bài tập',path:'Lộ trình học tập',teach:'Lớp được giao',create:'Giao bài tập',review:'Nhận xét bài nộp',office:'Quản lý lớp học',members:'Thành viên lớp',assign:'Phân công giảng viên'}
let activeRole, page, param, sub
let taskGroup='all', taskFilter='all', reportGroup=0, pathFilter='all', officeGroup=0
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
    return
  }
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
function frame(){
  const {name,area,user,nav}=roles[activeRole]
  const selected={course:'classes',grade:'path',old:'path',task:'tasks',studio:'teachingClasses',tracking:'teachingClasses',compose:'create',learner:'members',officeTask:'members'}[page]||page
  $('#roleName').textContent=name
  $('.context').innerHTML=icon('GraduationCap')+area
  document.querySelectorAll('.brand').forEach(a=>a.href='#'+nav[0][0])
  $('nav').innerHTML=nav.map(([route,glyph,label,short])=>{
    const count=route==='tasks'?pending(visibleTasks()).length:0
    return `<a href="#${route}" ${route===selected?'aria-current="page"':''}>${icon(glyph)}<span>${label}</span><small>${short||label}</small>${count?'<b>'+count+'</b>':''}</a>`
  }).join('')
  profile.innerHTML=`<span class="avatar">${user.split(' ').map(part=>part[0]).join('')}</span><span>${user}<small>${name}</small></span>`
  profile.setAttribute('aria-label','Hồ sơ cá nhân · '+user)
  themeLabel()
}
function title(label,other='',back=''){
  document.title=label+' · IDC E-learning'
  return (back?link(back[0],icon('ArrowLeft')+back[1],'back',''):'')+`<div class="title"><h1>${esc(label)}</h1>${other}</div>`
}
function hero(id,detail=false){
  const g=groups[id],lesson=currentLesson(g)
  if(lesson<0) return ''
  return `<div class="hero"><div class="eyebrow">${detail?'Lớp '+esc(g.code):'Tiếp tục học'}</div>
    <strong>${esc(detail?g.name:g.lessons[lesson])}</strong>
    <p>${detail?'Giảng viên '+esc(g.teacher):'Buổi '+(lesson+1)+' · '+esc(g.code)}</p>
    ${action('lesson:'+id+':'+lesson,(detail?'Mở học liệu':'Học tiếp')+icon('ArrowRight'),'primary')}</div>`
}
function classRow(id){
  const g=groups[id], latest=g.lessons[currentLesson(g)]
  return link('course/'+id,thumb(g.art)+`<span class="grow"><strong>${esc(g.name)}</strong><small>${esc(g.code)} · ${stats(id).percent}% · ${esc(latest||g.teacher)}</small></span>`,'row','ChevronRight')
}
function sessionRow(id,day){
  const g=groups[id], i=g.days.indexOf(day)
  return link('course/'+id,`<div class="grow"><strong>${esc(g.code)} · ${esc(g.lessons[i])}</strong><small>${icon('Clock3')}${g.time} ${icon('MapPin')}Phòng ${g.room}</small></div>`,'session','ChevronRight')
}
function dueRow(t){
  const gap=dayGap(t.date), date=dateText(t.date)
  return link('task/'+t.id,`<span class="datebox ${gap<=2?'rose':'blue'}">${date.slice(0,2)}<small>Thg ${date.slice(3,5)}</small></span>
    <span class="grow"><strong>${esc(t.name)}</strong><small>${esc(groups[t.group].code)} · ${gap===1?'Ngày mai':date.slice(0,5)}, ${t.time}</small></span>`,'row','ChevronRight')
}
function home(){
  const classes=myClasses(), due=pending(visibleTasks())
  const next=classes.find(([i])=>currentLesson(groups[i])>=0)
  const sessions=classes.filter(([id])=>groups[id].days.includes(19))
  return title(headings.home,`<span class="date">${icon('CalendarDays')}${dateLabel}</span>`)+`
  <div class="split home"><div>${next?hero(next[0]):''}
  <section>${section('Môn đang học',link('classes','Xem lớp'))}<div class="panel list">${classes.map(([id])=>classRow(id)).join('')||empty('Chưa có lớp đang học.')}</div></section></div>
  <div><section>${section('Bài sắp đến hạn',link('tasks','Tất cả bài tập'))}<div class="panel list">${due.slice(0,3).map(dueRow).join('')||empty('Bạn đã nộp đủ bài.')}</div></section>
  <section>${section('Buổi học hôm nay',link('calendar','Lịch học'))}${sessions.map(([id])=>sessionRow(id,19)).join('')||empty('Hôm nay bạn không có buổi học.')}</section></div></div>`
}
function summary(){
  const list=visibleTasks().filter(t=>t.group===reportGroup)
  const due=pending(list),done=list.length-due.length,reviews=list.filter(t=>mine(t)?.feedback)
  return title(headings.summary,picker('reportGroup',myClasses(),reportGroup,'Chọn môn'))+`
  <div class="split"><div><section class="panel inset">${section('Tình hình nộp bài')}${meter(reportGroup,student,true)}
  <div class="metrics"><div class="donut" style="--progress:${done/(list.length||1)*100}%"><span>${done}/${list.length}<small>đã nộp</small></span></div>
  <div><p>Đã nộp <b>${done}</b></p><p>Chưa nộp <b>${due.length}</b></p><p>Có nhận xét <b>${reviews.length}</b></p></div></div></section>
  <section>${section('Nhận xét của giảng viên')}${reviews.map(t=>link('task/'+t.id,`<span class="grow"><strong>${esc(t.name)}</strong><small>${esc(mine(t).feedback)}</small></span>`,'row panel','ChevronRight')).join('')||empty('Chưa có nhận xét.')}</section></div>
  <section>${section('Cần hoàn thành',link('tasks','Bài tập'))}<div class="panel list">${due.map(dueRow).join('')||empty('Đã nộp đủ bài.')}</div></section></div>`
}
function classesPage(){
  return title(headings.classes,filterBox("Tìm lớp học"))+`<div class="cards">${myClasses().map(([id])=>{
    const g=groups[id]
    return `<a data-match="${esc(g.name+' '+g.code+' '+g.teacher)}" class="panel course" href="#course/${id}">${thumb(g.art)}<div class="inset">${badge(esc(g.code),'blue')}<h2>${esc(g.name)}</h2><p>Giảng viên ${esc(g.teacher)}</p>${meter(id)}<span class="primary">Vào lớp ${icon('ArrowRight')}</span></div></a>`
  }).join('')}</div>`
}
function taskStatus(t){
  const s=mine(t)
  if(s) return badge(s.feedback?'Có nhận xét':'Đã nộp','green')
  return badge('Chưa nộp',dayGap(t.date)<=2?'rose':'amber')
}
function tasksPage(){
  let list=visibleTasks().filter(t=>taskGroup==='all'||t.group===Number(taskGroup))
  const submitted=list.filter(mine)
  list=taskFilter==='done'?submitted:taskFilter==='pending'?pending(list):[...pending(list),...submitted]
  return title(headings.tasks,filterBox('Tìm bài tập'))+`<div class="filters">${picker('taskGroup',[['all','Tất cả môn'],...myClasses()],taskGroup,'Môn học')}
    ${picker('taskFilter',[['all','Tất cả trạng thái'],['pending','Chưa nộp'],['done','Đã nộp']],taskFilter,'Trạng thái')}</div>
    <div class="panel table"><div class="task header-row"><span>Bài tập</span><span>Hạn nộp</span><span>Trạng thái</span><span>Thao tác</span></div>
    ${list.map(t=>{
      const g=groups[t.group],gap=dayGap(t.date)
      const urgency=mine(t)?'':gap<0?'Đã qua hạn':gap===0?'Hôm nay':gap===1?'Ngày mai':'Còn '+gap+' ngày'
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
  if(!task)return tasksPage()
  const s=mine(task),g=groups[task.group]
  return title(task.name,taskStatus(task),['course/'+task.group,g.name])+`
    <div class="split"><section class="panel inset">${section('Yêu cầu bài tập')}${badge('Buổi '+(task.lesson+1),'blue')} ${badge('Hạn '+dateText(task.date)+' · '+task.time,'rose')}
    <p class="prose">${esc(task.description)}</p>${task.attachment?section('Tệp đề bài')+fileLink(task.attachment):''}</section>
    <section class="panel inset">${section('Bài nộp của tôi')}${s?meter(task.group,student,true):''}
    ${s?submissionContent(s)+'<p>Mã bài nộp '+(s.ref||'BN-0'+task.id)+' · '+s.stamp+'</p>'+section('Nhận xét')+esc(s.feedback||'Chờ giảng viên nhận xét.'):
    `<form id="submitTask">${task.mode==='text'?'<label>Câu trả lời<textarea name="answer" rows="7" required placeholder="Nhập câu trả lời của bạn…"></textarea></label>':pdfPicker('Bài làm dạng PDF',true)}
    <button class="primary" ${task.mode==='text'?'':'disabled'}>Xác nhận nộp bài</button><small>Bản thử lưu bài trong bộ nhớ của trang đến khi tải lại.</small></form>`}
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
  const lessonsOn=date=>classes.filter(([id])=>date.startsWith('2026-12-')&&groups[id].days.includes(Number(date.slice(-2))))
  const dueOn=date=>items.filter(t=>t.date===date)
  const days=Array.from({length:count},(_,i)=>{
    const d=new Date(year,month,1-offset+i),iso=dateISO(d)
    const classesToday=lessonsOn(iso),due=dueOn(iso)
    const notation=classesToday.map(([id])=>badge(esc(groups[id].code),'blue')).join('')+(due.length?badge(due.length+' hạn nộp','rose'):'')
    return `<button class="day ${iso===selectedDay?'chosen':''} ${d.getMonth()===month?'outside':''}" data-act="day:${iso}" aria-label="${dateText(iso)}, ${classesToday.length} buổi học, ${due.length} hạn nộp"><b>${d.getDate()}</b><span>${notation}</span></button>`
  }).join('')
  return title(headings.calendar,picker('calendarGroup',[['all','Tất cả lớp'],...myClasses()],calendarGroup,'Lịch lớp'))+
  `<div class="split"><section class="panel inset"><div class="section"><h2>Tháng ${month+1}/${year}</h2><div class="inline">
  ${action('month:-1',icon('ChevronLeft')+'<span class="sr">Tháng trước</span>','quiet')}${action('day:'+today,'Hôm nay')}${action('month:1',icon('ChevronRight')+'<span class="sr">Tháng sau</span>','quiet')}</div></div>
  <div class="month">${['T2','T3','T4','T5','T6','T7','CN'].map(d=>'<strong>'+d+'</strong>').join('')}${days}</div>
  <div class="legend">${badge('Buổi học','blue')}${badge('Hạn nộp','rose')}</div></section>
  <div><section>${section('Ngày '+dateText(selectedDay))}
  ${lessonsOn(selectedDay).map(([i])=>sessionRow(i,selected.getDate())).join('')||empty('Không có buổi học.')}
  <div class="panel list">${dueOn(selectedDay).map(dueRow).join('')||empty('Không có bài đến hạn.')}</div></section>
  <section>${section('Hạn nộp tiếp theo')}<div class="panel list">${pending(items).filter(t=>t.date>selectedDay).slice(0,3).map(dueRow).join('')||empty('Chưa có hạn nộp tiếp theo.')}</div></section></div></div>`
}
const progressLabels=['Hoàn thành','Đang học','Chưa học']
function pathPage(){
  const records=curriculum.map(([name,glyph,grade],i)=>{
    const group=groups.findIndex(g=>g.name===name&&g.members.includes(student))
    return {name,glyph,grade,i,group,state:grade?0:group>=0?1:2}
  })
  const counts=progressLabels.map((_,i)=>records.filter(r=>r.state===i).length)
  const percent=counts[0]*100/records.length
  return title(headings.path)+`<div class="path-panel"><h2>Thiết kế đồ họa chuyên nghiệp</h2><p>Tiến độ toàn chương trình</p>
    <div class="section"><b>${counts[0]} / ${records.length} môn hoàn thành</b><strong>${percent.toLocaleString('vi-VN')}%</strong></div>
    <progress value="${counts[0]}" max="${records.length}" aria-label="Số môn đã hoàn thành"></progress>
    <div class="counts">${progressLabels.map((label,i)=>`<div><b>${counts[i]}</b>${label}</div>`).join('')}</div></div>
    <section>${section('Môn trong chương trình',picker('pathFilter',[['all','Tất cả trạng thái'],...progressLabels.map((l,i)=>[i,l])],pathFilter,'Lọc theo trạng thái'))}
    <div class="panel table"><div class="subject header-row"><span>Môn học</span><span>Trạng thái</span><span>Điểm môn</span></div>
    ${records.filter(r=>pathFilter==='all'||r.state===Number(pathFilter)).map(({name,glyph,grade,i,group,state})=>{
      const tone=['green','blue','neutral'][state]
      const content=`<strong class="inline"><i class="tile ${tone}">${icon(glyph)}</i>${name}</strong>${badge(progressLabels[state],tone)}<b>${grade?grade+' / 10':'—'}</b>`
      if(state===2)return '<div class="subject">'+content+'</div>'
      return link(grade?'grade/'+i:'course/'+group,content,'subject','ChevronRight')
    }).join('')}</div></section>`
}
function grades(){
  const subject=curriculum[param]
  if(!subject?.[2])return pathPage()
  const [name,,grade,published,works]=subject
  return title(name,'',['path','Lộ trình & điểm'])+`<div class="panel inset">${badge('Hoàn thành','green')}
    <p>Điểm tổng kết</p><div class="grade">${grade} <span>/ 10</span></div><small>Công bố ngày ${dateText(published)}</small></div>
    <section>${section('Điểm và bài đã nộp')}<div class="panel table">
    ${works.map(([label,score,date],idx)=>link('old/'+param+'/'+idx,`
      <span class="inline">${thumb(['color','grid','shape'][idx])}<span><strong>${label}</strong><small>Đã nộp ${dateText(date)}</small></span></span>
      ${badge(score+' / 10','green')}<span class="secondary">Xem bài đã nộp ${icon('ArrowUpRight')}</span>`,'work','')).join('')}</div></section>`
}
function oldSubmission(){
  const subject=curriculum[param],entry=subject?.[4]?.[sub]
  if(!entry)return pathPage()
  const [label,score,date,slug,feedback]=entry
  const file={url:'assets/'+slug+'.pdf',name:slug+'.pdf'}
  return title('Bài tập đã nộp','',['grade/'+param,subject[0]+' · Bảng điểm'])+`
  <div class="split"><section class="panel inset">${section(label,badge('Đã nộp','green'))}<small>${dateText(date)} · 20:16</small>
    <a class="preview" href="${file.url}" target="_blank" rel="noopener"><small>${label}</small><strong>${slug==='bang-mau'?'Mộc':label}</strong>
    <div class="swatches ${slug}"><i></i><i></i><i></i><i></i><i></i></div><span>${icon('Eye')} Mở bản PDF</span></a>
    ${section('Tệp đã nộp')}${fileLink(file)}</section>
    <section class="panel inset">${section('Điểm và nhận xét')}<div class="grade">${score} <span>/ 10</span></div>
    <p>Minh An · Giảng viên</p><p class="prose">${feedback}</p></section></div>`
}
const teacherTasks=()=>tasks.filter(t=>groups[t.group].teacher===roles.teacher.user)
function review(){
  const list=teacherTasks().filter(t=>t.published)
  if(!list.length)return title(headings.review)+empty('Chưa có bài đã công bố.')
  const t=list.find(t=>t.id===param)||list.find(t=>t.id===5)||list[0]
  const index=sub??t.submissions.findIndex(s=>!s.feedback)
  const s=t.submissions[index]||t.submissions[0]
  const members=groups[t.group].members
  return title(headings.review,picker('reviewTask',list.map(t=>[t.id,groups[t.group].code+' · '+t.name]),t.id,'Chọn bài tập'))+`
    <div class="split equal"><section class="panel inset">${section(esc(t.name),action('share:'+t.id,'Link làm bài','quiet'))}${link('tracking/'+t.group,'Tiến độ lớp')} · ${link('create/'+t.id,'Sửa bài tập')}
    <p>Đã nhận ${t.submissions.length}/${members.length} bài nộp · ${esc(groups[t.group].code)}</p><div class="roster">
    ${members.map(name=>{
      const j=t.submissions.findIndex(v=>v.name===name),item=t.submissions[j]
      if(!item)return '<div class="row"><span class="grow">'+esc(name)+'</span>'+badge('Chưa nộp')+'</div>'
      return link('review/'+t.id+'/'+j,`<strong class="grow">${esc(name)}</strong>${item.feedback?badge('Đã nhận xét','green'):badge(item.draft?'Bản nháp':'Chưa nhận xét','amber')}`,'row '+(item===s?'selected':''),'ChevronRight')
    }).join('')}</div></section>
    <section class="panel inset">${s?section('Bài nộp của '+esc(s.name))+submissionContent(s)+'<small>'+s.stamp+'</small>'+
      (s.feedback?'<h3>Nhận xét đã công bố</h3><p class="prose">'+esc(s.feedback)+'</p>':`<form id="feedback" data-id="${t.id}" data-index="${t.submissions.indexOf(s)}">
      <label>Nhận xét<textarea name="body" rows="5" required placeholder="Nhập nhận xét cho học viên…">${esc(s.draft)}</textarea></label>
      <div class="inline"><button class="secondary" value="draft">Lưu nháp</button><button class="primary" value="publish">Công bố nhận xét</button></div></form>`):empty('Chưa có bài nộp.')}</section></div>`
}
function office(){
  return title(headings.office,action('newGroup','Tạo lớp'+icon('Plus'),'primary'))+`<div class="panel list">${groups.map((g,i)=>link('members/'+i,
    thumb(g.art)+`<span class="grow"><strong>${esc(g.name)}</strong><small>${esc(g.code)} · Giảng viên ${esc(g.teacher)}</small><small>${g.members.length} học viên</small></span>`+badge(g.members.length?'Đang học':'Mới tạo',g.members.length?'green':'blue'),'row','ChevronRight')).join('')}</div>`
}
function officeDetails(){
  if(groups[param])officeGroup=param
  const g=groups[officeGroup],assign=page==='assign'
  const select=picker('officeGroup',groups.map((g,i)=>[i,g.code+' · '+g.name]),officeGroup,'Chọn lớp')
  return title(headings[page],select)+`<section class="panel inset">${section(esc(g.name),!assign?link('assign/'+officeGroup,'Đổi phân công'):'')}
    <p>${esc(g.code)} · ${g.members.length} học viên · Giảng viên ${esc(g.teacher)}</p>
    ${assign?`<form id="assign"><label>Giảng viên phụ trách${picker('teacher',instructors.map(n=>[n,n]),g.teacher,'Giảng viên')}</label><button class="primary">Lưu phân công</button></form>`:''}</section>
    ${assign?'':section('Danh sách lớp',filterBox('Tìm tên, mã học viên')+action('addMember','Thêm học viên','primary'))+'<div class="panel list">'+
    (g.members.map(rosterRow).join('')||empty('Chưa có thành viên.'))+'</div>'}`
}
const views={officeTask,studio,teachingClasses,tracking:studio,profile:personal,learner,compose:createTask,home,summary,classes:classesPage,course,calendar,tasks:tasksPage,task:taskDetail,path:pathPage,grade:grades,old:oldSubmission,teach,create:createTask,review,office,members:officeDetails,assign:officeDetails}
function render(){
  const [route,first,second]=location.hash.slice(1).split('/')
  page=Object.hasOwn(views,route)?route:'home'
  param=first===undefined?undefined:Number(first)
  sub=second===undefined?undefined:Number(second)
  activeRole=({studio:'teacher',tracking:'teacher',compose:'teacher',learner:'office',officeTask:'office',profile:Object.keys(roles)[param]})[page]||Object.keys(roles).find(k=>roles[k].nav.some(([r])=>r===page))||'student'
  if(dialog.open)dialog.close()
  frame()
  main.innerHTML=views[page]()
  if(['studio','course'].includes(page)&&Number.isInteger(sub)) $('#session-'+sub)?.scrollIntoView({block:'nearest'})
  if(page==='tracking'&&learners[sub]) $('.person[open]')?.scrollIntoView({block:'nearest'})
}
function go(route){
  if(location.hash==='#'+route)render()
  else location.hash=route
}
const actions={
  ...peopleActions,...teachingActions,
  theme(){
    const root=document.documentElement
    root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
    try {localStorage.setItem('idc-theme',root.dataset.theme)} catch {}
    themeLabel()
  },
  roles(){
    showDialog('Chọn vai trò xem thử',Object.entries(roles).map(([key,r])=>
      link(r.nav[0][0],icon(r.nav[0][1])+'<span class="grow">'+r.name+' · '+r.user+'</span>','row',activeRole===key?'Check':'ChevronRight')).join('')+
      '<p>Dữ liệu minh họa ngày 19/12/2026. Tải lại trang để đặt lại phiên thử.</p>'+action('help','Hướng dẫn'))
  },
  close(){dialog.close()},
  help(){
    showDialog('Hướng dẫn xem thử','<p>Bấm tên hoặc ảnh đại diện để xem hồ sơ. Dùng mũi tên cạnh tên để chuyển vai trò. Bấm kính lúp hoặc Ctrl K để tìm kiếm.</p><p>Trong Lộ trình & điểm, mở Nguyên lý màu sắc để xem bài cũ. Thử trả lời bài “Ý tưởng nhân vật” của lớp MH-02 hoặc nộp PDF cho lớp ĐH-01, sau đó chuyển sang giảng viên để xem và nhận xét.</p><p>Bản mẫu dùng ngày 19/12/2026. Tệp và các thay đổi chỉ có trong phiên này. Tải lại trang để đặt lại dữ liệu.</p>')
  },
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
    showDialog('Tạo lớp học',`<form id="newGroup"><label>Mã lớp<input name="code" required maxlength="20"></label><label>Tên lớp<input name="name" required></label><label>Giảng viên${picker('teacher',instructors.map(n=>[n,n]),'', 'Giảng viên')}</label><button class="primary">Tạo lớp</button></form>`)
  },
  addMember(){
    showDialog('Thêm học viên',`<form id="addMember"><label>Họ và tên mẫu<input name="name" required list="names"><datalist id="names">${learners.map(n=>'<option>'+esc(n)+'</option>').join('')}</datalist></label><button class="primary">Thêm vào lớp</button></form>`)
  }
}
document.addEventListener('click',event=>{
  const trigger=event.target.closest('[data-act]')
  if(trigger){
    const [name,...args]=trigger.dataset.act.split(':')
    actions[name](...args)
  }
  if(event.target.closest('dialog a'))dialog.close()
})
document.addEventListener('change',event=>{
  const el=event.target
  switch(el.id){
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
    case 'reportGroup':reportGroup=Number(el.value);break
    case 'calendarGroup':calendarGroup=el.value;break
    case 'pathFilter':pathFilter=el.value;break
    case 'reviewTask':return go('review/'+el.value)
    case 'officeGroup':return go(page+'/'+el.value)
    default:
      if(el.type==='file'&&el.name==='file'){
        const file=el.files[0]
        if(file&&!/\.pdf$/i.test(file.name)){el.value='';notify('Vui lòng chọn tệp PDF.')}
        el.nextElementSibling.textContent=el.files[0]?.name||'Chọn tệp từ thiết bị'
        if(el.form.id==='submitTask')el.form.querySelector('button').disabled=!el.files.length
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
  for(const field of form.querySelectorAll('input[required],textarea[required]')){
    if(!field.value.trim()){field.focus();notify('Vui lòng điền đầy đủ nội dung.');return}
  }
  const publish=event.submitter?.value==='publish'
  switch(form.id){
    case 'resourceForm':return saveResource(form,data)
    case 'newLesson':{
      if(!assigned(param))return
      const i=groups[param].lessons.push(data.name.trim())-1
      go('studio/'+param+'/'+i)
      break
    }
    case 'submitTask':{
      const t=visibleTasks().find(item=>item.id===param)
      if(!t||mine(t))return
      const content=t.mode==='text'?{answer:data.answer.trim()}:{filename:data.file.name,url:URL.createObjectURL(data.file)}
      t.submissions.push({name:student,...content,stamp:'19/12/2026 · 16:00',ref:'BN-'+(100+t.id),feedback:'',draft:''})
      render();notify('Đã nhận bài trong phiên thử.');break
    }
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
    case 'newGroup':{
      const code=data.code.trim().toUpperCase()
      if(groups.some(g=>g.code===code)){notify('Mã lớp đã tồn tại.');return}
      groups.push({code,name:data.name.trim(),teacher:data.teacher,art:'grid',members:[],days:[],lessons:[],notes:[]})
      go('members/'+(groups.length-1));notify('Đã tạo lớp.');break
    }
    case 'assign':
      groups[officeGroup].teacher=data.teacher
      go('members/'+officeGroup);notify('Đã cập nhật giảng viên.');break
    case 'addMember':{
      const name=data.name.trim(),members=groups[officeGroup].members
      if(members.some(n=>n.toLowerCase()===name.toLowerCase())){notify('Học viên mẫu này đã có trong lớp.');return}
      const existing=learners.find(n=>n.toLowerCase()===name.toLowerCase())
      if(!existing)learners.push(name)
      members.push(existing||name);render();notify('Đã thêm học viên.');break
    }
  }
})
dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren()})
window.addEventListener('hashchange',()=>{window.scrollTo(0,0);render()})
render()

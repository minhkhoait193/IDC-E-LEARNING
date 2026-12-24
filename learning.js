const inClass = id => tasks.filter(t=>t.group===id && t.published)
const currentSubmissions=t=>t.submissions.filter(s=>groups[t.group].members.includes(s.name))
const materials = (id,lesson,includeDraft=false) => resources.filter(r=>r.group===id && (lesson===undefined||r.lesson===lesson) && (includeDraft||!r.draft))
const assigned = id => teaching().some(([i])=>i===id)
const kinds = {note:'Bài đọc',file:'Giáo trình',video:'Video',link:'Liên kết'}
const glyphs = {note:'BookOpen',file:'FileText',video:'PanelsTopLeft',link:'ArrowUpRight'}
const sessionName = (id,i) => 'Buổi '+(i+1)+' · '+groups[id].lessons[i]
const lessonOptions = id => groups[id].lessons.map((_,i)=>[i,sessionName(id,i)])
const classOptions = () => teaching().map(([id,name])=>[id,groups[id].code+' · '+name])
function stats(id,name=student){
  const items=materials(id), work=inClass(id)
  const read=items.filter(r=>r.readers.has(name)).length
  const done=work.filter(t=>t.submissions.some(s=>s.name===name)).length
  const total=items.length+work.length
  return {read,done,items:items.length,work:work.length,percent:Math.floor(100*(done+read)/(total||1))}
}
function meter(id,name=student,full=false){
  const s=stats(id,name)
  const label=full?'Hoạt động trên LMS':'Tiến độ môn học'
  return `<div class="meter"><div><span>${label}</span><b>${s.percent}%</b></div>
    <progress aria-label="${label}" max="100" value="${s.percent}"></progress>
    ${full?`<small>Đã mở ${s.read}/${s.items} học liệu · Đã nộp ${s.done}/${s.work} bài tập</small>`:''}</div>`
}
function sessionItems(id,i,edit=false){
  const items=contentList(id,i,edit)
  const resourceRow=r=>{
    const info=`<i class="tile blue">${icon(glyphs[r.kind])}</i><span class="grow"><strong>${esc(r.title)}</strong><small>${kinds[r.kind]}${r.filename?' · '+esc(r.filename):''}${edit&&!r.draft?' · Đã công bố':''}</small></span>`
    return edit?`<div class="row">${info}${r.draft?badge('Bản nháp','amber'):''}${action('resource:'+r.id,'Xem trước','link')}${action('editResource:'+id+':'+i+':'+r.id,'Sửa','secondary')}</div>`:
      action('resource:'+r.id,info+(r.readers.has(student)?badge('Đã mở','green'):badge('Mở xem','blue')),'row')
  }
  const taskRow=t=>{
    const info=`<i class="tile rose">${icon('ClipboardList')}</i><span class="grow"><strong>${esc(t.name)}</strong><small>${t.mode==='text'?'Trả lời trực tuyến':'Nộp PDF'} · Hạn ${dateText(t.date)}, ${t.time}</small></span>`
    if(!edit)return link('task/'+t.id,info+taskStatus(t),'row','ChevronRight')
    return `<div class="row workline">${info}<div class="inline">${t.published?link('review/'+t.id,currentSubmissions(t).length+'/'+groups[id].members.length+' đã nộp')+action('share:'+t.id,'Link làm bài','quiet'):badge('Bản nháp','amber')}${link('create/'+t.id,'Sửa','secondary','')}</div></div>`
  }
  return items.map((item,j)=>{
    const html=item.kind?resourceRow(item):taskRow(item)
    return edit?orderedRow(html,j,items.length):html
  }).join('')||empty('Buổi này chưa có nội dung.')
}
function lessonList(id,edit=false){
  const g=groups[id]
  const available=g.lessons.map((_,i)=>i).filter(i=>edit||materials(id,i).length||inClass(id).some(t=>t.lesson===i))
  const chosen=available.includes(sub)?sub:available.filter(i=>i<=currentLesson(g)).at(-1)??available[0]
  return available.map(i=>{
    const docs=materials(id,i,edit), work=tasks.filter(t=>t.group===id&&t.lesson===i&&(edit||t.published))
    const done=!edit&&docs.every(r=>r.readers.has(student))&&work.every(mine)
    return `<details class="panel lesson" id="session-${i}" ${i===chosen?'open':''}>
      <summary><span class="number ${done?'green':'blue'}">${done?icon('Check'):String(i+1).padStart(2,'0')}</span>
      <span class="grow"><strong>${esc(g.lessons[i])}</strong><small>Buổi ${i+1}${g.schedule[i]?' · '+dateText(g.schedule[i].date):' · Chưa xếp lịch'} · ${docs.length} học liệu · ${work.length} bài tập</small></span>${icon('ChevronDown')}</summary>
      <div class="lesson-body">
      ${edit?`<div class="sessiontools"><small>${g.schedule[i]?lessonTime(g.schedule[i])+' · Phòng '+esc(g.schedule[i].room):'Chưa xếp lịch'}</small><div class="inline">${action('schedule:'+i,g.schedule[i]?'Sửa lịch':'Xếp lịch','link')}${docs.length+work.length?action('copy:'+i,'Sao chép','link'):''}</div></div>`:''}
      ${edit&&i===g.lessons.length-1?`<label class="finish-lesson"><input type="checkbox" data-last-session="${id}:${i}"><span>Hoàn thành buổi cuối và kết thúc lớp</span></label>`:''}
      <div class="ordered" data-lesson="${i}">${sessionItems(id,i,edit)}</div>
      ${edit?`<div class="inline commands">${action('editResource:'+id+':'+i,icon('Plus')+'Thêm học liệu') }${link('compose/'+id+'/'+i,'Giao bài tập','primary','Plus')}</div>`:''}</div></details>`
  }).join('')||empty('Chưa có buổi học.')
}
function course(){
  const g=groups[param]
  if(!g||!studentHasClass(param))return accessPage('denied')
  if(currentLesson(g)>=0)lastStudentClass=param
  const list=inClass(param)
  return title(g.name,badge(esc(g.code),'blue')+scoreBadge(param,student),['classes','Lớp của tôi'])+`<div class="split courseview"><div>
    ${hero(param,true)}<section>${section('Nội dung từng buổi')}${lessonList(param)}</section></div>
    <div><section class="panel inset my-meter">${section('Tiến độ của tôi')}${meter(param,student,true)}<small>Mỗi học liệu mở lần đầu và mỗi bài đã nộp được tính một lần.</small></section>
    <section>${section('Bài tập trong môn')}<div class="panel list">${list.map(t=>link('task/'+t.id,`<span class="grow"><strong>${esc(t.name)}</strong><small>Buổi ${t.lesson+1} · Hạn ${dateText(t.date)}, ${t.time}</small>${taskStatus(t)}</span>`,'row','ChevronRight')).join('')||empty('Chưa có bài tập.')}</div></section>
    <section>${section('Thông tin lớp',link('calendar','Lịch học'))}<div class="panel inset">Giảng viên ${esc(g.teacher)}<small>${g.schedule.some(Boolean)?'Xem giờ và phòng theo từng buổi':'Chưa có lịch học'}</small></div></section></div></div>`
}
function webUrl(input){
  try{
    const u=new URL(input)
    if(['https:','http:'].includes(u.protocol))return u.href
  }catch{}
}
function videoPlayer(r){
  const u=new URL(r.url), parts=u.pathname.split('/')
  let code
  if(u.hostname==='youtu.be')code=parts[1]
  if(/^(www\.|m\.)?youtube(-nocookie)?\.com$/.test(u.hostname))code=u.searchParams.get('v')||(['embed','shorts','live'].includes(parts[1])?parts[2]:'')
  let src
  if(/^[\w-]{11}$/.test(code||''))src='https://www.youtube-nocookie.com/embed/'+code
  if(/^(www\.)?vimeo\.com$/.test(u.hostname)&&/^\d+$/.test(parts[1]))src='https://player.vimeo.com/video/'+parts[1]
  return src?`<iframe title="Video bài học" allowfullscreen src="${src}"></iframe>`:
    `<video controls playsinline preload="metadata" src="${esc(r.url)}"></video>`
}
function openResource(id){
  const r=resources.find(r=>r.id===Number(id))
  if(!r)return
  const canPreview=activeRole==='teacher'&&assigned(r.group)
  if(!canPreview&&(activeRole!=='student'||r.draft||!studentHasClass(r.group)))return notify('Bạn chưa có quyền xem học liệu này.')
  if(activeRole==='student'){
    lastStudentClass=r.group
    r.readers.add(student)
    const expanded=[...document.querySelectorAll('.lesson[open]')].map(el=>el.id)
    if(page==='course'||page==='home'){
      const position=window.scrollY
      render()
      document.querySelectorAll('.lesson').forEach(el=>el.open=expanded.includes(el.id))
      window.scrollTo(0,position)
    }
  }
  const external=r.url&&!r.filename
  let body=badge('Buổi '+(r.lesson+1)+' · '+kinds[r.kind],'blue')
  if(r.draft)body+=' '+badge('Xem trước bản nháp','amber')
  if(r.kind==='note')body+=`<p class="prose">${esc(r.body)}</p>`
  if(r.kind==='video')body+=videoPlayer(r)
  if(r.kind==='file'&&/\.pdf$/i.test(r.filename))body+=`<iframe title="Giáo trình PDF" src="${r.url}"></iframe>`
  if(r.filename)body+=fileLink(r)
  if(external)body+=`<p><a class="secondary" target="_blank" rel="noopener noreferrer" href="${esc(r.url)}">Mở liên kết gốc ${icon('ArrowUpRight')}</a></p>`
  if(activeRole==='student')body+=meter(r.group,student,true)+link('course/'+r.group+'/'+r.lesson,'Về buổi học','link','ArrowRight')
  if(canPreview&&r.draft)body+=`<div class="inline">`+
    action('editResource:'+r.group+':'+r.lesson+':'+r.id,'Sửa bản nháp')+
    action('publishResource:'+r.id,'Công bố học liệu','primary')+'</div>'
  showDialog(r.title,body)
}
function resourceFields(kind,r){
  if(kind==='note')return `<label>Nội dung<textarea name="body" rows="6" required>${esc(r?.body||'')}</textarea></label>`
  if(kind==='link')return `<label>Đường dẫn<input name="url" type="url" placeholder="https://…" required value="${esc(r?.url||'')}"></label>`
  const video=kind==='video'
  return (video?`<label>Link YouTube, Vimeo hoặc video trực tiếp<input name="url" type="url" placeholder="https://…" value="${esc(!r?.filename&&r?.url||'')}"></label>`:'')+
    `<label>${video?'Hoặc chọn tệp video':'Tệp giáo trình (PPT, PPTX, PDF, Word…)'}<input name="asset" type="file" ${video?'accept="video/*"':''}></label>${r?.filename?'<small>Đang dùng '+esc(r.filename)+'</small>':''}`
}
function editResource(group,lesson,key){
  if(activeRole!=='teacher'||!assigned(+group)||!groups[group].lessons[lesson])return
  const r=resources.find(x=>x.id===Number(key)&&x.group===+group&&x.lesson===+lesson)
  showDialog((r?'Sửa':'Thêm')+' học liệu · Buổi '+(+lesson+1),`<form id="resourceForm" data-group="${group}" data-lesson="${lesson}" data-key="${key??''}">
    <label>Loại học liệu${picker('kind',Object.entries(kinds),r?.kind||'file','Loại học liệu')}</label>
    <label>Tên học liệu<input name="name" required placeholder="VD: Slide thực hành" value="${esc(r?.title||'')}"></label>
    <div id="fields">${resourceFields(r?.kind||'file',r)}</div>
    <div class="inline"><button class="primary" value="publish">${r&&!r.draft?'Lưu thay đổi':'Công bố học liệu'}</button>
      ${!r||r.draft?'<button class="secondary" value="preview">Lưu nháp và xem trước</button>':''}${r?`<button type="button" class="link" data-act="removeResource:${r.id}">Xóa học liệu</button>`:''}</div></form>`)
}
function saveResource(form,data,operation){
  const group=+form.dataset.group, lesson=+form.dataset.lesson
  if(activeRole!=='teacher'||!assigned(group))return
  const previous=resources.find(r=>String(r.id)===form.dataset.key)
  const r={group,lesson,position:previous?.position,kind:data.kind,id:previous?.id??nextResource,title:data.name.trim(),readers:new Set(),draft:operation!=='publish' && (!previous||previous.draft)}
  if(data.kind==='note')r.body=data.body.trim()
  else if(data.asset?.name){
    if(data.kind==='video'&&!data.asset.type.startsWith('video/'))return notify('Hãy chọn tệp video.')
    r.url=URL.createObjectURL(data.asset)
    r.filename=data.asset.name
  }else if(data.url){
    r.url=webUrl(data.url)
    if(!r.url)return notify('Vui lòng dùng liên kết http hoặc https.')
  }else if(previous?.filename&&previous.kind===r.kind){
    r.url=previous.url
    r.filename=previous.filename
  }else return notify('Vui lòng chọn tệp hoặc nhập đường dẫn.')
  if(previous){
    if(r.url===previous.url&&r.body===previous.body)r.readers=previous.readers
    if(previous.filename&&previous.url!==r.url)releaseFile(previous.url,previous)
    resources[resources.indexOf(previous)]=r
  }else{resources.push(r);nextResource++}
  const expanded=page==='studio'&&param===group&&$('#session-'+lesson)?.open
  if(expanded){
    const box=$('#session-'+lesson+' .ordered')
    box.innerHTML=sessionItems(group,lesson,true)
  }
  if(operation==='preview')return openResource(r.id)
  dialog.close()
  go('studio/'+group+'/'+lesson)
  notify('Đã công bố học liệu trong buổi '+(lesson+1)+'.')
}

let weekOffset=0
function teach(){
  const day=n=>new Date(2026,11,14+weekOffset*7+n,12)
  const week=Array.from({length:7},(_,i)=>dateISO(day(i)))
  const scheduled=sessions(teaching()).filter(s=>week.includes(s.date))
  const waiting=teacherTasks().filter(t=>t.published&&currentSubmissions(t).some(s=>!s.feedback))
  return title('Lịch giảng dạy',link('create','Giao bài tập','primary','Plus'))+`<div class="split"><section class="panel inset agenda">
    ${section(dateText(week[0]).slice(0,5)+' – '+dateText(week[6]),`<div class="inline">${action('week:-1','<span class="sr">Tuần trước</span>'+icon('ChevronLeft'),'quiet')}${action('week:0','Tuần này','secondary')}${action('week:1','<span class="sr">Tuần sau</span>'+icon('ChevronRight'),'quiet')}</div>`)}
    <div class="week">${week.map((date,i)=>`<div class="${date===today?'today':''}">${i===6?'CN':'T'+(i+2)}<b>${day(i).getDate()}</b>${scheduled.some(s=>s.date===date)?'<i></i>':''}</div>`).join('')}</div>
    ${scheduled.map(({id,i,g,date,start,end,room})=>link('studio/'+id+'/'+i,`<span class="datebox ${date===today?'rose':'blue'}">${date.slice(-2)}<small>${['T2','T3','T4','T5','T6','T7','CN'][week.indexOf(date)]}</small></span><span class="grow"><strong>${esc(g.name)}</strong><small>${esc(g.code)} · ${esc(sessionName(id,i))}</small><small class="timeslot">${icon('Clock3')} ${start} – ${end} · Phòng ${esc(room)}</small></span>`,'row','ChevronRight')).join('')||empty('Tuần này chưa có lịch dạy.')}</section>
    <div><section>${section('Lớp tôi dạy',link('teachingClasses','Tất cả'))}<div class="panel list">${teaching().map(([id,name])=>link('studio/'+id,thumb(groups[id].art)+`<span class="grow"><strong>${esc(name)}</strong><small>${esc(groups[id].code)} · ${groups[id].members.length} học viên</small></span>`,'row','ChevronRight')).join('')||empty('Chưa được phân công lớp.')}</div></section>
    <section>${section('Chờ nhận xét')}<div class="panel list">${waiting.map(t=>link('review/'+t.id,`<span class="grow"><strong>${esc(t.name)}</strong><small>${esc(groups[t.group].code)} · Buổi ${t.lesson+1}</small></span>`+badge(currentSubmissions(t).filter(s=>!s.feedback).length+' bài','rose'),'row','ChevronRight')).join('')||empty('Đã nhận xét hết bài nộp.')}</div></section></div></div>`
}
function teachingClasses(){
  return title('Lớp tôi dạy',link('teach','Lịch giảng dạy','secondary','CalendarDays'))+`<div class="cards">${teaching().map(([id,name])=>{
    const g=groups[id]
    return `<section class="panel course">${courseCover(g.cover)}<div class="inset">${badge(esc(g.code),'blue')}<h2>${esc(name)}</h2><p>${g.members.length} học viên · ${g.lessons.length} buổi · ${inClass(id).length} bài tập</p><div class="inline">${link('studio/'+id,'Vào lớp','primary','ArrowRight')}${link('tracking/'+id,'Theo dõi bài nộp')}</div></div></section>`
  }).join('')||empty('Chưa được phân công lớp.')}</div>`
}
function studio(){
  if(!assigned(param))return teachingClasses()
  const g=groups[param], tracking=page==='tracking',work=inClass(param)
  const top=classHeading(param)
  if(!tracking)return top+`<div class="split"><div>${section(g.lessons.length+' buổi học',action('newLesson',icon('Plus')+'Thêm buổi'))}${lessonList(param,true)}</div>
    <section>${section('Tổng quan lớp')}<div class="panel inset"><strong>${g.members.length} học viên</strong><p>${materials(param).length} học liệu · ${work.length} bài đã giao</p>${link('tracking/'+param,'Xem từng học viên')}</div>
    ${section('Bài tập')}<div class="panel list">${teacherTasks().filter(t=>t.group===param).map(t=>link((t.published?'review/':'create/')+t.id,`<span class="grow"><strong>${esc(t.name)}</strong><small>Buổi ${t.lesson+1} · ${t.published?currentSubmissions(t).length+'/'+g.members.length+' đã nộp':'Bản nháp'}</small></span>`,'row','ChevronRight')).join('')||empty('Chưa có bài tập.')}</div></section></div>`
  return top+matrix(param)+section('Học viên ('+g.members.length+')')+`<div class="panel list">${g.members.map(name=>{
    const s=stats(param,name)
    return `<details class="person" data-match="${esc(name)}" ${learners[sub]===name?'open':''}><summary><span class="grow"><strong>${esc(name)}</strong><small>${s.percent}% · Đã mở ${s.read}/${s.items} học liệu</small></span>${badge(s.done+'/'+s.work+' bài đã nộp',s.done===s.work&&s.work?'green':'amber')}${icon('ChevronDown')}</summary>${submissionRows(param,name,true)}</details>`
  }).join('')||empty('Chưa có học viên.')}</div>`
}
function createTask(){
  if(!teaching().length)return title(headings.create)+empty('Chưa được phân công lớp.')
  const t=page==='create'?teacherTasks().find(x=>x.id===param):null
  const id=t?.group??(page==='compose'&&assigned(param)?param:teaching()[0][0])
  const lesson=t?.lesson??sub??Math.max(0,currentLesson(groups[id]))
  const locked=t?.published
  return title(locked?'Chỉnh sửa bài tập':headings.create,'',['studio/'+id+'/'+lesson,groups[id].name])+`<form class="panel inset editor" id="publishTask">
    ${locked?badge('Đã công bố','green'):badge('Bản nháp','amber')}
    <label>Lớp nhận bài${picker('classId',locked?classOptions().filter(([i])=>i===id):classOptions(),id,'Lớp nhận bài')}</label>
    <label>Buổi học${picker('lessonId',lessonOptions(id),lesson,'Buổi học')}</label>
    <div id="lessonWarning">${lessonWarning(id)}</div>
    <label>Tên bài tập<input required name="name" value="${esc(t?.name||'')}" placeholder="VD: Thiết kế poster âm nhạc"></label>
    <label>Hình thức làm bài${picker('mode',[['pdf','Nộp tệp PDF'],['text','Trả lời trực tuyến']].filter(([mode])=>!t?.submissions.length||mode===t.mode),t?.mode,'Hình thức làm bài')}</label>
    <label>Yêu cầu / câu hỏi<textarea required rows="4" name="description" placeholder="Nhập yêu cầu hoặc câu hỏi để học viên trả lời…">${esc(t?.description||'')}</textarea></label>
    ${pdfPicker('Đính kèm đề bài PDF (tùy chọn)')}${t?.attachment?fileLink(t.attachment):''}
    <div class="pair"><label>Ngày đến hạn<input type="date" name="day" required value="${t?.date||'2026-12-24'}"></label>
    <label>Giờ đến hạn<input type="time" name="time" required value="${t?.time||'23:59'}"></label></div>
    <small>Giờ Việt Nam (UTC+7) · Link làm bài có trong buổi học sau khi công bố.</small>
    <div class="inline">${locked?'':'<button class="secondary" value="draft">Lưu nháp</button>'}<button class="primary" value="publish">${locked?'Lưu thay đổi':'Công bố bài tập'} ${icon('ArrowRight')}</button></div></form>`
}
function lessonWarning(id){
  return groups[id].lessons.length?'':'Lớp chưa có buổi học. '+link('studio/'+id,'Thêm buổi trước khi giao bài')
}
function submissionContent(s){
  return s.answer?`<p class="prose answer">${esc(s.answer)}</p>`:fileLink(s)
}
const teachingActions={
  publishResource(id){
    const r=resources.find(item=>item.id===+id&&item.draft)
    if(!r||activeRole!=='teacher'||!assigned(r.group))return
    r.draft=false
    dialog.close()
    go('studio/'+r.group+'/'+r.lesson)
    notify('Đã công bố học liệu cho học viên.')
  },
  week(step){weekOffset=+step?weekOffset+Number(step):0;render()},
  resource:openResource, editResource,
  removeResource(id){
    showDialog('Xóa học liệu?',`<p>Tiến độ của lớp sẽ được tính lại.</p>${action('confirmRemove:'+id,'Xóa khỏi buổi','primary')}`)
  },
  confirmRemove(id){
    const i=resources.findIndex(r=>r.id===+id&&assigned(r.group))
    if(i<0)return
    const [r]=resources.splice(i,1)
    if(r.filename)releaseFile(r.url,r)
    go('studio/'+r.group+'/'+r.lesson)
  },
  share(id){
    const url=new URL('#task/'+id,location.href)
    if(!visibleTasks().includes(tasks[id]))return showDialog('Link làm bài','<p>Học viên mẫu An Nguyễn chưa có trong lớp này. Giáo vụ có thể thêm học viên vào lớp để thử làm bài.</p>')
    showDialog('Link làm bài',`<p>${esc(tasks[id].name)}</p><input id="taskUrl" readonly aria-label="Link làm bài" value="${esc(url.href)}"><p>Bài tạo mới chỉ có trong tab hiện tại. Dùng “Làm thử” để chuyển sang học viên trong cùng tab.</p><div class="inline">${action('copyLink','Sao chép link')}${action('tryTask:'+id,'Làm thử'+icon('ArrowRight'),'primary')}</div>`)
  },
  tryTask(id){
    if(!demoRole||!visibleTasks().includes(tasks[id]))return
    requestedPage='task/'+id
    if(!openDemo('student'))notify('Tài khoản học viên demo đang bị khóa hoặc chờ kích hoạt.')
  },
  async copyLink(){
    const field=$('#taskUrl')
    field.select()
    try{await navigator.clipboard.writeText(field.value);notify('Đã sao chép link.')}
    catch{notify('Nhấn Ctrl+C để sao chép link đã chọn.')}
  }
}

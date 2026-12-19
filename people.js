const learnerCode = i=>'HV'+String(i+1).padStart(4,'0')
const enrolled = name=>groups.map((g,i)=>i).filter(i=>groups[i].members.includes(name))
const normalizeText = text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim()
const initials = name=>esc(name.split(/\s+/).slice(-2).map(s=>s[0]).join('').toUpperCase())
function filterBox(placeholder){
  return `<input class="filterbox" type="search" aria-label="${placeholder}" placeholder="${placeholder}…">`
}
function historyFor(index){
  if(index>=sampleNames.length)return []
  return curriculum.slice(0,index===0?3:index%4).map(([name,,mark,date],i)=>({
    name,date,mark:index?(7+(index*3+i*7)%30/10).toFixed(1).replace('.',','):mark
  }))
}
function submissionRows(id,name,teacher=false){
  return inClass(id).map(t=>{
    const index=t.submissions.findIndex(s=>s.name===name), s=t.submissions[index]
    const detail=`<span class="grow"><strong>${esc(t.name)}</strong><small>Buổi ${t.lesson+1} · ${s?'Nộp '+s.stamp:'Hạn '+dateText(t.date)+' · '+t.time}</small></span>`+
      (s?badge(s.feedback?'Đã nhận xét':'Đã nộp','green'):dayGap(t.date)<0?badge('Quá hạn','rose'):badge('Chưa nộp','amber'))
    if(activeRole==='student')return link('task/'+t.id,detail,'row','ChevronRight')
    return teacher?link('review/'+t.id+(s?'/'+index:''),detail,'row','ChevronRight'):`<div class="row">${detail}</div>`
  }).join('')||empty('Chưa giao bài tập.')
}
function learnerReport(index,quick=false){
  const name=learners[index], ids=enrolled(name), past=historyFor(index)
  const due=tasks.filter(t=>t.published&&ids.includes(t.group))
  const left=due.filter(t=>!t.submissions.some(s=>s.name===name))
  const late=left.filter(t=>dayGap(t.date)<0).length
  const identity=`<div class="inline identity"><span class="avatar">${initials(name)}</span><div class="grow"><h2>${esc(name)}</h2><small>${learnerCode(index)} · hv${index+1}@example.com</small></div></div>`
  const counts=`<div class="figures"><div><b>${past.length}</b>Hoàn thành</div><div><b>${ids.length}</b>Đang học</div><div><b>${due.length-left.length}/${due.length}</b>Đã nộp</div></div>`+
    (!due.length?badge('Chưa có bài tập','neutral'):left.length?badge(left.length+' bài chưa nộp · '+late+' quá hạn',late?'rose':'amber'):badge('Đã nộp đủ bài','green'))
  const completed=past.map(item=>`<div class="row"><div class="grow"><strong>${item.name}</strong><small>${dateText(item.date)}</small></div>${badge(item.mark+' / 10','green')}</div>`).join('')||empty('Chưa có môn hoàn thành.')
  if(quick)return identity+counts+`<p>Đang học</p>${ids.map(id=>`<div class="row"><strong class="grow">${esc(groups[id].name)}</strong><b>${stats(id,name).percent}%</b></div>`).join('')}${link('learner/'+index,'Xem chi tiết','primary','ArrowRight')}`
  return `<div class="split"><div>${ids.map(id=>{
    const g=groups[id]
    return `<section class="panel inset">${section(esc(g.name),badge('Đang học','blue'))}<small>${esc(g.code)} · Giảng viên ${esc(g.teacher)}</small>${meter(id,name,true)}
      <details class="person" ${id===officeGroup||activeRole==='student'?'open':''}><summary><b class="grow">Tình hình nộp bài</b>${icon('ChevronDown')}</summary>${submissionRows(id,name)}</details>
      <details class="person"><summary><b class="grow">Lịch sử mở học liệu</b>${icon('ChevronDown')}</summary>
        ${materials(id).map(r=>`<div class="row"><span class="grow"><strong>${esc(r.title)}</strong><small>Buổi ${r.lesson+1} · ${kinds[r.kind]}</small></span>${r.readers.has(name)?badge('Đã mở','green'):badge('Chưa mở','neutral')}</div>`).join('')||empty('Chưa có học liệu.')}
      </details>${activeRole==='student'?link('course/'+id,'Vào lớp'):''}</section>`
  }).join('')}</div><div class="bio"><section class="panel inset">${identity}${counts}</section><section>${section('Môn đã hoàn thành',activeRole==='student'?link('path','Bảng điểm'):'')}<div class="panel list">${completed}</div></section></div></div>`
}
function personal(){
  const role=roles[activeRole]
  const top=title('Hồ sơ cá nhân',action('roles','Đổi vai trò'),[role.nav[0][0],role.area])
  if(activeRole==='student')return top+learnerReport(0)
  const teacher=activeRole==='teacher',list=teacher?teaching():groups.map((g,i)=>[i,g.name])
  return top+`<div class="split equal"><section class="panel inset"><div class="inline identity"><span class="avatar">${initials(role.user)}</span><div class="grow"><h2>${role.user}</h2><small>${role.name} · ${teacher?'GV001':'GDV001'}</small></div></div>
    <p>${teacher?'minhan':'maivy'}@example.com</p>${link(role.nav[0][0],role.nav[0][2])}</section>
    <section>${section(teacher?'Lớp phụ trách':'Lớp quản lý')}<div class="panel list">${list.map(([id,name])=>link((teacher?'studio/':'members/')+id,thumb(groups[id].art)+`<span class="grow"><strong>${esc(name)}</strong><small>${esc(groups[id].code)} · ${groups[id].members.length} học viên</small></span>`,'row','ChevronRight')).join('')||empty('Chưa có lớp.')}</div></section></div>`
}
function learner(){
  if(!learners[param])return officeDetails()
  return title('Hồ sơ học viên',badge('Giáo vụ','blue'),['members/'+officeGroup,'Thành viên lớp'])+learnerReport(param)
}
function rosterRow(name){
  const i=learners.indexOf(name),code=learnerCode(i),s=stats(officeGroup,name)
  return `<div class="row member" data-match="${esc(name+' '+code)}"><span class="avatar">${initials(name)}</span>
    <span class="grow"><strong>${esc(name)}</strong><small>${code} · ${s.done}/${s.work} bài đã nộp</small></span>
    <div class="inline">${action('quick:'+i,icon('Eye')+'Xem nhanh','quiet')}${link('learner/'+i,'Xem chi tiết','secondary','ChevronRight')}</div></div>`
}
function officeTask(){
  const task=tasks.find(t=>t.id===param&&t.published)
  if(!task)return office()
  const g=groups[task.group]
  officeGroup=task.group
  return title(task.name,badge(esc(g.code),'blue'),['members/'+task.group,g.name])+
    `<section class="panel inset">${section('Tình hình nộp bài',filterBox('Tìm học viên'))}
    <p>Buổi ${task.lesson+1} · Hạn ${dateText(task.date)}, ${task.time} · ${task.submissions.length}/${g.members.length} đã nộp</p>
    ${g.members.map(name=>{
      const item=task.submissions.find(s=>s.name===name)
      return `<a class="row" data-match="${esc(name)}" href="#learner/${learners.indexOf(name)}"><span class="grow"><strong>${esc(name)}</strong><small>${item?.stamp||''}</small></span>${item?badge('Đã nộp','green'):badge('Chưa nộp','amber')}${icon('ChevronRight')}</a>`
    }).join('')||empty('Chưa có học viên.')}</section>`
}
function searchResults(value){
  const query=normalizeText(value),items=[]
  const teacher=activeRole==='teacher',office=activeRole==='office'
  const ids=office?groups.map((_,i)=>i):(teacher?teaching():myClasses()).map(([i])=>i)
  function add(route,glyph,name,description){
    if(normalizeText(name+' '+description).includes(query))
      items.push(link(route,icon(glyph)+`<span class="grow"><strong>${esc(name)}</strong><small>${esc(description)}</small></span>`,'row','ChevronRight'))
  }
  ids.forEach(id=>{
    const g=groups[id]
    add((office?'members/':teacher?'studio/':'course/')+id,'GraduationCap',g.name,'Lớp '+g.code+' · '+g.teacher)
  })
  if(teacher||office)learners.forEach((name,i)=>{
    const classes=enrolled(name).filter(id=>ids.includes(id))
    if(office&&classes.length)add('learner/'+i,'Users',name,learnerCode(i)+' · '+classes.map(id=>groups[id].code).join(', '))
    if(teacher)classes.forEach(id=>add('tracking/'+id+'/'+i,'Users',name,learnerCode(i)+' · '+groups[id].code))
  })
  for(const t of tasks){
    if(!ids.includes(t.group)||(!teacher&&!t.published))continue
    const g=groups[t.group]
    add(office?'officeTask/'+t.id:teacher?(t.published?'review/':'create/')+t.id:'task/'+t.id,'ClipboardList',t.name,(t.published?'Bài tập':'Bản nháp')+' · '+g.code+' · Buổi '+(t.lesson+1))
  }
  if(!office)resources.filter(r=>ids.includes(r.group)).forEach(r=>add((teacher?'studio/':'course/')+r.group+'/'+r.lesson,'BookOpen',r.title,kinds[r.kind]+' · '+groups[r.group].code+' · Buổi '+(r.lesson+1)))
  if(!teacher&&!office)historyFor(0).forEach(({name},i)=>add('grade/'+i,'FileCheck2',name,'Môn đã hoàn thành'))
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
  }
})
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!dialog.open){e.preventDefault();peopleActions.search()}
  if(e.key==='Enter'&&e.target.id==='query')$('#matches a')?.click()
})

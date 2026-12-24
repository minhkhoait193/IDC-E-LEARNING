// Dữ liệu minh họa theo dạng bảng của giáo vụ. Mã khóa và lớp môn là hai thực thể riêng.
const tracks=[
  {name:'Thiết kế đồ họa',cover:'do-hoa',subjects:['pts','ai','ind','vdm','mtcb','mtnc','datn']},
  {name:'Digital Marketing',cover:'digital-marketing',subjects:['ctmar','vdm','pts','seo','fb','gg','plan']},
  {name:'Kiến trúc & nội thất',cover:'kien-truc',subjects:['pts','cad','vekt','ktcn','ktnt','sketchup','cb','nc','ctkt','datnKT']}
]
const subjectsByCode={
  vdm:'VDM',pts:'Photoshop',ai:'Illustrator',ind:'InDesign',mtcb:'MTCB',mtnc:'MTNC',datn:'ĐATN',
  ctmar:'CTMAR',seo:'SEO',fb:'FB MAR',gg:'GG',plan:'PLAN',cad:'CAD 2D',vekt:'VEKT',ktcn:'KTCN',
  ktnt:'KTNT',sketchup:'SketchUp',cb:'3D CB',nc:'3D NC',ctkt:'CT&KT',datnKT:'ĐATN'
}
const cohorts=[
  ['DKCN163T3',0,[0,1,2]],['DKCN165T3',0,[3]],['DKCN166T2',0,[4,5,6,7]],['B-KNĐK-T3',0,[8,9,10]],
  ['DMPRO06T2',1,[11]],['B-CCPRO-T2',1,[12,13]],['HCK90T2',2,[1,3,5,7]],['KK118T2',2,[2,4,6]],
  ['HCK91T3',2,[8,9]],['KK119T3',2,[10,11]]
].map(([code,track,students])=>({code,track,students,note:''}))
const activeGroupChoices=()=>groups.flatMap((g,id)=>g.closed?[]:[[id,g.code+' · '+g.name]])
const cohortCodes=g=>(g.sources||[]).map(i=>cohorts[i].code).join(' + ')
const subjectGroup=(i,subject)=>groups.find(g=>!g.deleted&&g.subject===subject&&g.sources?.includes(i))
const subjectChoices=(subject,current)=>cohorts.flatMap((c,i)=>{
  const existing=subjectGroup(i,subject)
  return tracks[c.track].subjects.includes(subject)&&(!existing||existing===current)?[[i,c.code+' · '+tracks[c.track].name]]:[]
})
const combinedRoster=ids=>[...new Set(ids.flatMap(i=>cohorts[i].students))]
const period=g=>[g.startDate,g.closedOn].filter(Boolean).map(dateText).join(' – ')
function buildSubject(sources,subject,code,teacher,startDate,endDate,closed=false){
  const cover=subject==='pts'?'do-hoa':tracks[cohorts[sources[0]].track].cover
  groups.push({sources,subject,code,teacher,startDate,closed,closedOn:closed?endDate:null,
    name:subjectsByCode[subject],members:combinedRoster(sources).map(i=>learners[i]),
    cover,art:'grid',days:[],schedule:[],lessons:[],notes:[]})
}
;[
  [[0],'pts','04-14','05-26'],[[0],'ai','06-02','07-02'],[[0],'vdm','08-04','09-08'],
  [[1],'pts','07-14','08-18'],[[1],'ai','08-25','09-29'],[[0,1],'ind','10-01','10-17'],
  [[0,1],'mtcb','10-20','11-14'],[[0,1],'mtnc','11-17','12-26'],
  [[2,4],'pts','09-21','10-21'],[[2],'ai','10-26','11-25'],[[3],'pts','12-03','2027-01-05'],
  [[4],'ctmar','01-05','03-09'],[[5],'ctmar','10-19','11-23'],[[4],'seo','03-23','05-06'],[[4],'plan','05-21','05-28'],
  [[6,7],'pts','05-25','06-24'],[[6,7],'cad','05-25','06-24'],[[6,7],'vekt','06-29','08-12'],
  [[6,7],'ktcn','08-17','09-25'],[[6],'ktnt','10-05','10-23'],[[6,7],'sketchup','10-06','12-09'],
  [[6],'cb','12-14','2027-01-14'],[[8,9],'pts','07-14','08-14'],[[8,9],'cad','09-08','10-10'],
  [[8,9],'vekt','10-15','11-10'],[[8,9],'ktcn','11-12','12-17']
].forEach(([ids,key,start,end],i)=>{
  const until=end.length===5?'2026-'+end:end
  buildSubject(ids,key,key.toUpperCase()+'-'+(101+i),instructors[i%instructors.length],'2026-'+start,until,until<today)
})
function rollStatus(g){
  if(!g)return ['Chưa xếp','neutral']
  if(g.closed)return ['Đã kết thúc','green']
  if(g.startDate>today)return ['Sắp học','amber']
  return g.members.length?['Đang học','blue']:['Mới tạo','neutral']
}
function officeTabs(){
  return `<div class="tabs office-tabs">${[['office','Lớp hiện tại'],['cohorts','Khóa dài hạn'],['archive','Lớp đã kết thúc']].map(([key,label])=>
    `<a href="#${key}" ${page===key?'aria-current="page"':''}>${label}</a>`).join('')}</div>`
}
function classDirectory(){
  const ended=page==='archive'
  const rows=groups.map((g,i)=>({g,i})).filter(({g})=>!g.deleted&&!!g.closed===ended)
  if(ended)rows.sort((a,b)=>b.g.closedOn.localeCompare(a.g.closedOn))
  return title(headings.office,ended?'':action('newGroup',icon('Plus')+'Tạo lớp','primary'))+officeTabs()+
    `<div class="panel inset class-directory">${section((ended?'Đã kết thúc':'Hiện tại')+' · '+rows.length+' lớp',filterBox('Tìm lớp, khóa, giảng viên'))}
    ${rows.map(({g,i})=>{
      const meta=[g.code,g.teacher,g.members.length+' học viên']
      if(g.sources?.length&&g.code!==cohortCodes(g))meta.push(cohortCodes(g))
      if(ended)meta.push('Kết thúc '+dateText(g.closedOn))
      if(g.room)meta.push('Phòng '+g.room)
      const label=g.sources?.length>1?'Lớp chung · ':''
      return `<a class="row" href="#${officeClassRoute(i)}" data-match="${esc([g.name,...meta].join(' '))}">
        <img src="${coverUrl(g.cover)}" alt=""><span class="grow"><strong>${esc(g.name)}</strong>
        <small>${esc(label+meta.join(' · '))}</small></span>
        ${ended?'':i===professionalProgram?badge('Khóa học','blue'):badge(...rollStatus(g))}${icon('ChevronRight')}</a>`
    }).join('')||empty('Chưa có lớp trong mục này.')}</div>`
}
function cohortBoard(){
  const k=tracks[param]?param:0,track=tracks[k],rows=cohorts.map((c,i)=>({c,i})).filter(({c})=>c.track===k)
  const top=`<div class="inline">${action('createCohort',icon('Plus')+'Thêm khóa')}${action('planClass',icon('Users')+'Tạo lớp chung','primary')}</div>`
  return title(headings.office,top)+officeTabs()+`<section class="panel board">
    <div class="board-head">${picker('trackFilter',tracks.map((t,i)=>[i,t.name]),k,'Nhóm khóa dài hạn') }
      ${filterBox('Tìm mã khóa, môn, giảng viên')}${action('exportCohorts',icon('Download')+'Xuất Excel','secondary')}</div>
    <div class="board-info"><strong>${rows.length} khóa · ${track.subjects.length} môn</strong>
      <div class="inline">${[['Đã kết thúc','green'],['Đang học','blue'],['Sắp học','amber'],['Chưa xếp','neutral']].map(([label,tone])=>`<span class="legend-dot ${tone}">${label}</span>`).join('')}</div></div>
    <div class="plan-scroll" tabindex="0" aria-label="Tiến độ theo môn"><table class="plan-grid">
      <thead><tr><th scope="col">Khóa dài hạn</th>${track.subjects.map(s=>`<th scope="col">${subjectsByCode[s]}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(({c,i})=>{
        const cells=track.subjects.map(s=>subjectGroup(i,s))
        const matched=[c.code,c.note,...cells.filter(Boolean).flatMap(g=>[g.code,g.name,g.teacher])].join(' ')
        return `<tr data-match="${esc(matched)}"><th scope="row">${link('cohort/'+i,esc(c.code),'cohort-name','ChevronRight')}
          <small>${c.students.length} học viên · ${cells.filter(g=>g?.closed).length}/${cells.length} môn</small></th>
          ${cells.map((g,j)=>`<td>${boardCell(i,track.subjects[j],g)}</td>`).join('')}</tr>`
      }).join('')}</tbody></table></div>
    <small class="board-foot">${icon('Users')} Lớp chung · Chọn mã khóa để xem lộ trình hoặc chọn một ô để xếp lớp.</small></section>`
}
function boardCell(i,s,g){
  if(!g)return `<button class="plan-cell vacant" data-act="planClass:${i}:${s}" aria-label="Xếp lớp ${subjectsByCode[s]} · ${esc(cohorts[i].code)}">${icon('Plus')}Xếp lớp</button>`
  const [state,tone]=rollStatus(g)
  return `<a class="plan-cell ${tone}" href="#members/${groups.indexOf(g)}" title="${esc(state+' · '+period(g)+' · '+cohortCodes(g))}">
    <strong>${[g.startDate,g.closedOn].filter(Boolean).map(date=>dateText(date).slice(0,5)).join(' – ')}</strong>
    <span>${esc(g.teacher)}${g.sources.length>1?icon('Users'):''}</span><span class="sr">${state}</span></a>`
}
function cohortDetail(){
  const c=cohorts[param]
  if(!c)return accessPage('denied')
  const track=tracks[c.track],list=track.subjects.map(s=>subjectGroup(param,s))
  const done=list.filter(g=>g?.closed).length
  return title(c.code,badge(done+'/'+list.length+' môn đã kết thúc','blue'),['cohorts/'+c.track,'Khóa dài hạn'])+`<div class="split">
    <section class="panel inset plan-detail">${section(track.name)}
    <small>${c.students.length} học viên · ${list.length} môn học</small>${c.note?`<p>${esc(c.note)}</p>`:''}
    ${track.subjects.map((s,j)=>{
      const g=list[j],label=`<span class="subject-index">${String(j+1).padStart(2,'0')}</span><span class="grow"><strong>${subjectsByCode[s]}</strong>
        ${g?`<small>${period(g)} · ${esc(g.teacher)}</small><small>${g.sources.length>1?'Học chung với '+esc(g.sources.filter(id=>id!==param).map(id=>cohorts[id].code).join(', ')):esc(g.code)}</small>`:'<small>Chưa xếp lịch</small>'}</span>`
      return g?link('members/'+groups.indexOf(g),label+badge(...rollStatus(g)),'row','ChevronRight'):
        `<div class="row">${label}${action('planClass:'+param+':'+s,icon('Plus')+'Xếp lớp','link')}</div>`
    }).join('')}</section>
    <section class="panel inset">${section('Học viên trong khóa')}
    ${c.students.map(i=>link('learner/'+i,`<span class="grow"><strong>${esc(learners[i])}</strong><small>${esc(learnerCode(i))}</small></span>`,'row','ChevronRight')).join('')}</section>
    </div>`
}
function classInfo(g){
  const start=g.startDate||g.schedule.find(Boolean)?.date
  return `<div class="class-info">${start?`<small>Ngày bắt đầu · ${dateText(start)}</small>`:''}
    ${g.room?`<small>Phòng học · ${esc(g.room)}</small>`:''}
    ${g.closed?`<small>Đã kết thúc ngày ${dateText(g.closedOn)}</small>`:''}
    ${g.sources?.length?`<div class="inline"><small>${g.sources.length>1?'Lớp chung':'Khóa dài hạn'}</small>
      ${g.sources.map(i=>link('cohort/'+i,esc(cohorts[i].code),'link','ArrowUpRight')).join('')}</div>`:''}</div>`
}
function finishClass(i){
  const g=groups[i]
  if(!g?.closed||g.deleted)return
  showDialog('Mở lại lớp?',`<strong>${esc(g.code+' · '+g.name)}</strong>
    <p>Lớp sẽ trở lại danh sách hiện tại với các thành viên và kết quả đã lưu.</p>
    <div class="inline">${action('close','Hủy')}${action('confirmFinish:'+i,'Mở lại lớp','primary')}</div>`)
}
function confirmFinish(i){
  const g=groups[i]
  if(!g?.closed||g.deleted)return
  g.closed=false
  g.closedOn=null
  officeGroup=i
  render()
  notify('Đã mở lại lớp.')
}
function createCohort(){
  const selected=tracks[param]?param:0
  showDialog('Thêm khóa dài hạn',`<form id="newCohort">
    <label>Chương trình${picker('track',tracks.map((t,i)=>[i,t.name]),selected,'Chương trình')}</label>
    <label>Mã khóa<input name="code" required maxlength="32" placeholder="Ví dụ DKCN167T3"></label>
    <label>Học viên<input type="search" id="cohortSearch" placeholder="Tìm theo tên hoặc mã"></label>
    <div class="cohort-people">${learners.map((name,i)=>`<label><input type="checkbox" name="person" value="${i}"><span>${esc(name)} · ${esc(learnerCode(i))}</span></label>`).join('')}</div>
    <label>Ghi chú<input name="note" maxlength="240" placeholder="Tình trạng của khóa"></label>
    ${errorSlot()}<button class="primary">Tạo khóa</button></form>`)
}
function saveCohort(form,data){
  if(demoRole!=='office')return
  const code=data.code.trim().toUpperCase(),students=new FormData(form).getAll('person').map(Number)
  if(cohorts.some(c=>c.code===code))return notify('Mã khóa đã tồn tại.')
  if(!students.length)return notify('Chọn ít nhất một học viên.')
  cohorts.push({code,students,track:+data.track,note:data.note.trim()})
  go('cohort/'+(cohorts.length-1))
}
function planClass(i,subject){
  classEditor({origin:i==null?null:+i,subject,shared:i==null})
}
document.addEventListener('input',e=>{
  if(['planClass','newCohort'].includes(e.target.form?.id))e.target.form.querySelector('[role=alert]').hidden=true
  if(e.target.id==='cohortSearch'){
    for(const label of document.querySelectorAll('.cohort-people label'))label.hidden=!normalizeText(label.textContent).includes(normalizeText(e.target.value))
  }
})
document.addEventListener('change',e=>{
  const el=e.target
  if(el.id==='trackFilter')go('cohorts/'+el.value)
})

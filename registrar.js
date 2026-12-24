// Nhật ký và trạng thái chỉ có trong tab demo.
const officeHistory=[]
const historyButton=i=>action('historyLog'+(i==null?'':':'+i),icon('Clock3')+'Lịch sử')
function recordChange(i,title,lines){
  if(!lines.length||!learners[i])return
  const role=roles[demoRole]
  officeHistory.unshift({i,title,lines,by:role.user+' · '+role.name,at:new Date().toLocaleString('vi-VN')})
}
function logFeeChanges(i,data){
  const file=studentFiles[i],lines=[]
  file.paid.forEach((paid,n)=>{
    if(paid!==(data['paid'+n]==='on'))lines.push('Đợt '+(n+1)+(paid?' · Đã đóng → Chưa đóng':' · Chưa đóng → Đã đóng'))
  })
  if(file.note!==data.note.trim())lines.push('Ghi chú · '+(file.note||'—')+' → '+(data.note.trim()||'—'))
  recordChange(i,'Cập nhật học phí',lines)
}
function logProgramChanges(i,data){
  const file=studentFiles[i],lines=[]
  file.subjects.forEach((entry,n)=>{
    const label=curriculum[n].name+' · ',next=+data['state'+n],grade=data['grade'+n].replace('.',',')
    if(next!==entry.state)lines.push(label+progressLabels[entry.state]+' → '+progressLabels[next])
    if(grade!==entry.grade)lines.push(label+'Điểm '+(entry.grade||'—')+' → '+(grade||'—'))
  })
  if(file.complete!==(data.completion==='complete'))lines.push(file.complete?'Đã hoàn thành khóa → Đang học':'Đang học → Đã hoàn thành khóa')
  recordChange(i,'Điều chỉnh lộ trình',lines)
}
function showHistory(index){
  const entries=officeHistory.filter(x=>index==null||x.i===+index)
  showDialog('Lịch sử thay đổi',`<div class="office-history">
    <small>${index==null?'Tất cả học viên':esc(learners[index])+' · '+esc(learnerCode(index))} · Trong phiên demo này</small>
    ${entries.map(x=>`<article><strong>${esc(x.title)}</strong>
      ${index==null?link('learner/'+x.i,esc(learners[x.i])+' · '+esc(learnerCode(x.i)),'link',''):''}
      <small>${esc(x.by)} · ${esc(x.at)}</small>
      <ul>${x.lines.map(line=>`<li>${esc(line)}</li>`).join('')}</ul></article>`).join('')||empty('Chưa có thay đổi nào trong phiên này.')}
    </div>`)
  dialog.scrollTop=0
}
function directoryTools(create){
  return `<div class="inline roster-tools">${historyButton()}${action('importRoster',icon('Upload')+'Nhập Excel')}${action('exportRoster',icon('Download')+'Xuất Excel')}${create}</div>`
}
function studyStatusBadge(state){
  return state?badge(icon(state==='Bảo lưu'?'CalendarClock':'Clock3')+state,(state==='Bảo lưu'?'blue':'amber')+' study-state'):''
}
function studyStatus(i){
  const states=new Set(enrolled(learners[i]).map(id=>pausedMemberships.get(membershipKey(i,id))).filter(Boolean))
  return states.size?`<span class="study-states">${[...states].map(studyStatusBadge).join('')}</span>`:''
}
function learnerFilters(){
  return `<div class="learner-filters">
    ${filterBox('Tìm tên, mã, email, điện thoại')}
    ${picker('rosterClass',[['','Tất cả lớp'],...activeGroupChoices()],'','Lọc theo lớp')}
    ${picker('rosterState',[['','Tất cả tình trạng'],['unassigned','Chưa xếp lớp'],['fees','Chưa đóng đủ 3 đợt'],['missing','Có bài chưa nộp'],['late','Có bài quá hạn'],['hold','Bảo lưu'],['pause','Tạm nghỉ']],'','Lọc theo tình trạng')}
    </div><div class="inline filter-count"><strong class="grow" id="matchCount" aria-live="polite">${learners.length} học viên</strong>
    ${action('resetFilters','Xóa bộ lọc','link')}</div>`
}
function learnerPager(kind,label){
  return `<div class="learner-pager" data-pagination="${kind}" data-page="1">
    <span data-page-range aria-live="polite"></span>
    <div class="inline"><label>Mỗi trang <select aria-label="Số học viên mỗi trang · ${label}" data-page-size>
      <option>20</option><option>50</option><option>100</option></select></label>
    <button class="secondary" type="button" data-page-step="-1" aria-label="Trang trước · ${label}">${icon('ChevronLeft')}</button>
    <button class="secondary" type="button" data-page-step="1" aria-label="Trang sau · ${label}">${icon('ChevronRight')}</button></div>
  </div>`
}
function pageLearners(pager,items){
  const size=Number(pager.querySelector('[data-page-size]').value)
  const last=Math.max(1,Math.ceil(items.length/size))
  const current=Math.min(last,Math.max(1,Number(pager.dataset.page)))
  const offset=(current-1)*size
  pager.dataset.page=String(current)
  pager.querySelector('[data-page-range]').textContent=items.length?
    (offset+1)+'–'+Math.min(offset+size,items.length)+' / '+items.length:'0 học viên'
  pager.querySelector('[data-page-step="-1"]').disabled=current===1
  pager.querySelector('[data-page-step="1"]').disabled=current===last
  return items.slice(offset,offset+size)
}
function refreshLearnerPager(pager,reset=false){
  if(!pager)return
  if(reset)pager.dataset.page='1'
  if(pager.dataset.pagination==='directory')return applyLearnerFilter()
  if(pager.dataset.pagination==='members')return applyMembersFilter()
  renderClassRoster(pager.closest('.class-editor'))
}
function paginateLearnerRows(pager,rows,filtered){
  const visible=new Set(pageLearners(pager,filtered))
  for(const row of rows)row.hidden=!visible.has(row)
}
function matchesCondition(i,group,state){
  const name=learners[i],ids=enrolled(name).filter(id=>group===''||id===+group)
  if(group!==''&&!ids.length)return false
  switch(state){
    case 'unassigned':return !ids.length
    case 'fees':return paidCount(i)<3
    case 'hold':
    case 'pause':return ids.some(id=>pausedMemberships.get(membershipKey(i,id))===(state==='hold'?'Bảo lưu':'Tạm nghỉ'))
    case 'late':
    case 'missing':return ids.some(id=>classEnabled(i,id)&&inClass(id).some(t=>
      (state!=='late'||overdue(t))&&!t.submissions.some(s=>s.name===name)))
    default:return true
  }
}
function applyLearnerFilter(){
  const search=normalizeText($('.learner-filters input').value)
  const group=$('#rosterClass').value,state=$('#rosterState').value
  const rows=[...main.querySelectorAll('.account-list [data-index]')]
  const filtered=rows.filter(row=>normalizeText(row.dataset.match).includes(search)&&matchesCondition(+row.dataset.index,group,state))
  const count=filtered.length
  rows.forEach(row=>delete row.dataset.filterMatch)
  filtered.forEach(row=>row.dataset.filterMatch='')
  paginateLearnerRows($('[data-pagination="directory"]'),rows,filtered)
  $('#matchCount').textContent=count+(count===learners.length?'':' / '+learners.length)+' học viên'
  $('#noLearners').hidden=count!==0
  $('[data-act="exportRoster"]').disabled=!count
  $('[data-act="resetFilters"]').hidden=!(search||group||state)
}
function applyMembersFilter(){
  const search=normalizeText($('.member-filter input').value)
  const rows=[...main.querySelectorAll('.member')]
  const filtered=rows.filter(row=>normalizeText(row.dataset.match).includes(search))
  paginateLearnerRows($('[data-pagination="members"]'),rows,filtered)
  $('#noMembers').hidden=!!filtered.length
}
function resetLearnerFilter(){
  for(const field of main.querySelectorAll('.learner-filters input,.learner-filters select'))field.value=''
  refreshLearnerPager($('[data-pagination="directory"]'),true)
}
const movementButton=(i,id)=>action('membership:'+i+':'+id,
  icon('CalendarClock')+(classEnabled(i,id)?'Bảo lưu / tạm nghỉ':'Học lại / đổi trạng thái'),'secondary study-action')
const movementNames={hold:'Bảo lưu',pause:'Tạm nghỉ',resume:'Học lại',transfer:'Chuyển lớp'}
function movementDialog(i,id,selectClass=false){
  const classes=enrolled(learners[i])
  if(!classes.includes(id))return
  const g=groups[id],current=pausedMemberships.get(membershipKey(i,id))
  const choices=availableGroups(i)
  const modes=Object.entries(movementNames).filter(([key,label])=>label!==current&&(key!=='resume'||current))
  showDialog('Bảo lưu & tạm nghỉ',`<form id="movement" data-index="${i}" data-group="${id}">
    <div><strong>${esc(learners[i])} · ${esc(learnerCode(i))}</strong>
    <small>${selectClass?'Tình trạng lớp · ':esc(g.code)+' · '+esc(g.name)+' · '}${current||'Đang học'}</small></div>
    ${selectClass?`<label>Lớp áp dụng${picker('movementClass',classes.map(groupId=>[groupId,groups[groupId].code+' · '+groups[groupId].name]),id,'Lớp áp dụng')}</label>`:''}
    <label>Thao tác${picker('moveKind',modes,current?'resume':'hold','Thao tác')}</label>
    <label id="destinationRow" hidden>Lớp mới${picker('targetGroup',[['','Chọn lớp mới'],...choices],'','Lớp mới')}</label>
    <small id="moveHint" role="status"></small>
    <label>Lý do<textarea name="reason" rows="2" maxlength="300" placeholder="Ghi chú cho giáo vụ"></textarea></label>
    <button class="primary">Xác nhận</button></form>`)
  updateMovement()
}
function updateMovement(){
  const kind=$('#moveKind').value,target=$('#targetGroup'),transfer=kind==='transfer'
  $('#destinationRow').hidden=!transfer
  target.required=transfer
  const full=transfer&&target.options.length===1
  $('#movement .primary').disabled=full
  $('#movement .primary').textContent='Xác nhận '+movementNames[kind].toLowerCase()
  $('#moveHint').textContent=full?'Học viên đã có trong tất cả lớp. Hãy tạo lớp đích trước khi chuyển.':transfer?
    'Học viên rời lớp cũ và vào lớp mới. Bài nộp, điểm và học liệu đã mở vẫn gắn với lớp cũ.':
    kind==='resume'?'Khôi phục quyền vào lớp và tiếp tục từ tiến độ đã lưu.':
    'Giữ chỗ và kết quả, tạm dừng quyền vào riêng lớp này đến khi giáo vụ chọn Học lại.'
}
function saveMovement(form,data){
  if(demoRole!=='office')return
  const i=+form.dataset.index,id=+form.dataset.group,g=groups[id],name=learners[i]
  const key=membershipKey(i,id),before=pausedMemberships.get(key)||'Đang học'
  const kind=data.moveKind,lines=[]
  if(!g?.members.includes(name)||g.closed||!Object.hasOwn(movementNames,kind))return
  if(kind==='transfer'){
    const target=Number(data.targetGroup)
    if(!data.targetGroup||!availableGroups(i).some(([j])=>j===target))return notify('Chọn lớp mới mà học viên chưa tham gia.')
    g.members.splice(g.members.indexOf(name),1)
    pausedMemberships.delete(key)
    enroll(i,target,false)
    lines.push(g.code+' · '+g.name+' ('+before+') → '+groups[target].code+' · '+groups[target].name)
    const saved=stats(id,name),mark=scoreOf(id,name)
    lines.push('Lớp cũ · Đã nộp '+saved.done+'/'+saved.work+' bài · Đã mở '+saved.read+'/'+saved.items+' học liệu'+
      (mark==null?'':' · Điểm môn '+scoreText(mark)+'/10'))
    if(id===professionalProgram)lines.push('Lộ trình đã lưu · '+completedCount(i)+'/'+curriculum.length+' môn hoàn thành')
  }else{
    if(kind==='resume')pausedMemberships.delete(key)
    else pausedMemberships.set(key,movementNames[kind])
    lines.push(g.code+' · '+before+' → '+(pausedMemberships.get(key)||'Đang học'))
  }
  if(data.reason.trim())lines.push('Lý do · '+data.reason.trim())
  recordChange(i,movementNames[kind],lines)
  render()
  notify('Đã cập nhật lớp cho '+name+'.')
}
document.addEventListener('change',e=>{
  const pager=e.target.closest('[data-pagination]')
  if(pager&&e.target.matches('[data-page-size]'))refreshLearnerPager(pager,true)
  if(e.target.matches('.learner-filters select'))refreshLearnerPager($('[data-pagination="directory"]'),true)
  if(e.target.id==='movementClass'&&demoRole==='office'){
    movementDialog(Number(e.target.form.dataset.index),Number(e.target.value),true)
    $('#movementClass').focus()
  }
  if(e.target.id==='moveKind')updateMovement()
})
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-page-step]')
  if(!button)return
  const pager=button.closest('[data-pagination]')
  pager.dataset.page=String(Number(pager.dataset.page)+Number(button.dataset.pageStep))
  refreshLearnerPager(pager)
})

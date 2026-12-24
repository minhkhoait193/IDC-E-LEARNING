const groupExcelCode=g=>g.sources?.length&&g.code===cohortCodes(g)?g.code+' / '+g.subject.toUpperCase():g.code
function classEditor({id=null,origin=null,subject='',shared=false}={}){
  if(demoRole!=='office')return
  const group=groups[id]
  const teachers=teacherOptions()
  if(group&&!teachers.some(([name])=>name===group.teacher))teachers.push([group.teacher,group.teacher])
  if(!teachers.length)return notify('Cần ít nhất một giảng viên đang hoạt động.')
  const subjects=Object.entries(subjectsByCode).filter(([key])=>!shared||subjectChoices(key).length>=2)
  if(!subjects.length)return notify('Chưa có hai khóa cùng chờ xếp một môn.')
  if(!shared)subjects.unshift(['','Lớp độc lập'])
  const selectedSubject=group?.subject||subject||(shared?subjects[0][0]:'')
  const first=group?.schedule.find(Boolean)
  const dialogTitle=group?'Sửa thông tin lớp':shared?'Tạo lớp chung':origin==null?'Tạo lớp học':'Xếp lớp môn học'
  showDialog(dialogTitle,`<form id="${origin!=null||shared?'planClass':'newGroup'}" class="class-editor">
    <div class="class-editor-content">
    <div class="plan-fields">
      <label>Môn theo chương trình${picker('subject',subjects,selectedSubject,'Môn theo chương trình')}</label>
      <label>Tên lớp<input name="name" maxlength="100" required value="${esc(group?.name||subjectsByCode[selectedSubject]||'')}" placeholder="Tên hiển thị"></label>
    </div>
    <fieldset class="class-sources" hidden><legend>Khóa liên quan</legend><div class="class-source-options"></div></fieldset>
    <div class="plan-fields class-meta-fields">
      <label class="generated-code">Mã lớp<input name="code" required maxlength="32" value="${esc(group?.code||'')}"></label>
      <label>Giảng viên${picker('teacher',teachers,group?.teacher,'Giảng viên')}</label>
      <label>Ngày bắt đầu<input type="date" name="startDate" value="${group?.startDate||first?.date||today}" required></label>
      <label>Phòng học<input name="room" maxlength="50" value="${esc(group?.room||first?.room||'')}" placeholder="Ví dụ A2"></label>
    </div>
    <div class="class-roster">
      <section class="class-roster-column">
        <div class="inline"><strong class="grow">Học viên có thể xếp</strong><button type="button" class="link" data-roster-action="all">Thêm tất cả</button></div>
        <select aria-label="Lấy học viên từ lớp liên quan" name="rosterPool"></select>
        <input aria-label="Tìm học viên" type="search" name="rosterSearch" placeholder="Tìm tên hoặc mã học viên">
        ${learnerPager('available','Học viên có thể xếp')}
        <div class="roster-available"></div>
      </section>
      <section class="class-roster-column">
        <div class="inline"><strong class="grow">Học viên trong lớp</strong><span class="roster-total" aria-live="polite"></span></div>
        <small>Kéo học viên vào đây hoặc dùng nút thêm.</small>
        ${learnerPager('selected','Học viên trong lớp')}
        <div class="roster-selected"></div>
      </section>
    </div>
    ${!group&&!selectedSubject?coverPicker():''}</div>
    <div class="class-editor-footer">${errorSlot()}${scheduleWarning()}<button class="primary">${group?'Lưu thay đổi':shared?'Tạo lớp chung':'Tạo lớp'}</button></div></form>`)
  const form=$('.class-editor')
  form.classDraft={id,shared,retainedCode:group?.code||'',sources:new Set(group?.sources||(origin==null?[]:[origin])),
    students:new Set((group?.members||[]).map(name=>learners.indexOf(name)).filter(i=>i>=0))}
  refreshClassSources(form)
}
function refreshClassSources(form){
  const draft=form.classDraft,key=form.elements.subject.value,group=groups[draft.id]
  const choices=subjectChoices(key,group)
  draft.sources=new Set([...draft.sources].filter(id=>choices.some(([value])=>value===id)))
  const fieldset=form.querySelector('.class-sources')
  fieldset.hidden=!key
  fieldset.querySelector('.class-source-options').innerHTML=choices.map(([id,label])=>`<label>
    <input type="checkbox" name="cohort" value="${id}" ${draft.sources.has(id)?'checked':''}>
    <span><strong>${esc(cohorts[id].code)}</strong><small>${esc(label.split(' · ').slice(1).join(' · '))} · ${cohorts[id].students.length} HV</small></span>
  </label>`).join('')||empty('Các khóa của môn này đã có lớp.')
  refreshClassPool(form)
}
function refreshClassPool(form){
  const draft=form.classDraft,key=form.elements.subject.value
  const ids=[...draft.sources].sort((a,b)=>a-b)
  const code=form.elements.code
  code.readOnly=ids.length>0
  code.value=ids.length?ids.map(id=>cohorts[id].code).join(' + '):draft.retainedCode
  code.title=ids.length?code.value:''
  const pool=form.elements.rosterPool,value=pool.value
  const related=groups.flatMap((g,i)=>i!==draft.id&&!g.deleted&&g.members.length&&
    ((key&&g.subject===key)||g.sources?.some(id=>draft.sources.has(id)))?[[i,'Lớp '+g.code+' · '+g.name]]:[])
  if(!key)related.push(...groups.flatMap((g,i)=>i!==draft.id&&!g.closed&&g.members.length?[[i,'Lớp '+g.code+' · '+g.name]]:[]))
  pool.innerHTML=options([['cohorts','Học viên các khóa đã chọn'],['all','Tất cả học viên'],...related],
    value&&value!=='cohorts'&&(value==='all'||related.some(([id])=>String(id)===value))?value:ids.length?'cohorts':'all')
  if(!ids.length)pool.querySelector('option[value="cohorts"]').disabled=true
  refreshLearnerPager(form.querySelector('[data-pagination="available"]'),true)
}
function classPoolStudents(form){
  const source=form.elements.rosterPool.value
  if(source==='all')return learners.map((_,i)=>i)
  if(source==='cohorts')return combinedRoster([...form.classDraft.sources])
  return (groups[source]?.members||[]).map(name=>learners.indexOf(name)).filter(i=>i>=0)
}
function availableClassStudents(form){
  const query=normalizeText(form.elements.rosterSearch.value)
  return classPoolStudents(form).filter(i=>!form.classDraft.students.has(i)&&normalizeText(learners[i]+' '+learnerCode(i)).includes(query))
}
function renderClassRoster(form){
  const {students}=form.classDraft
  const row=(i,selected)=>`<div class="class-roster-person" draggable="${!selected}" data-roster-student="${i}">
    <span class="grow"><strong>${esc(learners[i])}</strong><small>${esc(learnerCode(i))}</small></span>
    <button type="button" class="secondary" data-roster-action="${selected?'remove':'add'}" aria-label="${selected?'Bỏ':'Thêm'} ${esc(learners[i])}">${icon(selected?'X':'Plus')}</button></div>`
  const available=availableClassStudents(form)
  const availablePager=form.querySelector('[data-pagination="available"]')
  const selectedPager=form.querySelector('[data-pagination="selected"]')
  const availablePage=pageLearners(availablePager,available)
  const selectedPage=pageLearners(selectedPager,[...students])
  availablePager.hidden=available.length<=20
  selectedPager.hidden=students.size<=20
  form.querySelector('.roster-available').innerHTML=availablePage.map(i=>row(i,false)).join('')||empty('Không còn học viên phù hợp.')
  form.querySelector('.roster-selected').innerHTML=selectedPage.map(i=>row(i,true)).join('')||empty('Chưa có học viên.')
  form.querySelector('.roster-total').textContent=students.size+' học viên'
  form.querySelector('[data-roster-action="all"]').disabled=!available.length
}
function saveClassEditor(form,data){
  if(demoRole!=='office')return
  const draft=form.classDraft,{subject,teacher,startDate}=data,id=draft.id??groups.length
  const previous=groups[id],room=data.room.trim(),name=data.name.trim()
  const sources=[...draft.sources].sort((a,b)=>a-b)
  if((draft.shared&&sources.length<2)||(subject&&!sources.length))return notify(draft.shared?'Chọn ít nhất hai khóa cùng môn.':'Chọn ít nhất một khóa cho môn này.')
  if(!sources.every(i=>subjectChoices(subject,previous).some(([value])=>value===i)))return notify('Có khóa đã được xếp vào lớp khác cho môn này.')
  if(!teacherOptions().some(([value])=>teacher===value)&&previous?.teacher!==teacher)return notify('Chọn giảng viên đang hoạt động.')
  if(previous?.closedOn&&startDate>previous.closedOn)return notify('Ngày bắt đầu phải trước hoặc bằng ngày lớp đã kết thúc.')
  const code=data.code.trim().toUpperCase()
  if(groups.some((g,i)=>i!==id&&!g.deleted&&g.code===code&&(!subject||!g.subject||g.subject===subject)))return notify('Mã lớp đã tồn tại cho môn này.')
  const oldMembers=previous?.members||[]
  const members=[...draft.students].map(i=>learners[i])
  const group=previous||{art:'grid',days:[],schedule:[],lessons:[],notes:[]}
  const formerCode=previous?groupExcelCode(previous):null
  let schedule=group.schedule
  if(previous){
    const first=previous.schedule.findIndex(Boolean)
    schedule=previous.schedule.map((entry,index)=>{
      if(!entry)return entry
      const moveDate=index===first&&startDate!==(previous.startDate||entry.date)
      return {...entry,date:moveDate?startDate:entry.date,room:!entry.room||entry.room===previous.room?room:entry.room}
    })
    if(!checkClassSchedule(form,id,{...previous,code,name,teacher,members,schedule}))return
  }
  const cover=group.cover||data.cover||(sources.length?tracks[cohorts[sources[0]].track].cover:'studio')
  Object.assign(group,{subject,sources,code,name,teacher,startDate,room,members,cover,schedule})
  if(formerCode&&formerCode!==groupExcelCode(group)){
    group.formerExcelCodes=[...new Set([...(group.formerExcelCodes||[]),formerCode.toUpperCase()])]
  }
  if(!previous)groups.push(group)
  for(const person of new Set([...oldMembers,...members])){
    const before=oldMembers.includes(person),after=members.includes(person)
    if(before===after)continue
    const index=learners.indexOf(person)
    if(!after)pausedMemberships.delete(membershipKey(index,id))
    recordChange(index,after?'Xếp lớp':'Rời lớp',[code+' · '+name])
  }
  go('members/'+id)
  notify(previous?'Đã lưu thông tin lớp.':'Đã tạo lớp.')
}
function deleteClassPrompt(id){
  const g=groups[id]
  if(!g||g.deleted)return
  const n=g.members.length
  showDialog('Xóa lớp học?',`<strong>${esc(g.code+' · '+g.name)}</strong>
    <p class="${n?'urgent':''}">${n?'Lớp đang có '+n+' học viên. Nếu tiếp tục, họ sẽ rời lớp này và mất quyền truy cập nội dung của lớp.':'Lớp này hiện chưa có học viên.'}</p>
    ${inClass(id).length||g.marks?.size?'<p>Bài tập và điểm của lớp sẽ không còn hiển thị trong phiên demo.</p>':''}
    <div class="inline">${action('close','Hủy')}${action('confirmDeleteClass:'+id,'Xác nhận xóa lớp','primary')}</div>`)
  dialog.querySelector('[data-act="close"].secondary')?.focus()
}
function deleteClass(id){
  const group=groups[id]
  if(!group||group.deleted)return
  for(const name of group.members){
    const index=learners.indexOf(name)
    pausedMemberships.delete(membershipKey(index,id))
    recordChange(index,'Xóa lớp',[group.code+' · '+group.name])
  }
  group.deleted=group.closed=true
  officeGroup=activeGroupChoices()[0]?.[0]??0
  go('office')
}
document.addEventListener('change',e=>{
  const field=e.target,form=field.closest('.class-editor')
  if(form){
    form.querySelector('[role=alert]').hidden=true
    if(field.name==='subject'){
      if(field.value)form.elements.name.value=subjectsByCode[field.value]
      refreshClassSources(form)
    }
    if(field.name==='cohort'){
      const ids=form.classDraft.sources,id=Number(field.value)
      if(field.checked)ids.add(id)
      else ids.delete(id)
      form.elements.rosterPool.value='cohorts'
      refreshClassPool(form)
    }
    if(field.name==='rosterPool')refreshLearnerPager(form.querySelector('[data-pagination="available"]'),true)
  }
  if(!field.dataset.lastSession||!field.checked||demoRole!=='teacher')return
  const [id,lesson]=field.dataset.lastSession.split(':').map(Number),g=groups[id]
  if(!assigned(id)||lesson!==g.lessons.length-1)return
  g.closed=true
  g.closedOn=g.schedule[lesson]?.date||today
  for(const name of g.members)recordChange(learners.indexOf(name),'Hoàn thành buổi cuối',[g.code+' · '+g.name])
  go('teachingClasses')
  notify('Đã hoàn thành buổi cuối và kết thúc lớp.')
})
document.addEventListener('input',e=>{
  const field=e.target,form=field.closest('.class-editor')
  if(!form)return
  form.querySelector('[role=alert]').hidden=true
  if(field.name==='code'&&!field.readOnly)form.classDraft.retainedCode=field.value
  if(field.name==='rosterSearch')refreshLearnerPager(form.querySelector('[data-pagination="available"]'),true)
})
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-roster-action]')
  if(!button)return
  const form=button.closest('.class-editor'),students=form.classDraft.students
  const i=Number(button.closest('[data-roster-student]')?.dataset.rosterStudent)
  switch(button.dataset.rosterAction){
    case 'add':students.add(i);break
    case 'remove':students.delete(i);break
    case 'all':availableClassStudents(form).forEach(id=>students.add(id));break
  }
  renderClassRoster(form)
})
document.addEventListener('dragstart',e=>{
  const row=e.target.closest('.roster-available [data-roster-student]')
  if(!row)return
  e.dataTransfer.setData('text/idc-learner',row.dataset.rosterStudent)
  e.dataTransfer.effectAllowed='copy'
})
document.addEventListener('dragover',e=>{
  if(e.target.closest('.class-roster-column:has(.roster-selected)')&&e.dataTransfer.types.includes('text/idc-learner'))e.preventDefault()
})
document.addEventListener('drop',e=>{
  const form=e.target.closest('.class-roster-column:has(.roster-selected)')?.closest('.class-editor')
  const value=e.dataTransfer?.getData('text/idc-learner')
  if(!form||!value)return
  e.preventDefault()
  const index=Number(value)
  if(!availableClassStudents(form).includes(index))return
  form.classDraft.students.add(index)
  renderClassRoster(form)
})

// Dữ liệu của phiên thử, cùng mốc thời gian với biên nhận bài nộp.
const demoClock=today+'T16:00'
const overdue=t=>t.date+'T'+t.time<demoClock
const lateTag=s=>s?.late?badge('Nộp muộn','amber'):''
const scoreText=n=>n==null?'—':n.toLocaleString('vi-VN',{maximumFractionDigits:2})
const scoreOf=(id,name)=>groups[id].marks?.get(name)?.published
const scoreBadge=(id,name)=>scoreOf(id,name)==null?'':badge('Điểm môn '+scoreText(scoreOf(id,name))+' / 10','green')
const lessonTime=s=>s.start+' – '+s.end
groups.forEach(g=>{
  const [start,end]=g.time.split(' – ')
  g.schedule=g.days.map(day=>({date:'2026-12-'+String(day).padStart(2,'0'),start,end,room:g.room}))
})
function sessions(ids){
  return ids.flatMap(([id])=>groups[id].schedule.flatMap((s,i)=>s?[{...s,id,i,g:groups[id]}]:[]))
    .sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))
}
const scheduleWarning=()=>'<div class="schedule-warning" data-schedule-warning role="status" tabindex="-1" hidden></div>'
const roomKey=room=>(room||'').trim().replace(/\s+/g,' ').toUpperCase()
function scheduleConflicts(classId,lesson,slot,group=groups[classId]){
  if(!slot||group.closed)return []
  const members=new Set(group.members)
  const room=roomKey(slot.room)
  const conflicts=[]
  groups.forEach((original,otherId)=>{
    const other=otherId===classId?group:original
    if(other.closed||other.deleted)return
    const students=otherId===classId?[]:other.members.filter(name=>{
      if(!members.has(name))return false
      const index=learners.indexOf(name)
      return classEnabled(index,classId)&&classEnabled(index,otherId)
    })
    other.schedule.forEach((entry,otherLesson)=>{
      if(!entry||(otherId===classId&&otherLesson===lesson)||entry.date!==slot.date||
        entry.start>=slot.end||entry.end<=slot.start)return
      const match={lesson,otherLesson,otherId,entry,group:other}
      if(group.teacher&&group.teacher===other.teacher)conflicts.push({...match,kind:'teacher'})
      if(room&&room===roomKey(entry.room))conflicts.push({...match,kind:'room'})
      if(students.length)conflicts.push({...match,kind:'student',students})
    })
  })
  return conflicts
}
function showScheduleConflicts(form,conflicts){
  const warning=form.querySelector('[data-schedule-warning]')
  const bySession=new Map()
  for(const item of conflicts){
    const key=[item.lesson,item.otherId,item.otherLesson].join('/')
    if(!bySession.has(key))bySession.set(key,[])
    bySession.get(key).push(item)
  }
  warning.hidden=!conflicts.length
  warning.innerHTML=conflicts.length?`<strong>${icon('AlarmClock')} Cảnh báo trùng lịch</strong>
    <ul>${[...bySession.values()].map(items=>{
      const [{group,entry,otherLesson,lesson,ownSlot}]=items
      const own=ownSlot?'Buổi '+(lesson+1)+' ('+lessonTime(ownSlot)+') trùng với ':''
      const labels={teacher:'Trùng giảng viên',room:'Trùng phòng',student:'Trùng lịch học viên'}
      const types=items.map(({kind,students})=>{
        const detail=kind==='teacher'?group.teacher:kind==='room'?entry.room:students.length+' học viên học cả hai lớp'
        return `<small><b>${labels[kind]}</b> · ${esc(detail)}</small>`
      }).join('')
      return `<li>${own}<b>${esc(group.code)}</b> · ${esc(group.name)} · Buổi ${otherLesson+1} · ${dateText(entry.date)} · ${lessonTime(entry)}${types}</li>`
    }).join('')}</ul>
    <small>Điều chỉnh lịch hoặc phân công trước khi lưu.</small>`:''
}
function checkClassSchedule(form,id,proposed){
  const current=groups[id]
  const conflictKey=item=>[item.lesson,item.otherId,item.otherLesson,item.kind].join('/')
  const known=new Map(current.schedule.flatMap((slot,i)=>scheduleConflicts(id,i,slot,current)).map(item=>[conflictKey(item),item]))
  const conflicts=proposed.schedule.flatMap((slot,i)=>scheduleConflicts(id,i,slot,proposed)
    .flatMap(item=>{
      const prior=known.get(conflictKey(item))
      // Một thay đổi hồ sơ không bị chặn bởi lịch trùng đã có sẵn.
      if(prior&&item.kind!=='student')return []
      const students=item.students?.filter(name=>!prior?.students.includes(name))
      if(item.kind==='student'&&!students.length)return []
      return [{...item,students,ownSlot:slot}]
    }))
  showScheduleConflicts(form,conflicts)
  if(conflicts.length)form.querySelector('[data-schedule-warning]').focus()
  return !conflicts.length
}
function scheduleEditor(i){
  const g=groups[param], s=g.schedule[i]
  const fields=`<div id="timeFields">
    <label>Ngày học<input type="date" name="date" value="${s?.date||(!g.lessons.length&&g.startDate)||'2026-12-21'}" required></label>
    <div class="pair"><label>Bắt đầu<input type="time" name="start" required value="${s?.start||'18:30'}"></label>
    <label>Kết thúc<input type="time" name="end" required value="${s?.end||'20:30'}"></label></div>
    <label>Phòng học<input name="room" required maxlength="50" value="${esc(s?.room||g.room||'')}" placeholder="VD: A2"></label></div>`
  showDialog(i==null?'Thêm buổi học':'Lịch buổi '+(i+1),`<form id="scheduleForm" data-index="${i??''}">
    <label>Tên buổi học<input name="name" required value="${esc(g.lessons[i]||'')}"></label>
    <label class="check"><input type="checkbox" name="planned" ${s||i==null?'checked':''}>Xếp lịch cho buổi này</label>
    <fieldset class="timeBox">${fields}</fieldset>
    ${scheduleWarning()}
    <small>Lịch đã xếp sẽ hiện ở cả giảng viên và học viên.</small>
    <button class="primary">${i==null?'Thêm buổi':'Lưu thay đổi'}</button></form>`)
  toggleTime()
}
function toggleTime(){
  const box=$('.timeBox')
  box.hidden=box.disabled=!$('#scheduleForm [name=planned]').checked
  refreshSessionConflicts(box.form)
}
function refreshSessionConflicts(form){
  const {date,start,end,room,planned}=form.elements
  const valid=planned.checked&&date.value&&start.value&&end.value&&start.value<end.value
  const index=form.dataset.index===''?groups[param].lessons.length:Number(form.dataset.index)
  const slot=valid?{date:date.value,start:start.value,end:end.value,room:room.value}:null
  showScheduleConflicts(form,scheduleConflicts(param,index,slot))
}
document.addEventListener('input',event=>{
  const form=event.target.form
  if(form?.id==='scheduleForm'&&event.target.closest('.timeBox'))refreshSessionConflicts(form)
  if(['assign','assignTeacher','planClass','newGroup'].includes(form?.id))form.querySelector('[data-schedule-warning]').hidden=true
})
function saveSession(form,d){
  const g=groups[param],i=form.dataset.index===''?g.lessons.length:+form.dataset.index
  const {date,start,end}=d
  if(d.planned){
    if(start>=end)return notify('Giờ kết thúc phải sau giờ bắt đầu.')
    const conflicts=scheduleConflicts(param,i,{date,start,end,room:d.room})
    showScheduleConflicts(form,conflicts)
    if(conflicts.length)return form.querySelector('[data-schedule-warning]').focus()
  }
  g.lessons[i]=d.name.trim()
  g.schedule[i]=d.planned?{date,start,end,room:d.room.trim()}:null
  if(date){
    calendarGroup='all'
    weekOffset=Math.floor((dayGap(date)+5)/7)
    selectedDay=date
  }
  dialog.close()
  go('studio/'+param+'/'+i)
  notify(d.planned?'Đã cập nhật lịch ngày '+dateText(date):'Buổi học chưa xếp lịch.')
}
function classTabs(id){
  return `<div class="tabs" role="navigation" aria-label="Các mục trong lớp">${[['studio','Nội dung từng buổi','BookOpen'],['tracking','Tiến độ & bài nộp','Users'],['marks','Điểm môn','FileCheck2'],['report','Tổng kết lớp','ChartPie']]
    .map(([key,name,glyph])=>`<a href="#${key}/${id}"${page===key?' aria-current="page"':''}>${icon(glyph)}${name}</a>`).join('')}</div>`
}
function classHeading(id){
  const g=groups[id]
  return title(g.name,badge(esc(g.code),'blue'),['teachingClasses','Lớp tôi dạy'])+classTabs(id)
}
function cellInfo(id,i,name){
  const docs=materials(id,i),work=inClass(id).filter(t=>t.lesson===i)
  const entries=work.map(t=>t.submissions.find(s=>s.name===name))
  const count=docs.filter(r=>r.readers.has(name)).length+entries.filter(Boolean).length
  const total=docs.length+work.length
  const missed=work.some((t,j)=>!entries[j]&&overdue(t))
  const late=entries.some(s=>s?.late)
  const [tone,label]=!total?['neutral','Chưa có nội dung']:missed?['rose','Quá hạn']:late?['amber','Nộp muộn']:count===total?['green','Đã xong']:['blue','Chưa xong']
  return {docs,work,entries,tone,label,ratio:total?count+'/'+total:'—'}
}
function matrix(id){
  const g=groups[id]
  if(!g.members.length||!g.lessons.length)return ''
  return `<section class="panel inset overview">${section('Theo dõi từng buổi',filterBox('Tìm học viên'))}
    <div class="inline key">${['Đã xong','Chưa xong','Quá hạn','Nộp muộn'].map((label,i)=>badge(label,['green','blue','rose','amber'][i])).join('')}</div>
    <div class="scrollgrid" tabindex="0" role="region" aria-label="Bảng theo dõi toàn lớp"><table class="gridtable">
    <thead><tr><th>Học viên</th>${g.lessons.map((l,i)=>`<th title="${esc(l)}">Buổi ${i+1}</th>`).join('')}<th>Đã nộp</th><th>Tiến độ</th></tr></thead>
    <tbody>${g.members.map((name,j)=>{
      const s=stats(id,name)
      return `<tr data-match="${esc(name)}"><th scope="row">${esc(name)}</th>${g.lessons.map((l,i)=>{
        const c=cellInfo(id,i,name)
        return `<td><button class="cell ${c.tone}" data-act="cell:${j}:${i}" aria-label="${esc(name)} · Buổi ${i+1} · ${c.label} ${c.ratio}" title="${esc(l)} · ${c.label}">${c.ratio}</button></td>`
      }).join('')}<td>${s.done}/${s.work}</td><td><b>${s.percent}%</b></td></tr>`
    }).join('')}</tbody></table></div>
    <small>Mỗi ô tính số học liệu đã mở và bài đã nộp trên tổng nội dung của buổi. Chọn ô để xem chi tiết.</small></section>`
}
function inspectCell(j,i){
  const name=groups[param].members[j],c=cellInfo(param,+i,name)
  showDialog(name+' · Buổi '+(+i+1),`<p>${esc(groups[param].lessons[i])}</p>${badge(c.label+' · '+c.ratio,c.tone)}${c.docs.map(r=>`<div class="row"><strong class="grow">${esc(r.title)}</strong>${r.readers.has(name)?badge('Đã mở','green'):badge('Chưa mở','neutral')}</div>`).join('')}
    ${c.work.map((t,k)=>{
      const s=c.entries[k],info=`<strong class="grow">${esc(t.name)}</strong>`
      return s?link('review/'+t.id+'/'+t.submissions.indexOf(s),info+(lateTag(s)||badge('Đã nộp','green')),'row','ChevronRight'):`<div class="row">${info}${overdue(t)?badge('Quá hạn','rose'):badge('Chưa nộp','blue')}</div>`
    }).join('')}`)
}
function markPage(){
  if(!assigned(param))return teachingClasses()
  const g=groups[param]
  if(!g.members.length)return classHeading(param)+empty('Chưa có học viên.')
  return classHeading(param)+`<section class="panel inset">${section('Bảng điểm môn',badge('Thang điểm 10','blue'))}
    <p>Nhập điểm cho từng học viên. Ô trống chưa có điểm sẽ được bỏ qua khi công bố.</p>
    <form id="gradeForm"><div class="scorelist">${g.members.map((name,j)=>{
      const record=g.marks?.get(name),s=stats(param,name)
      return `<label class="scoreline"><span class="grow"><strong>${esc(name)}</strong><small>${learnerCode(learners.indexOf(name))} · Đã nộp ${s.done}/${s.work} bài</small></span>
        ${record?.published!=null?badge('Đã công bố','green'):record?.draft!=null?badge('Bản nháp','amber'):badge('Chưa nhập','neutral')}
        <input aria-label="Điểm ${esc(name)}" type="number" inputmode="decimal" min="0" max="10" step="0.01" placeholder="—" name="score${j}" value="${record?.published??record?.draft??''}" ${record?.published!=null?'readonly':''}></label>`
    }).join('')}</div>
    <div class="inline gradebar"><button class="secondary" value="draft">Lưu nháp</button><button class="primary" value="publish">Công bố điểm môn</button></div></form></section>`
}
function saveScores(d,publish){
  const g=groups[param]
  g.marks??=new Map()
  const values=[]
  g.members.forEach((name,i)=>{
    if(scoreOf(param,name)!=null)return
    const value=d['score'+i]
    if(value!=='')values.push([name,Number(value)])
  })
  if(!values.length&&publish)return notify('Chưa có điểm mới để công bố.')
  for(const name of g.members)if(scoreOf(param,name)==null)g.marks.delete(name)
  values.forEach(([name,draft])=>g.marks.set(name,{draft}))
  render()
  if(!publish)return notify('Đã lưu bản nháp điểm môn.')
  showDialog('Công bố điểm môn?',`<p>${esc(g.code)} · ${values.length} học viên sẽ thấy điểm của mình. Điểm đã công bố được khóa trong bản thử.</p>
    <div class="previewScores">${values.map(([name,n])=>`<div class="row"><span class="grow">${esc(name)}</span><b>${scoreText(n)} / 10</b></div>`).join('')}</div>
    <div class="inline">${action('close','Quay lại') }${action('release','Xác nhận công bố','primary')}</div>`)
}
function releaseScores(){
  const g=groups[param]
  for(const [name,r] of g.marks)if(r.draft!=null&&g.members.includes(name)){
    g.marks.set(name,{published:r.draft})
    recordChange(learners.indexOf(name),'Công bố điểm môn',[g.code+' · '+g.name+' · '+scoreText(r.draft)+' / 10'])
  }
  render()
  notify('Đã công bố điểm môn.')
}
function classReport(){
  const id=param,g=groups[id],office=activeRole==='office'
  if(!g||g.deleted||(!office&&!assigned(id)))return office?officeDetails():teachingClasses()
  const work=inClass(id), list=g.members.map(name=>{
    const s=stats(id,name),submissions=work.flatMap(t=>t.submissions.filter(x=>x.name===name))
    return {...s,name,late:submissions.filter(x=>x.late).length,feedback:submissions.filter(x=>x.feedback).length,score:scoreOf(id,name)}
  })
  const sum=key=>list.reduce((a,v)=>a+v[key],0), graded=list.filter(r=>r.score!=null)
  const metrics=[['Học viên',list.length],['Đã nộp',sum('done')+'/'+sum('work')],['Nộp muộn',sum('late')],['Chờ nhận xét',sum('done')-sum('feedback')],['Điểm TB',graded.length?scoreText(sumScores(graded)/graded.length):'—']]
  return (office?title(g.name,badge(esc(g.code),'blue'),['members/'+id,'Thành viên lớp']):classHeading(id))+`<section class="panel inset report">
    ${section('Báo cáo tổng kết lớp học',action('print','In / Lưu PDF'))}
    <p>${esc(g.code)} · Giảng viên ${esc(g.teacher)} · ${g.lessons.length} buổi · ${work.length} bài tập · ${dateText(today)}</p>
    <div class="totals">${metrics.map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
    ${list.length?`<div class="scrollgrid" tabindex="0"><table class="gridtable"><thead><tr><th>Học viên</th><th>Học liệu</th><th>Đã nộp</th><th>Muộn</th><th>Còn thiếu</th><th>Tiến độ</th><th>Điểm môn</th></tr></thead>
      <tbody>${list.map(r=>`<tr><th scope="row">${esc(r.name)}</th><td>${r.read}/${r.items}</td><td>${r.done}/${r.work}</td><td>${r.late}</td><td>${r.work-r.done}</td><td>${r.percent}%</td><td>${scoreText(r.score)}</td></tr>`).join('')}</tbody></table></div>`:empty('Chưa có học viên.')}
    <small>Điểm trung bình tính trên ${graded.length}/${list.length} học viên đã công bố điểm. Bài nộp muộn vẫn được tính vào số đã nộp.</small></section>`
}
function sumScores(rows){return rows.reduce((sum,r)=>sum+r.score,0)}
const receipts=[
  ['BL-2612-001','2026-12-01','Thiết kế đồ họa chuyên nghiệp','Đợt 2','3.500.000 ₫'],
  ['BL-2609-018','2026-09-01','Thiết kế đồ họa chuyên nghiệp','Đợt 1','3.500.000 ₫']
]
function receiptList(){
  if(studentIndex!==0||!studentFiles[0].paid.slice(0,2).some(Boolean))return ''
  return `<section>${section('Biên lai học phí',badge('Dữ liệu mẫu','neutral'))}<div class="panel list">${receipts.map(([ref,date,,part,amount],i)=>!studentFiles[0].paid[1-i]?'':action('receipt:'+i,`<span class="grow"><strong>${ref}</strong><small>${part} · ${dateText(date)}</small></span><b>${amount}</b>${icon('ChevronRight')}`,'row')).join('')}</div></section>`
}
function receipt(i){
  if(activeRole!=='student'||studentIndex!==0||!studentFiles[0].paid[1-i])return
  const [ref,date,program,part,amount]=receipts[i]
  showDialog('Biên lai học phí',`<div class="receipt">${badge('Minh họa · Không có giá trị thanh toán','amber')}<h3>${ref}</h3>
    <p>${esc(student)} · Mã học viên ${learnerCode(0)}</p><strong>${program}</strong><p>${part} · ${dateText(date)}</p>
    <div class="row"><span class="grow">Đã thu</span><h2>${amount}</h2></div>${action('print','In / Lưu PDF')}</div>`)
}

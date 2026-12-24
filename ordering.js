// Thứ tự độc lập cho từng buổi. Bản sao không mang theo bài nộp hoặc lượt mở.
function contentList(id,i,edit=true){
  return [...materials(id,i,edit),...tasks.filter(t=>t.group===id&&t.lesson===i&&(edit||t.published))]
    .sort((a,b)=>(a.position??Infinity)-(b.position??Infinity))
}
function orderedRow(html,index,length){
  if(length<2)return html
  const controls=`<div class="sorter">
    <button type="button" class="handle" title="Kéo để sắp xếp, hoặc dùng phím lên và xuống" aria-label="Sắp xếp mục ${index+1}"><svg viewBox="0 0 20 20" aria-hidden="true">${[5,10,15].flatMap(y=>[7,13].map(x=>`<circle cx="${x}" cy="${y}" r="1" fill="currentColor" stroke="none"/>`)).join('')}</svg></button>
    <button data-shift="-1" aria-label="Đưa lên" ${index===0?'disabled':''}>${icon('ChevronLeft')}</button>
    <button data-shift="1" aria-label="Đưa xuống" ${index===length-1?'disabled':''}>${icon('ChevronRight')}</button>
  </div>`
  return `<div class="sortable" data-position="${index}">${controls}${html}</div>`
}
function moveItem(row,to){
  const box=row.closest('.ordered'),i=+box.dataset.lesson
  const items=contentList(param,i),from=+row.dataset.position
  if(!assigned(param)||from===to||to<0||to>=items.length)return
  items.splice(to,0,items.splice(from,1)[0])
  items.forEach((item,index)=>item.position=index)
  box.innerHTML=sessionItems(param,i,true)
  box.querySelectorAll('.handle')[to].focus({preventScroll:true})
  notify('Đã đổi thứ tự nội dung buổi '+(i+1)+'.')
}
let drag
document.addEventListener('pointerdown',e=>{
  const handle=e.target.closest('.handle')
  if(!handle||e.button!==0||drag)return
  const row=handle.closest('.sortable')
  drag={handle,row,start:e.clientY,to:+row.dataset.position}
  handle.setPointerCapture(e.pointerId)
  row.classList.add('moving')
})
document.addEventListener('pointermove',e=>{
  if(!drag||!drag.handle.hasPointerCapture(e.pointerId))return
  const {row,start}=drag, rows=[...row.parentNode.children]
  row.style.transform='translateY('+(e.clientY-start)+'px)'
  drag.to=rows.filter(other=>{
    other.classList.remove('dropBefore','dropAfter')
    const rect=other.getBoundingClientRect()
    return other!==row&&e.clientY>rect.top+rect.height/2
  }).length
  if(rows[drag.to]!==row)rows[drag.to].classList.add(drag.to>+row.dataset.position?'dropAfter':'dropBefore')
})
function endDrag(e){
  if(!drag)return
  const {row,to}=drag
  drag=null
  row.style.transform=''
  for(const el of row.parentNode.children)el.classList.remove('moving','dropBefore','dropAfter')
  if(e.type==='pointerup')moveItem(row,to)
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,endDrag)
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&drag)endDrag(e)
  if(!e.target.matches('.handle')||!['ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault()
  const row=e.target.closest('.sortable')
  moveItem(row,+row.dataset.position+(e.key==='ArrowUp'?-1:1))
})
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-shift]')
  if(!btn)return
  const row=btn.closest('.sortable')
  moveItem(row,+row.dataset.position+Number(btn.dataset.shift))
})
function targetLessons(id){
  return [['new','Thêm buổi mới'],...lessonOptions(id)]
}
function copyLesson(i){
  const dest=classOptions().filter(([id])=>id!==param)
  if(!dest.length)return showDialog('Sao chép nội dung',empty('Bạn cần được phân công thêm một lớp để sao chép.'))
  const items=contentList(param,+i)
  showDialog('Sao chép nội dung',`<form id="copyForm" data-source="${i}"><strong>${esc(sessionName(param,+i))}</strong>
    <label>Lớp nhận${picker('destination',dest,dest[0][0],'Lớp nhận')}</label>
    <label>Buổi nhận${picker('destLesson',targetLessons(dest[0][0]),'new','Buổi nhận')}</label>
    <div class="copyitems">${items.map((item,j)=>`<label class="check"><input name="pick${j}" type="checkbox" checked><span>${esc(item.title||item.name)}<small>${kinds[item.kind]||'Bài tập · Bản nháp'}</small></span></label>`).join('')}</div>
    <small>Thêm vào cuối buổi. Nội dung sao chép lưu dưới dạng nháp để bạn xem lại trước khi công bố. Không sao chép bài nộp, điểm hay tiến độ.</small>
    <button class="primary">Sao chép sang lớp</button></form>`)
}
function saveCopy(form,d){
  const id=+d.destination,g=groups[id],src=+form.dataset.source
  if(!assigned(id)||param===id)return
  const selected=contentList(param,src).filter((_,j)=>d['pick'+j])
  if(!selected.length)return notify('Chọn ít nhất một nội dung.')
  const lesson=d.destLesson==='new'?g.lessons.push(groups[param].lessons[src])-1:+d.destLesson
  const old=contentList(id,lesson)
  old.forEach((x,j)=>x.position=j)
  selected.forEach((x,j)=>{
    const copy={...x,group:id,lesson,position:old.length+j}
    if(x.kind)resources.push({...copy,id:nextResource++,readers:new Set(),draft:true})
    else tasks.push({...copy,id:tasks.length,submissions:[],published:false})
  })
  dialog.close()
  go('studio/'+id+'/'+lesson)
  notify('Đã sao chép '+selected.length+' mục sang '+g.code+'.')
}
function releaseFile(url,previous){
  if(!resources.some(r=>r!==previous&&r.url===url))URL.revokeObjectURL(url)
}

// ExcelJS 4.4.0 đóng gói tại chỗ, chỉ nạp khi giáo vụ mở tính năng Excel.
let rosterLibrary
function loadRosterLibrary(){
  if(!rosterLibrary)rosterLibrary=new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='assets/vendor/exceljs.min.js'
    script.onload=()=>resolve(window.ExcelJS)
    script.onerror=()=>{rosterLibrary=null;reject(new Error('Thiếu thư viện Excel'))}
    document.head.append(script)
  })
  return rosterLibrary
}
const rosterHeaders=['Mã học viên','Họ và tên','Email','Điện thoại','Mã lớp','Đợt 1','Đợt 2','Đợt 3']
function exportStudent(i){
  const f=studentFiles[i],ids=enrolled(learners[i])
  const pending=ids.flatMap(id=>classEnabled(i,id)?inClass(id):[]).filter(t=>!t.submissions.some(s=>s.name===learners[i]))
  return [learnerCode(i),learners[i],f.account.email,f.phone,ids.map(id=>groupExcelCode(groups[id])).join(', '),
    ...f.paid.map(p=>p?'Đã đóng':'Chưa đóng'),accountLabels[demoAccountStatus(i)][0],
    ids.filter(id=>!classEnabled(i,id)).map(id=>groups[id].code+' · '+pausedMemberships.get(membershipKey(i,id))).join(', '),
    pending.length,pending.filter(overdue).length,hasProgram(i)?(f.complete?'Đã hoàn thành khóa':'Đang học'):'',
    ...curriculum.flatMap((_,j)=>hasProgram(i)?[progressLabels[f.subjects[j].state],f.subjects[j].grade]:['',''])]
}
function rosterSheet(book,name,headers,rows,widths){
  const sheet=book.addWorksheet(name,{views:[{state:'frozen',ySplit:1,xSplit:1}]})
  sheet.columns=headers.map((header,j)=>({header,width:widths[j]||26,style:{numFmt:'@'}}))
  sheet.addRows(rows)
  sheet.autoFilter={from:{row:1,column:1},to:{row:rows.length+1,column:headers.length}}
  sheet.eachRow((row,n)=>{
    row.height=n===1?42:Math.max(26,...rows[n-2].map((v,j)=>17*Math.ceil(String(v).length/((widths[j]||26)-3))))
    row.eachCell(cell=>{
      cell.alignment={vertical:'middle',horizontal:'left',wrapText:true}
      cell.font={name:'Calibri',size:11,bold:n===1,color:{argb:n===1?'FFFFFFFF':'FF12172E'}}
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:n===1?'FF000523':n%2?'FFF0F3FA':'FFFFFFFF'}}
    })
  })
  return sheet
}
async function writeRoster(template){
  if(demoRole!=='office')return
  const ids=[...main.querySelectorAll('.directory .account-list [data-filter-match]')].map(row=>+row.dataset.index)
  if(!template&&!ids.length)return notify('Không có học viên để xuất.')
  try{
    const Excel=await loadRosterLibrary(),book=new Excel.Workbook()
    const extra=['Tài khoản','Lớp tạm dừng','Bài chưa nộp','Bài quá hạn','Khóa dài hạn',...curriculum.flatMap(s=>[s.name,'Điểm · '+s.name])]
    const rows=template?[['HV-DEMO-01','Mai Ánh','maianh.demo@example.com','0900000000',groups[0].code,'Đã đóng','Chưa đóng','Chưa đóng']]:ids.map(exportStudent)
    rosterSheet(book,'Học viên',template?rosterHeaders:[...rosterHeaders,...extra],rows,[19,28,36,18,51,16,16,16])
    rosterSheet(book,'Danh mục lớp',['Mã lớp','Tên lớp','Giảng viên'],groups.filter(g=>!g.closed).map(g=>[groupExcelCode(g),g.name,g.teacher]),[25,48,28])
    await downloadWorkbook(book,template?'IDC-Mau-hoc-vien.xlsx':'IDC-Hoc-vien-'+ids.length+'.xlsx')
  }catch{notify('Không tạo được tệp Excel. Hãy kiểm tra thư mục assets/vendor.')}
}
async function downloadWorkbook(book,name){
  const buffer=await book.xlsx.writeBuffer()
  if(demoRole!=='office')return
  const url=URL.createObjectURL(new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
  const a=document.createElement('a')
  a.href=url
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function writeCohorts(){
  if(demoRole!=='office')return
  try{
    const Excel=await loadRosterLibrary(),book=new Excel.Workbook()
    const tones={green:'FFE4F6EE',blue:'FFEEF1FF',amber:'FFFFF3DD',neutral:'FFF4F5F9'}
    for(const [index,track] of tracks.entries()){
      const sheet=book.addWorksheet(['Đồ họa','Digital Marketing','Kiến trúc - Nội thất'][index],{views:[{state:'frozen',ySplit:2,xSplit:2}]})
      const last=3+track.subjects.length*3
      for(const [n,s] of ['Mã khóa','Sĩ số','Ghi chú'].entries()){
        const col=n===2?last:n+1
        sheet.mergeCells(1,col,2,col)
        sheet.getCell(1,col).value=s
        sheet.getColumn(col).width=[21,9,40][n]
      }
      track.subjects.forEach((key,j)=>{
        const col=3+j*3
        sheet.mergeCells(1,col,1,col+2)
        sheet.getCell(1,col).value=subjectsByCode[key]
        ;['Bắt đầu','Kết thúc','Giảng viên'].forEach((s,n)=>{
          sheet.getCell(2,col+n).value=s
          sheet.getColumn(col+n).width=n===2?21:15
        })
      })
      for(const r of [1,2]){
        const head=sheet.getRow(r)
        head.height=24
        head.eachCell(cell=>{
          cell.font={bold:true,color:{argb:'FFFFFFFF'}}
          cell.alignment={horizontal:'center',vertical:'middle'}
          cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:r===1?'FF000523':'FF344563'}}
        })
      }
      cohorts.forEach((c,i)=>{
        if(c.track!==index)return
        const row=sheet.addRow([c.code,c.students.length])
        row.height=32
        row.alignment={vertical:'middle',wrapText:true}
        row.getCell(last).value=c.note
        track.subjects.forEach((key,j)=>{
          const g=subjectGroup(i,key)
          if(!g)return
          const [state,tone]=rollStatus(g)
          ;[g.startDate,g.closedOn,g.teacher].forEach((v,n)=>{
            const cell=row.getCell(3+j*3+n)
            cell.value=n<2?(v?new Date(v+'T00:00:00Z'):null):v
            if(n<2)cell.numFmt='dd/mm/yyyy'
            cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:tones[tone]}}
            cell.note=[g.code,state,cohortCodes(g)].join(' · ')
          })
        })
      })
    }
    const rows=groups.filter(g=>g.sources?.length&&!g.deleted).map(g=>[g.code,g.name,cohortCodes(g),g.members.length,g.teacher,g.room||'',dateText(g.startDate),rollStatus(g)[0],g.closedOn?dateText(g.closedOn):''])
    rosterSheet(book,'Lớp môn học',['Mã lớp','Môn','Khóa dài hạn','Sĩ số','Giảng viên','Phòng','Bắt đầu','Trạng thái','Đã kết thúc ngày'],rows,[22,20,38,9,22,16,16,20,20])
    await downloadWorkbook(book,'IDC-Khoa-dai-han.xlsx')
  }catch{notify('Không xuất được lịch khóa dài hạn. Hãy kiểm tra thư viện Excel.')}
}
function importRoster(){
  showDialog('Nhập học viên từ Excel',`<div id="rosterImport">
    <p>Chỉ thêm học viên mới trong phiên demo. Mỗi dòng cần mã học viên, họ tên và email. Hãy dùng dữ liệu giả.</p>
    ${action('templateRoster',icon('Download')+'Tải mẫu Excel','link')}
    <small>Thay dòng ví dụ trong mẫu. Có thể để trống mã lớp hoặc nhập nhiều mã cách nhau bằng dấu phẩy. Đánh dấu từng đợt bằng “Đã đóng” hoặc “Chưa đóng”.</small>
    <label class="drop">${icon('Upload')}Chọn tệp Excel (.xlsx)
      <input type="file" id="rosterFile" class="sr" accept=".xlsx"><span class="file-name">Tối đa 3 MB · 500 học viên</span>
    </label>
    <div id="rosterPreview" aria-live="polite"></div>
    <div class="inline">${action('close','Hủy')}<button type="button" class="primary" data-act="confirmRoster" disabled>Xác nhận nhập</button></div>
  </div>`)
}
function parseRoster(sheet){
  const read=(row,n)=>{
    const val=row.getCell(n).value
    if(val==null)return ''
    if(typeof val==='string'||typeof val==='number')return String(val).trim()
    if(val.richText)return row.getCell(n).text.trim()
    throw new Error('Chỉ dùng văn bản hoặc số, không dùng công thức.')
  }
  if(!sheet||sheet.rowCount>501)throw new Error('Cần trang tính có tối đa 500 dòng dữ liệu.')
  const header=sheet.getRow(1)
  if(!rosterHeaders.every((s,j)=>normalizeText(read(header,j+1))===normalizeText(s)))
    throw new Error('Tám cột đầu chưa khớp mẫu. Hãy tải mẫu và giữ nguyên hàng tiêu đề.')
  const result=[],used=new Set(),names=new Set(learners.map(s=>s.toLowerCase()))
  sheet.eachRow((row,n)=>{
    if(n===1)return
    const entry={n}
    try{
      const values=rosterHeaders.map((_,j)=>read(row,j+1))
      if(!values.some(Boolean))return
      const [login,rawName,rawMail,phone,codes,...fees]=values
      const email=rawMail.toLowerCase(),name=rawName.replace(/\s+/g,' ')
      Object.assign(entry,{login,name,email,phone})
      if(!/^[\p{L}\d_.-]{1,32}$/u.test(login))throw new Error('Thiếu hoặc sai mã học viên.')
      if(!/^[\p{L}\p{M}\d .’'()_-]{1,80}$/u.test(name))throw new Error('Kiểm tra họ tên.')
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw new Error('Email không hợp lệ.')
      if(phone&&!/^[+\d\s().-]{1,22}$/.test(phone))throw new Error('Điện thoại không hợp lệ.')
      for(const key of [login.toLowerCase(),email]){
        const field=key===email?'Email':'Mã học viên'
        if(loginAccount(key))throw new Error(field+' đã tồn tại.')
        if(used.has(key))throw new Error(field+' trùng trong tệp.')
      }
      const ids=codes?codes.split(/[,;]/).map(code=>{
        const normalized=code.trim().toUpperCase()
        let id=groups.findIndex(g=>!g.closed&&groupExcelCode(g).toUpperCase()===normalized)
        if(id<0){
          const matches=groups.flatMap((g,i)=>!g.closed&&g.formerExcelCodes?.includes(normalized)?[i]:[])
          if(matches.length===1)id=matches[0]
        }
        if(id<0)throw new Error('Không tìm thấy lớp “'+code.trim()+'”.')
        return id
      }):[]
      entry.ids=[...new Set(ids)]
      entry.paid=fees.map((s,j)=>{
        const val=normalizeText(s)
        if(['1','x','da dong'].includes(val))return true
        if(['','chua dong','0'].includes(val))return false
        throw new Error('Kiểm tra đợt '+(j+1)+'.')
      })
      if(names.has(name.toLowerCase()))entry.name=name+' ('+login+')'
      if(names.has(entry.name.toLowerCase()))throw new Error('Tên hiển thị trùng.')
      names.add(entry.name.toLowerCase())
      used.add(login.toLowerCase())
      used.add(email)
    }catch(error){entry.error=error.message}
    result.push(entry)
  })
  if(!result.length)throw new Error('Tệp chưa có học viên.')
  return result
}
async function previewRoster(input){
  const file=input.files[0],area=$('#rosterPreview'),button=$('[data-act="confirmRoster"]')
  const run=Symbol()
  input.previewRun=run
  input.records=[]
  button.disabled=true
  button.textContent='Xác nhận nhập'
  input.nextElementSibling.textContent=file?.name||'Tối đa 3 MB · 500 học viên'
  area.textContent=''
  if(!file)return
  if(!/\.xlsx$/i.test(file.name)||file.size>3*1024*1024){area.textContent='Chọn tệp .xlsx tối đa 3 MB.';return}
  area.textContent='Đang kiểm tra tệp…'
  try{
    const Excel=await loadRosterLibrary(),book=new Excel.Workbook()
    await book.xlsx.load(await file.arrayBuffer()).catch(()=>{throw new Error('Không đọc được tệp Excel. Hãy thử lại với mẫu .xlsx.')})
    if(input.previewRun!==run||!input.isConnected||demoRole!=='office')return
    const rows=parseRoster(book.getWorksheet('Học viên')||book.worksheets[0])
    const valid=rows.filter(r=>!r.error)
    input.records=valid
    area.innerHTML=`<strong>${valid.length} hợp lệ · ${rows.length-valid.length} bỏ qua</strong>
      <small>Chỉ nhập 8 cột đầu. Mật khẩu demo ban đầu là ${demoPassword}.</small>
      <div class="import-lines">${rows.map(r=>`<div class="row"><div class="grow"><strong>Dòng ${r.n} · ${esc([r.login,r.name].filter(Boolean).join(' · '))}</strong>
        <small>${r.error?esc(r.error):esc(r.email)+' · '+esc(r.ids.map(id=>groups[id].code).join(', ')||'Chưa xếp lớp')+' · '+r.paid.filter(Boolean).length+'/3 đợt'}</small></div>
        ${r.error?badge('Bỏ qua','amber'):badge('Thêm mới','green')}</div>`).join('')}</div>`
    button.disabled=!valid.length
    if(valid.length)button.textContent='Nhập '+valid.length+' học viên'
  }catch(error){
    if(input.previewRun===run)area.textContent=error.message
  }
}
function confirmRoster(){
  const rows=$('#rosterFile')?.records
  if(demoRole!=='office'||!rows?.length)return
  for(const {login,name,phone,email,ids,paid} of rows){
    const i=learners.length
    learners.push(name)
    studentFiles.push({account:{login,email,password:demoPassword},phone,paid,note:'',complete:false,subjects:curriculum.map(()=>({state:2,grade:''}))})
    ids.forEach(id=>enroll(i,id,false))
    recordChange(i,'Nhập từ Excel',[ids.map(id=>groups[id].code).join(', ')||'Chưa xếp lớp',...paid.map((p,j)=>'Đợt '+(j+1)+' · '+(p?'Đã đóng':'Chưa đóng'))])
  }
  render()
  notify('Đã thêm '+rows.length+' học viên trong phiên demo.')
}
document.addEventListener('change',event=>{
  if(event.target.id==='rosterFile'&&demoRole==='office')previewRoster(event.target)
})

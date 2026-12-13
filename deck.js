// Minimal, editable widescreen presentation. ZIP entries use STORE and UTF-8.
function archive(entries){
 const enc=new TextEncoder(),buf=[],dir=[]
 let size=0,total=0
 const le=(n,w=4)=>Array.from({length:w},(_,i)=>(n>>>(8*i))&255),s=n=>le(n,2)
 for(const [path,xml] of Object.entries(entries)){
  const name=enc.encode(path),bytes=enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+xml)
  let c=-1
  for(const x of bytes){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}
  const head=[...s(20),...s(2048),...s(0),...s(0),...s(33),...le(~c),...le(bytes.length),...le(bytes.length),...s(name.length),...s(0)]
  const local=new Uint8Array([...le(0x04034b50),...head,...name])
  const central=new Uint8Array([...le(0x02014b50),...s(20),...head,...s(0),...s(0),...s(0),...le(0),...le(size),...name])
  buf.push(local,bytes);dir.push(central);size+=local.length+bytes.length;total+=central.length
 }
 return new Blob([...buf,...dir,new Uint8Array([...le(0x06054b50),...le(0),...s(dir.length),...s(dir.length),...le(total),...le(size),...s(0)])],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'})
}
const ns='http://schemas.openxmlformats.org/',off=ns+'officeDocument/2006/relationships',a=ns+'drawingml/2006/main'
const head=' xmlns:p="'+ns+'presentationml/2006/main" xmlns:a="'+a+'" xmlns:r="'+off+'"'
const rel=items=>'<Relationships xmlns="'+ns+'package/2006/relationships">'+items.map(([t,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+off+'/'+t+'" Target="'+path+'"/>').join('')+'</Relationships>'
const escapeXML=t=>String(t).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
const fill=c=>'<a:solidFill><a:srgbClr val="'+c+'"/></a:solidFill>'
const tree=content=>'<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'+content+'</p:spTree>'
function box(id,t,x,y,w,h,pt,col,font='Aptos'){
 const unit=n=>Math.round(n*12700)
 return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="Text '+id+'"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="'+unit(x)+'" y="'+unit(y)+'"/><a:ext cx="'+unit(w)+'" cy="'+unit(h)+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr lIns="0" rIns="0" tIns="0" bIns="0"><a:normAutofit/></a:bodyPr><a:lstStyle/>'+t.split('\n').map(line=>'<a:p><a:r><a:rPr sz="'+pt*100+'">'+fill(col)+'<a:latin typeface="'+font+'"/></a:rPr><a:t>'+escapeXML(line)+'</a:t></a:r></a:p>').join('')+'</p:txBody></p:sp>'
}
export function ppt(slides){
 const f={},master='slideMasters/slideMaster1.xml',layout='slideLayouts/slideLayout1.xml'
 const types={'presentation.xml':'presentation.main',[master]:'slideMaster',[layout]:'slideLayout'}
 f['_rels/.rels']=rel([['officeDocument','ppt/presentation.xml']])
 f['ppt/_rels/presentation.xml.rels']=rel([['slideMaster',master],...slides.map((_,i)=>['slide','slides/slide'+(i+1)+'.xml'])])
 f['ppt/presentation.xml']='<p:presentation'+head+'><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>'+slides.map((_,i)=>'<p:sldId id="'+(256+i)+'" r:id="rId'+(i+2)+'"/>').join('')+'</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>'
 f['ppt/'+master]='<p:sldMaster'+head+'><p:cSld>'+tree('')+'</p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" '+[1,2,3,4,5,6].map(i=>'accent'+i+'="accent'+i+'"').join(' ')+' hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>'
 f['ppt/slideMasters/_rels/slideMaster1.xml.rels']=rel([['slideLayout','../'+layout],['theme','../theme/theme1.xml']])
 f['ppt/'+layout]='<p:sldLayout'+head+' type="blank" preserve="1"><p:cSld name="Blank">'+tree('')+'</p:cSld></p:sldLayout>'
 f['ppt/slideLayouts/_rels/slideLayout1.xml.rels']=rel([['slideMaster','../'+master]])
 const colors={dk1:'102B34',lt1:'FFFFFF',dk2:'16574E',lt2:'F0F6F4',accent1:'1F7467',accent2:'D6A262',accent3:'69B5B4',accent4:'8984C4',accent5:'537FA3',accent6:'BD6C54',hlink:'197869',folHlink:'635199'}
 const solid='<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'
 f['ppt/theme/theme1.xml']='<a:theme xmlns:a="'+a+'" name="Estuary"><a:themeElements><a:clrScheme name="Estuary">'+Object.entries(colors).map(([k,c])=>'<a:'+k+'><a:srgbClr val="'+c+'"/></a:'+k+'>').join('')+'</a:clrScheme><a:fontScheme name="Estuary">'+['major','minor'].map(k=>'<a:'+k+'Font><a:latin typeface="'+(k==='major'?'Georgia':'Aptos')+'"/><a:ea typeface=""/><a:cs typeface=""/></a:'+k+'Font>').join('')+'</a:fontScheme><a:fmtScheme name="Estuary"><a:fillStyleLst>'+solid.repeat(3)+'</a:fillStyleLst><a:lnStyleLst>'+('<a:ln w="12700">'+solid+'</a:ln>').repeat(3)+'</a:lnStyleLst><a:effectStyleLst>'+'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)+'</a:effectStyleLst><a:bgFillStyleLst>'+solid.repeat(3)+'</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>'
 slides.forEach(([tag,title,body],i)=>{
  const path='slides/slide'+(i+1)+'.xml',dark=i===0||i===slides.length-1,ink=dark?'FFFFFF':'102B34',sub=dark?'99EBD4':'176F63'
  types[path]='slide'
  const shapes=box(2,tag.toUpperCase(),62,52,770,42,15,sub)+box(3,title,60,117,840,120,title.length>60?31:41,ink,'Georgia')+box(4,body,62,254,807,211,body.length>235?19:23,ink)+box(5,'—  '+String(i+1).padStart(2,'0')+'   /   '+String(slides.length).padStart(2,'0'),62,480,300,30,13,sub)
  f['ppt/'+path]='<p:sld'+head+'><p:cSld><p:bg><p:bgPr>'+fill(dark?'102B34':'F4F7F5')+'<a:effectLst/></p:bgPr></p:bg>'+tree(shapes)+'</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>'
  f['ppt/slides/_rels/slide'+(i+1)+'.xml.rels']=rel([['slideLayout','../'+layout]])
 })
 f['[Content_Types].xml']='<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'+Object.entries(types).map(([path,t])=>'<Override PartName="/ppt/'+path+'" ContentType="application/vnd.openxmlformats-officedocument.presentationml.'+t+'+xml"/>').join('')+'</Types>'
 return archive(f)
}

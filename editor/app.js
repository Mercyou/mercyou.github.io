'use strict';
if (window.top !== window.self) throw new Error('请直接打开后台')
const $=id=>document.getElementById(id), prefix='moxi-draft:', posts='source/_posts/'
const docs=new Map(), drafts=new Map(), fields=['title','category','tags','body']
let current, token='', busy=false, preview=false
function parse(path,raw){
  raw=raw.replace(/\r\n/g,'\n')
  const m=raw.match(/^---\n([\s\S]*?)\n---\n?/)
  if(!m)throw Error('无法识别文章头部 '+path)
  const meta=jsyaml.load(m[1],{schema:jsyaml.JSON_SCHEMA})
  return {path,raw,meta,title:meta.title,category:[meta.categories].flat().filter(Boolean).join(' / '),
    tags:[meta.tags].flat().filter(Boolean).join('，'),body:raw.slice(m[0].length),images:{}}
}
const page=d=>!d.path.startsWith(posts)
function list(){
  const root=$('list'), q=$('filter').value.toLowerCase()
  root.replaceChildren()
  for(const [heading,items] of [['本地草稿',[...drafts.values()]],['文章',[...docs.values()].filter(d=>!page(d))],['页面',[...docs.values()].filter(page)]]){
    const rows=items.filter(d=>(d.title+d.body).toLowerCase().includes(q)).sort((a,b)=>String(b.meta.date).localeCompare(String(a.meta.date)))
    if(!rows.length)continue
    const h=document.createElement('h3'); h.textContent=heading+' · '+rows.length;root.append(h)
    for(const d of rows){
      const b=document.createElement('button');b.textContent=d.title||'无标题'
      if(current?.path===d.path)b.className='selected'
      const info=document.createElement('small');info.textContent=heading==='文章'?String(d.meta.date).slice(0,10)+'　'+d.category:heading==='页面'?'/'+d.path.split('/')[1]+'/':'仅本机'
      b.append(info);b.onclick=()=>openDoc(drafts.get(d.path)||d);root.append(b)
    }
  }
}
function openDoc(d){
  if(busy)return
  if(current && $('state').textContent==='未保存'&&!confirm('当前草稿未能保存，仍要离开吗？'))return
  current=structuredClone(d);preview=false
  for(const key of fields)$(key).value=d[key]||''
  $('fields').hidden=$('more').hidden=page(d)
  $('remove').hidden=page(d)||!d.raw
  $('discard').hidden=!drafts.has(d.path)
  $('publish').textContent=d.raw?'更新':'发布'
  $('state').textContent=drafts.has(d.path)?'本地草稿':d.raw?'已提交':'新文章'
  $('notice').textContent='';document.querySelector('aside').classList.remove('open')
  $('body').scrollTop=0;render();list()
}
function create(){
  openDoc({path:posts+Date.now()+'-'+crypto.randomUUID().slice(0,6)+'.md',meta:{},category:'随笔',images:{}})
}
function render(){
  $('body').hidden=preview;$('preview').hidden=!preview;$('view').textContent=preview?'编辑':'预览'
  $('count').textContent=$('body').value.replace(/\s/g,'').length+' 字符'
  if(!preview)return
  const p=$('preview')
  p.innerHTML=DOMPurify.sanitize(marked.parse($('body').value.replace('<!-- more -->','')),{
    ALLOWED_TAGS:'p br hr h1 h2 h3 h4 h5 h6 em strong del a ul ol li blockquote code pre table thead tbody tr th td img'.split(' '),
    ALLOWED_ATTR:['src','href','alt','title']})
  for(const img of p.querySelectorAll('img')){
    const src=img.getAttribute('src')
    if(current.images[src])img.src=current.images[src]
  }
  for(const a of p.querySelectorAll('a')){a.target='_blank';a.rel='noopener noreferrer'}
}
function save(){
  if(!current||busy)return
  for(const key of fields)current[key]=$(key).value
  for(const path of Object.keys(current.images))if(!current.body.includes(path))delete current.images[path]
  drafts.set(current.path,current);$('discard').hidden=false
  try{localStorage.setItem(prefix+current.path,JSON.stringify(current));$('state').textContent='已存本机'}
  catch{$('state').textContent='未保存';$('notice').textContent='本机存储不足，请缩小图片或备份正文后清理旧草稿。'}
  render();list()
}
function insert(left,right='',fallback=''){
  const t=$('body'),s=t.selectionStart,e=t.selectionEnd,word=t.value.slice(s,e)||fallback
  preview=false;t.setRangeText(left+word+right,s,e,'end');save();t.focus()
  if(fallback)t.setSelectionRange(s+left.length,s+left.length+word.length)
}
for(const key of fields)$(key).oninput=save
for(const b of document.querySelectorAll('[data-wrap]'))b.onclick=()=>{
  const v=b.dataset.wrap;insert(v,v==='**'?v:'','文字')
}
$('link').onclick=()=>{const u=prompt('输入链接地址','https://');if(u)insert('[',']('+u+')','链接文字')}
$('more').onclick=()=>{if(!$('body').value.includes('<!-- more -->'))insert('\n\n<!-- more -->\n\n')}
$('view').onclick=()=>{preview=!preview;render()}
$('image').onclick=()=>$('file').click()
function image(file){
  if(!file||busy)return
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>1500000)return alert('请使用 1.5 MB 以内的 PNG、JPEG 或 WebP。')
  const reader=new FileReader(),d=current
  reader.onload=()=>{
    if(current!==d||busy)return
    const path='/images/'+crypto.randomUUID()+'.'+file.type.split('/')[1]
    current.images[path]=reader.result;insert('\n![',']('+path+')\n','图片说明')
  }
  reader.readAsDataURL(file)
}
$('file').onchange=e=>{image(e.target.files[0]);e.target.value=''}
$('body').onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();image(e.clipboardData.files[0])}}
$('toggle').onclick=()=>document.querySelector('aside').classList.toggle('open')
$('filter').oninput=list;$('add').onclick=create;$('save').onclick=save
function forget(){drafts.delete(current.path);localStorage.removeItem(prefix+current.path);$('state').textContent=''}
$('discard').onclick=()=>{if(!busy&&confirm('放弃这份本地草稿？线上内容不变。')){forget();docs.has(current.path)?openDoc(docs.get(current.path)):create()}}
async function api(path,method='GET',body,key=token){
  const r=await fetch('https://api.github.com/repos/Mercyou/mercyou.github.io/'+path,{
    method,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},cache:'no-store',redirect:'error',
    body:body?JSON.stringify(body):undefined})
  if(!r.ok)throw Error(({401:'令牌无效或已过期，请重新连接。',403:'请检查令牌的 Contents 写入权限或 API 限额。',404:'请检查令牌是否已授权博客仓库。',422:'提交冲突，请备份当前草稿并刷新。'})[r.status]||'GitHub 请求失败 '+r.status)
  return r.json()
}
$('auth').onclick=()=>{
  if(busy)return
  if(token){token='';$('auth').textContent='连接 GitHub';return}
  $('error').textContent='';$('login').showModal()
}
$('cancel').onclick=()=>$('login').close()
$('login').onclose=()=>{$('token').value=''}
$('connect').onclick=async()=>{
  const k=$('token').value.trim()
  if(!/^github_pat_[a-zA-Z0-9_]+$/.test(k))return $('error').textContent='请使用细粒度令牌。'
  $('connect').disabled=true
  try{
    const repo=await api('','GET',null,k)
    if(!repo.permissions?.push)throw Error('当前账号没有仓库写入权限。')
    if(!$('login').open)return
    token=k;$('auth').textContent='断开 GitHub';$('login').close()
  }catch(e){$('error').textContent=e.message}finally{$('connect').disabled=false}
}
function serialize(d){
  const meta={...d.meta,title:d.title.trim()}
  if(!page(d)){
    if(!meta.date)meta.date=new Date(Date.now()+28800000).toISOString().slice(0,19).replace('T',' ')
    if(d.category!==[meta.categories].flat().filter(Boolean).join(' / '))meta.categories=d.category.trim()||'随笔'
    meta.tags=d.tags.split(/[,，]/).map(s=>s.trim()).filter(Boolean)
  }
  return '---\n'+jsyaml.dump(meta,{schema:jsyaml.DEFAULT_SCHEMA,lineWidth:-1,noRefs:true})+'---\n'+d.body.trim()+'\n'
}
async function commit(d,remove){
  const base=await api('git/commits/'+(await api('git/ref/heads/main')).object.sha)
  const tree=await api('git/trees/'+base.tree.sha+'?recursive=1')
  if(tree.truncated)throw Error('目录过大，请在 GitHub 检查。')
  const old=tree.tree.find(f=>f.path===d.path)
  if(old && d.raw){
    const blob=await api('git/blobs/'+old.sha)
    const raw=new TextDecoder().decode(Uint8Array.from(atob(blob.content),c=>c.charCodeAt(0)))
    if(raw.replace(/\r\n/g,'\n')!==d.raw)throw Error('线上内容已变化，请备份草稿、刷新并核对后再提交。')
  }else if(old||d.raw)throw Error('文件已变化，请刷新核对。')
  const raw=remove?'':serialize(d)
  const changes=[{path:d.path,mode:'100644',type:'blob',...remove?{sha:null}:{content:raw}}]
  if(!remove)for(const [src,url] of Object.entries(d.images)){
    if(!/^\/images\/[a-f0-9-]+\.(png|jpeg|webp)$/.test(src)||!d.body.includes(src))continue
    const blob=await api('git/blobs','POST',{encoding:'base64',content:url.split(',')[1]})
    changes.push({path:'source'+src,mode:'100644',type:'blob',sha:blob.sha})
  }
  const next=await api('git/trees','POST',{base_tree:base.tree.sha,tree:changes})
  const rev=await api('git/commits','POST',{message:(remove?'删除：':'发布：')+d.title,tree:next.sha,parents:[base.sha]})
  await api('git/refs/heads/main','PATCH',{sha:rev.sha,force:false})
  return raw
}
async function submit(remove){
  if(!current||busy)return
  if(!/^source\/(_posts\/[^/]+|about\/index|projects\/index)\.md$/.test(current.path))return
  if(!token)return $('auth').click()
  const d=current
  if(!remove&&(!d.title?.trim()||!d.body?.trim()))return alert('请填写标题和正文。')
  if(!confirm(remove?'确认从博客删除《'+docs.get(d.path).title+'》及本地草稿？历史提交仍会保留。':'公开发布《'+d.title+'》及所含图片到博客和 GitHub？'))return
  busy=true;$('notice').textContent='正在提交…';document.querySelector('main').inert=true
  try{
    const raw=await commit(d,remove)
    forget();busy=false
    if(remove){docs.delete(d.path);create()}else{docs.set(d.path,parse(d.path,raw));openDoc(docs.get(d.path))}
    $('notice').textContent='提交成功，网站正在自动部署。'
  }catch(e){$('notice').textContent=e.message+' 请先核对仓库状态。'}
  finally{busy=false;document.querySelector('main').inert=false}
}
$('publish').onclick=()=>submit(false);$('remove').onclick=()=>submit(true)
async function init(){
  document.querySelector('main').inert=true
  try{
    for(const key of Object.keys(localStorage).filter(k=>k.startsWith(prefix))){
      const d=JSON.parse(localStorage.getItem(key))
      if(/^source\/(_posts\/[^/]+|about\/index|projects\/index)\.md$/.test(d.path))drafts.set(d.path,d)
    }
    for(const row of await (await fetch('library.json',{cache:'no-store'})).json())docs.set(row.path,parse(row.path,row.raw))
  }catch(e){$('notice').textContent='目录加载失败，请刷新。'+e.message;return}
  finally{document.querySelector('main').inert=false}
  if(drafts.size)openDoc(drafts.values().next().value);else create()
}
init()

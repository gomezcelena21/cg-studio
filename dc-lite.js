/* Mini runtime para la plantilla de CG Studio (sc-if / sc-for / {{ valores }}). */
(function(){
const HOLE=/\{\{\s*([^}]*?)\s*\}\}/g, ONE=/^\{\{\s*([^}]*?)\s*\}\}$/;
function get(expr,scope){
  if(expr==='true')return true; if(expr==='false')return false;
  return expr.split('.').reduce((o,k)=>o==null?undefined:o[k],scope);
}
const interp=(s,scope)=>s.replace(HOLE,(_,e)=>{const v=get(e,scope);return v==null||v===false?'':String(v)});
function build(node,scope,out){
  if(node.nodeType===3){out.push(document.createTextNode(interp(node.data,scope)));return}
  if(node.nodeType!==1)return;
  const tag=node.localName;
  if(tag==='sc-if'){
    const m=ONE.exec(node.getAttribute('value')||''); if(m&&get(m[1],scope))node.childNodes.forEach(c=>build(c,scope,out)); return;
  }
  if(tag==='sc-for'){
    const m=ONE.exec(node.getAttribute('list')||''); const list=(m&&get(m[1],scope))||[]; const as=node.getAttribute('as')||'item';
    list.forEach((it,i)=>{const sc=Object.create(scope);sc[as]=it;sc.$index=i;node.childNodes.forEach(c=>build(c,sc,out))}); return;
  }
  const el=document.createElementNS(node.namespaceURI,node.localName);
  for(const a of node.attributes){
    if(a.name.startsWith('hint-'))continue;
    if(a.name==='onclick'){const m=ONE.exec(a.value);const f=m&&get(m[1],scope);if(typeof f==='function')el.__click=f;continue}
    el.setAttribute(a.name,interp(a.value,scope));
  }
  node.childNodes.forEach(c=>build(c,scope,el.__kids=el.__kids||[]));
  (el.__kids||[]).forEach(k=>el.appendChild(k)); delete el.__kids;
  out.push(el);
}
function patch(parent,news){
  const old=Array.from(parent.childNodes);
  news.forEach((n,i)=>{const o=old[i]; if(!o)parent.appendChild(n); else morph(o,n,parent)});
  for(let i=old.length-1;i>=news.length;i--)parent.removeChild(old[i]);
}
function morph(o,n,parent){
  if(o.nodeType!==n.nodeType||(o.nodeType===1&&(o.localName!==n.localName||o.namespaceURI!==n.namespaceURI))){parent.replaceChild(n,o);return}
  if(o.nodeType===3){if(o.data!==n.data)o.data=n.data;return}
  if(o.nodeType!==1)return;
  Array.from(o.attributes).forEach(a=>{if(!n.hasAttribute(a.name))o.removeAttribute(a.name)});
  Array.from(n.attributes).forEach(a=>{if(o.getAttribute(a.name)!==a.value)o.setAttribute(a.name,a.value)});
  o.__click=n.__click;
  patch(o,Array.from(n.childNodes));
}
class DCLogic{
  constructor(props){this.props=props||{};this._cbs=[];this._q=false}
  setState(u,cb){
    const ns=typeof u==='function'?u(this.state):u; this.state=Object.assign({},this.state,ns);
    if(cb)this._cbs.push(cb); if(!this._q){this._q=true;queueMicrotask(()=>{this._q=false;this._render();const c=this._cbs;this._cbs=[];c.forEach(f=>f())})}
  }
}
window.DCLogic=DCLogic;
window.DCLite={mount(C,root,tpl,props){
  const inst=new C(props); const scopeFromVals=()=>inst.renderVals();
  inst._render=()=>{
    const out=[]; tpl.content.childNodes.forEach(c=>build(c,scopeFromVals(),out)); patch(root,out);
    root.querySelectorAll('video[muted]').forEach(v=>{v.muted=true;if(v.paused)v.play&&v.play().catch(()=>{})});
  };
  root.addEventListener('click',e=>{for(let t=e.target;t&&t!==root.parentNode;t=t.parentNode){if(t.__click){t.__click(e);break}}});
  inst._render();
  return inst;
}};
})();

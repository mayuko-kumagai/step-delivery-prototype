'use strict';
const screen = document.querySelector('main');
const modal = document.querySelector('dialog');
const key = 'mishona.step-delivery.v1';
const types = ['テキスト','パネル・ボタン','画像・動画・音声','スタンプ','位置情報'];
const byId = id => document.getElementById(id);
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data = {templates:[], entries:[]};
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (stored && Array.isArray(stored.templates) && Array.isArray(stored.entries)) data = stored;
} catch { /* Keep this prototype usable in browsers without local storage. */ }
const previewIcon = '<svg class="preview-icon" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 5.8v8.4l6-4.2z" fill="currentColor"/></svg>';
function actionIcon(path) {
  return '<svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="currentColor">'+path+'</svg>';
}
const editIcon=actionIcon('<path d="m3 13 9-9 4 4-9 9-5 1zM13 3l1-1q1-1 2 0l2 2q1 1 0 2l-1 1z"/>');
const trashIcon=actionIcon('<path d="M7 2h6l1 2h4v2H2V4h4zm-3 5h12l-1 11H5z"/><path d="M8 9v6m4-6v6" stroke="white" fill="none"/>');
const arrowIcon=actionIcon('<path d="m3 7 7 7 7-7" fill="none" stroke="currentColor" stroke-width="2"/>');
let draft;
let returnFocus;
function persist(next) {
  data = next;
  try {localStorage.setItem(key, JSON.stringify(next));} catch { /* Retain the session copy. */ }
}
function newDraft() {return {name:'', messages:[], body:'', raw:false};}
function page(className, html) {
  if (modal.open) modal.close();
  modal.replaceChildren();
  screen.className = className;
  screen.innerHTML = html;
  window.scrollTo(0,0);
  screen.focus({preventScroll:true});
}
function dialog(title, body, close) {
  if (!modal.open) returnFocus = document.activeElement;
  modal.innerHTML = '<h2 id="dialogTitle">'+title+'</h2><button class="close" aria-label="閉じる">×</button>'+body;
  function dismiss() {
    modal.close();
    if (close) close();
    else returnFocus?.focus();
  }
  modal.querySelector('.close').onclick = dismiss;
  modal.oncancel = event => {event.preventDefault(); dismiss();};
  if (!modal.open) modal.showModal();
  const focus = modal.querySelector('#folder,input:checked,.center button') || modal.querySelector('.close');
  focus?.focus({preventScroll:true});
}
function home() {
  draft = newDraft();
  const rows = data.entries.map((entry,index) => {
    const actions = '<details class="row-menu"><summary class="hint" data-tip="並べ替え・削除" aria-label="配信項目の操作">•••</summary><div><button data-action="up" '+(index===0?'disabled':'')+'>↑　上に移動</button><button data-action="down" '+(index===data.entries.length-1?'disabled':'')+'>↓　下に移動</button><button data-action="delete">削除</button></div></details>';
    return '<div class="saved-row" data-index="'+index+'"><b>'+esc(entry.name || 'テキスト')+'</b><span>'+esc(entry.messages.map(m=>m.body).join('　'))+'</span><button class="play hint" data-tip="プレビュー・テスト" aria-label="プレビュー・テスト">'+previewIcon+'</button>'+actions+'</div>';
  }).join('');
  page('home','<div class="step-meta" aria-label="初回登録後ステップ配信　配信対象：ステップ購読者全員"><button class="audience hint" data-tip="配信対象（絞り込み）の追加・変更" aria-label="配信対象（絞り込み）の追加・変更">›</button></div><div class="step-toolbar"><button class="timing" disabled><span aria-hidden="true"><svg width="20" height="22" viewBox="0 0 20 22" fill="white"><path d="M2 20V9a8 8 0 0 1 16 0v11z"/><circle cx="10" cy="9" r="6" fill="#5799db"/><path d="M10 5v4l3 2" fill="none" stroke="white" stroke-width="1.5"/></svg></span>＋ 配信タイミング</button><button class="batch-preview" disabled><svg viewBox="0 0 24 20" width="20" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 5v11h5M4 10h5M8 3h15M14 10h9M14 16h9"/><path d="M2 1h4v4H2zM9 8h3v3H9zM9 14h3v3H9z"/></svg>一括プレビュー</button><div class="toolbar-count">表示件数： <span>50件　⌄</span></div><span class="bulk-label">一括操作　›</span><span>1~1 / 1件表示　〈 〉</span></div><div class="step-strip" role="img" aria-label="1 ステップ開始直後"></div><div class="step-actions"><button class="blue" id="direct">＋ メッセージ</button><button class="blue" id="templates">＋ テンプレート</button></div>'+(rows || '<p class="warning">メッセージ・エルメアクションが登録されていません（どちらかの登録は必須です）</p>')+'<img class="reference footer-ref" src="assets/step-settings.png" alt="エルメアクション設定　次の配信タイミングを追加　ステップ配信の自動継続　戻る">');
  screen.querySelectorAll('.row-menu button').forEach(button => {
    button.onclick = () => {
      const index = Number(button.closest('.saved-row').dataset.index);
      const entries = data.entries.slice();
      const action = button.dataset.action;
      if (action === 'delete') entries.splice(index,1);
      else {
        const next = action === 'up' ? index-1 : index+1;
        if (next<0 || next>=entries.length) return;
        [entries[index],entries[next]] = [entries[next],entries[index]];
      }
      persist({...data,entries});
      home();
    };
  });
  screen.querySelectorAll('.play').forEach(button=>{
    button.onclick=()=>preview(data.entries[Number(button.closest('.saved-row').dataset.index)]);
  });
  byId('direct').onclick = ()=>editor('step');
  byId('templates').onclick = usage;
}
document.addEventListener('click',event=>{
  document.querySelectorAll('.row-menu[open]').forEach(menu=>{
    if(!menu.contains(event.target)) menu.open=false;
  });
});
function preview(item) {
  const overlay=document.createElement('dialog');
  overlay.setAttribute('aria-labelledby','previewTitle');
  overlay.innerHTML='<h2 id="previewTitle">['+esc(item.name || 'テキスト')+'] プレビュー</h2><button class="close" aria-label="閉じる">×</button><div class="preview-body">'+item.messages.map(m=>'<p>'+esc(m.body)+'</p>').join('')+'</div><div class="center"><button id="previewBack">戻る</button></div>';
  document.body.append(overlay);
  overlay.querySelectorAll('button').forEach(button=>button.onclick=()=>overlay.close());
  overlay.onclose=()=>overlay.remove();
  overlay.showModal();
}
function usage() {
  const choices = [
    ['use','テンプレートをそのまま利用する','※元のテンプレートが編集されたら、自動的に編集が適用されます'],
    ['copy','テンプレートを引用して編集する','※元のテンプレートが編集されても、編集は適用されません'],
    ['new','テンプレートを新規作成する','']
  ];
  dialog('テンプレート利用選択','<div class="options">'+choices.map(([id,title,note],i)=>'<label><input type="radio" name="usage" value="'+id+'" '+(!i?'checked':'')+'><span><strong>'+title+'</strong><small>'+note+'</small></span></label>').join('')+'</div><div class="center"><button class="soft" id="decide">決定</button></div>');
  byId('decide').onclick = ()=>{
    const mode = modal.querySelector(':checked').value;
    if (mode === 'new') nameDialog();
    else picker(mode);
  };
}
function nameFields() {
  return '<label for="name">管理名 <span class="counter" id="nameCount"></span></label><input id="name" maxlength="20" required value="'+esc(draft.name)+'"><label for="folder">フォルダ</label><select id="folder"><option>未分類</option></select>';
}
function bindName() {
  const el = byId('name');
  const update = ()=>{draft.name = el.value; byId('nameCount').textContent=el.value.length+'/20'; el.setCustomValidity('');};
  el.oninput=update;
  update();
}
function valid(el) {
  el.setCustomValidity(el.value.trim() ? '' : '入力してください。');
  return el.reportValidity();
}
function nameDialog() {
  dialog('テンプレート作成','<form class="named" id="createForm">'+nameFields()+'<div class="center"><button class="outline">テンプレートを作成</button></div></form>',usage);
  bindName();
  byId('createForm').onsubmit=e=>{e.preventDefault(); if(valid(byId('name'))) templatePage();};
}
function templatePage() {
  if(draft.isCopy){copyPage();return;}
  const rows = draft.messages.map((m,i)=>'<tr><td><input type="checkbox" class="message-select" aria-label="メッセージ'+(i+1)+'を選択"></td><td>'+esc(m.body)+'</td><td><button class="edit-message" data-index="'+i+'">編集</button></td></tr>').join('');
  page('','<section class="tpl"><div class="top-fields"><div><h1>テンプレート作成</h1><u>テンプレートの配信カウントについて</u></div><div class="field"><label for="name">管理名 <span class="counter" id="nameCount"></span></label><input id="name" required maxlength="20" value="'+esc(draft.name)+'"></div><div class="field"><label for="folder">フォルダ</label><select id="folder"><option>未分類</option></select></div></div><article><h2>メッセージ登録</h2><nav><button class="outline" id="add">＋ メッセージ追加</button><button class="blue" disabled>プレビュー・テスト</button><button disabled>並べ替え</button><button disabled>送信オプション / OFF</button><button disabled>一括削除</button></nav><table><thead><tr><th><input type="checkbox" id="checkAll" aria-label="メッセージをすべて選択"></th><th>内容</th><th>操作</th></tr></thead><tbody>'+(rows || '<tr><td colspan="3" class="empty">メッセージが登録されていません</td></tr>')+'</tbody></table><p id="finishError" class="body-error" hidden>「＋ メッセージ追加」から本文を入力して保存してください。</p><button class="outline" id="finish">保存してステップ配信に追加</button><button class="back" id="back">戻る</button></article></section>');
  bindName();
  const selectAll=byId('checkAll');
  const checks=[...screen.querySelectorAll('.message-select')];
  selectAll.disabled=!checks.length;
  selectAll.onchange=()=>checks.forEach(check=>check.checked=selectAll.checked);
  checks.forEach(check=>check.onchange=()=>{
    const count=checks.filter(box=>box.checked).length;
    selectAll.checked=count===checks.length;
    selectAll.indeterminate=count>0 && count<checks.length;
  });
  const folder=byId('folder');
  folder.onfocus=()=>folder.classList.add('was-opened');
  byId('name').addEventListener('focus',()=>folder.classList.remove('was-opened'));
  function openMessage(index) {
    const message=draft.messages[index];
    draft.body=message?.body ?? '';
    draft.raw=message?.raw ?? false;
    editor('template',index);
  }
  byId('add').onclick=()=>openMessage(draft.messages.length);
  screen.querySelectorAll('.edit-message').forEach(button=>{
    button.onclick=()=>openMessage(Number(button.dataset.index));
  });
  byId('finish').onclick=()=>{
    if(!draft.messages.length){byId('finishError').hidden=false;byId('add').focus();return;}
    if(!valid(byId('name')))return;
    const item = record(draft.messages);
    persist({templates:draft.isCopy ? data.templates : [...data.templates,item],entries:[...data.entries,item]});
    home();
  };
  byId('back').onclick=home;
}
function editor(origin,index) {
  const direct = origin === 'step';
  page('editor','<h1 class="editor-title">メッセージタイプを選択（保存後の変更はできません）</h1><div class="types">'+types.map((t,i)=>'<button '+(i?'disabled':'class="active" aria-pressed="true"')+'>'+t+'</button>').join('')+'</div><div class="tabs"><span class="active">テキスト登録</span><span>URL表示期限・アクション設定</span></div><div class="tools"><label for="body">テキスト登録</label><button disabled>＋ 情報自動挿入</button><button disabled>＋ PDFアップロード</button><button disabled>＋ 絵文字 <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="10" cy="10" r="9"/><path d="M6 11q4 6 8 0"/><circle cx="7" cy="7" r=".65"/><circle cx="13" cy="7" r=".65"/></svg></button></div><div class="length" id="length"></div><textarea id="body" maxlength="5000" aria-describedby="bodyError" required></textarea><div class="body-error" id="bodyError" aria-live="polite" hidden>本文を入力してください。</div><label class="check"><input type="checkbox" id="raw"> <span>このメッセージでは入力したそのままのURLを利用する<br>（そのままのURLを利用する場合、配信・開封の情報取得、URLタップ時アクションが利用できません。）</span></label><p>※ URLの前後には自動的に半角スペースが挿入されます。（Android端末で正常にURLが表示されない場合があるため。）</p><div class="buttons"><button class="soft" id="save">保存</button>'+(direct?'<button class="soft" id="convert">テンプレートにする</button>':'')+'</div><button class="back" id="back">戻る</button>');
  const body=byId('body');
  body.value=draft.body;
  const showError=show=>{byId('bodyError').hidden=!show;body.setAttribute('aria-invalid',String(show));};
  body.onblur=()=>showError(!body.value.trim());
  body.oninput=()=>{if(body.value.trim())showError(false);draft.body=body.value;body.setCustomValidity('');byId('length').textContent=body.value.length.toLocaleString('en-US')+'/5,000';};
  body.oninput();
  function checkBody(){
    if(body.value.trim())return true;
    showError(true);
    body.focus();
    return false;
  }
  byId('raw').checked=draft.raw;
  byId('raw').onchange=e=>draft.raw=e.target.checked;
  byId('back').onclick=direct?home:templatePage;
  byId('save').onclick=()=>{
    if(!checkBody())return;
    const message={body:draft.body, raw:draft.raw};
    if(direct){persist({...data,entries:[...data.entries,record([message])]});home();}
    else {draft.messages[index]=message;templatePage();}
  };
  if(direct)byId('convert').onclick=()=>{if(checkBody())convertPage();};
}
function record(messages) {return {id:crypto.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2),name:draft.name.trim(),messages:messages.slice()};}
function convertPage() {
  page('','<section class="tpl"><h1>テンプレート作成</h1><div class="field">'+nameFields()+'</div><h2>メッセージ登録</h2><div class="carry">'+esc(draft.body)+'</div><button class="soft" id="store">テンプレートを保存する</button><button class="back" id="back">戻る</button></section>');
  bindName();
  byId('back').onclick=()=>editor('step');
  byId('store').onclick=()=>{
    if(!valid(byId('name')))return;
    const item=record([{body:draft.body,raw:draft.raw}]);
    persist({...data,templates:[...data.templates,item]});
    dialog('テンプレートに登録しました','<div class="center"><button class="green" id="commit">ステップ配信に保存</button></div>',home);
    byId('commit').onclick=()=>{persist({...data,entries:[...data.entries,item]});home();};
  };
}
function copyPage() {
  const rows=draft.messages.map((m,i)=>`<tr><td>▣　${esc(m.body)}</td><td class="copy-actions"><button data-edit="${i}" class="edit-message">${editIcon} 編集</button><button class="hint" data-tip="プレビュー・テスト" data-preview="${i}" aria-label="プレビュー">${previewIcon}</button><button data-move="-1" data-index="${i}" ${i===0?'disabled':''} aria-label="上に移動">${arrowIcon}</button><button data-move="1" data-index="${i}" ${i===draft.messages.length-1?'disabled':''} aria-label="下に移動">${arrowIcon}</button><button data-remove="${i}" aria-label="削除">${trashIcon}</button></td></tr>`).join('');
  page('copy-page',`<h1>ステップ内テンプレート編集</h1><p>${esc(draft.name)}</p><table><thead><tr><th>内容</th><th>操作</th></tr></thead><tbody>${rows}</tbody></table><button class="outline" id="finish" ${rows?'':'disabled'}>保存</button><button class="back" id="back">戻る</button>`);
  screen.querySelectorAll('[data-edit]').forEach(button=>button.onclick=()=>{
    const i=Number(button.dataset.edit);
    Object.assign(draft,draft.messages[i]);
    editor('template',i);
  });
  screen.querySelectorAll('[data-preview]').forEach(button=>button.onclick=()=>preview({name:draft.name,messages:[draft.messages[Number(button.dataset.preview)]]}));
  screen.querySelectorAll('[data-move]').forEach(button=>button.onclick=()=>{
    const i=Number(button.dataset.index), j=i+Number(button.dataset.move);
    [draft.messages[i],draft.messages[j]]=[draft.messages[j],draft.messages[i]];
    copyPage();
  });
  screen.querySelectorAll('[data-remove]').forEach(button=>button.onclick=()=>{
    draft.messages.splice(Number(button.dataset.remove),1);
    copyPage();
  });
  byId('back').onclick=()=>picker('copy',draft.sourceIndex);
  byId('finish').onclick=()=>{
    const source=data.templates[draft.sourceIndex];
    const id=source.id || record([]).id;
    const updated={...source,id,messages:draft.messages.slice()};
    const templates=data.templates.slice();
    templates[draft.sourceIndex]=updated;
    const matches=entry=>source.id ? entry.id===source.id : entry.name===source.name && JSON.stringify(entry.messages)===JSON.stringify(source.messages);
    const entries=data.entries.map(entry=>matches(entry)?updated:entry);
    if(!data.entries.some(matches))entries.push(updated);
    persist({templates,entries});home();
  };
}
function picker(mode,selected=-1) {
  const list=data.templates;
  const options=list.map((t,i)=>`<label class="pick"><input type="radio" name="item" value="${i}" ${i===selected?'checked':''}>${esc(t.name)}</label>`).join('');
  dialog('テンプレート選択',`<div class="library"><div><strong>未分類</strong></div><section>${options || '<p>テンプレートが登録されていません</p>'}</section></div><div class="library-actions"><button id="choose" class="green">決定</button><button id="inspect">プレビュー</button></div>`,usage);
  function select(i){
    selected=i;
    byId('choose').disabled=byId('inspect').disabled=i<0;
  }
  select(selected);
  modal.querySelectorAll('[name=item]').forEach(input=>input.onchange=()=>select(Number(input.value)));
  byId('inspect').onclick=()=>preview(list[selected]);
  byId('choose').onclick=()=>{
    const item=list[selected];
    if(mode==='copy'){draft={...newDraft(),name:item.name,isCopy:true,sourceIndex:selected,messages:item.messages.map(message=>({...message}))};copyPage();}
    else{persist({...data,entries:[...data.entries,item]});home();}
  };
}
byId('hideTutorial').onclick = e=>e.target.parentElement.hidden=true;
home();

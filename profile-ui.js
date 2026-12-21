(function(){
'use strict';
const p=window.CybProfile, tg=window.Telegram?.WebApp, el=id=>document.getElementById(id);
if(!p||!el('player-profile'))return;
const dict={
ru:{profile:'Мой путь',new:'Начать путешествие',resume:'Продолжить · эпизод ',done:'Путешествие завершено',world:'Миры',invest:'Расследования',particles:'Наночастицы',cores:'Ядра',echoes:'Эхо',ach:'Достижения',local:'Прогресс на этом устройстве',cloud:'Перенос между устройствами',detail:'Резервная копия Telegram включает игровые решения и прогресс, но не личные размышления. Копирование и восстановление запускаются только вручную.',upload:'Сохранить в Telegram',download:'Проверить копию',undo:'Вернуть предыдущий локальный архив',unavailable:'Облачное копирование доступно в поддерживаемом приложении Telegram.',busy:'Обработка…',saved:'Копия сохранена.',fail:'Не удалось завершить. Локальный прогресс не изменён.',empty:'Сначала начни путешествие и сохрани прогресс.',missing:'В Telegram пока нет копии.',confirmSave:'Заменить существующую копию в Telegram?',confirmRestore:'Восстановить этот архив? Текущее локальное сохранение будет доступно для возврата.',yes:'Подтвердить',no:'Отмена',restored:'Архив восстановлен. Можно продолжить игру.',undone:'Локальный архив переключён.',preview:'Копия от ',badges:['Первый свет','Первый контакт','Освободитель','Слушатель эха','Послание','Все частицы','Все расследования','Humanity Protocol']},
en:{profile:'My journey',new:'Start journey',resume:'Continue · episode ',done:'Journey completed',world:'Worlds',invest:'Investigations',particles:'Nanoparticles',cores:'Cores',echoes:'Echoes',ach:'Achievements',local:'Progress on this device',cloud:'Transfer between devices',detail:'Telegram backup includes gameplay choices and progress, but never private reflections. Backup and restore only run when you request them.',upload:'Back up to Telegram',download:'Check backup',undo:'Switch to previous local archive',unavailable:'Cloud backup requires a supported Telegram app.',busy:'Working…',saved:'Backup saved.',fail:'Could not finish. Local progress was not changed.',empty:'Start your journey and save progress first.',missing:'No Telegram backup yet.',confirmSave:'Replace the existing Telegram backup?',confirmRestore:'Restore this archive? Your current local save will be available to switch back.',yes:'Confirm',no:'Cancel',restored:'Archive restored. You can continue playing.',undone:'Local archive switched.',preview:'Backup from ',badges:['First light','First contact','Liberator','Echo listener','Message','All particles','All investigations','Humanity Protocol']},
zh:{profile:'我的旅程',new:'开始旅程',resume:'继续 · 章节 ',done:'旅程已完成',world:'世界',invest:'调查',particles:'纳米粒子',cores:'核心',echoes:'回声',ach:'成就',local:'本设备进度',cloud:'跨设备转移',detail:'Telegram 备份包含游戏选择及进度，但不包含个人反思。仅在你主动操作时进行备份或恢复。',upload:'备份到 Telegram',download:'查看备份',undo:'切换到上一个本地存档',unavailable:'云备份需要支持此功能的 Telegram 应用。',busy:'处理中…',saved:'备份已保存。',fail:'操作失败，本地进度未改变。',empty:'请先开始旅程并保存进度。',missing:'Telegram 中尚无备份。',confirmSave:'替换现有 Telegram 备份？',confirmRestore:'恢复此存档？可以切换回当前本地存档。',yes:'确认',no:'取消',restored:'存档已恢复，可以继续游戏。',undone:'本地存档已切换。',preview:'备份日期：',badges:['第一束光','首次接触','解放者','回声倾听者','讯息','全部粒子','全部调查','人类协议']}
};
const lang=()=>dict[document.documentElement.lang]||dict.en;
let storage;try{storage=localStorage}catch{}
const cloud=tg?.initData&&tg.CloudStorage&&typeof tg.CloudStorage.getItem==='function'&&(!tg.isVersionAtLeast||tg.isVersionAtLeast('6.9'))?tg.CloudStorage:null;
let busy=false,pending=null,statusKey='';
function status(k){statusKey=k;el('profile-status').textContent=k?lang()[k]:''}
function render(){
 const w=lang(),s=p.summary(p.read(storage));
 for(const node of document.querySelectorAll('[data-profile]'))node.textContent=w[node.dataset.profile]||'';
 el('profile-progress').textContent=s.complete?w.done:s.has?w.resume+String(s.episode).padStart(3,'0'):w.new;
 el('signal-action').textContent=s.complete?w.done:s.has?w.resume+String(s.episode).padStart(3,'0'):w.new;
 el('profile-metrics').replaceChildren(...[[w.world,s.messages+'/10'],[w.invest,s.main+'/40'],[w.particles,s.particles+'/80'],[w.cores,s.cores+'/40'],[w.echoes,s.echoes+'/80']].map(([label,value])=>{let d=document.createElement('div'),b=document.createElement('b'),t=document.createElement('small');b.textContent=value;t.textContent=label;d.append(b,t);return d}));
 el('profile-achievements').replaceChildren(...w.badges.map((name,i)=>{let item=document.createElement('span');item.className=s.earned[i]?'earned':'locked';item.textContent=(s.earned[i]?'✓ ':'○ ')+name;return item}));
 el('profile-upload').disabled=busy||!cloud||!s.has;el('profile-download').disabled=busy||!cloud;
 let previous=false;try{previous=!!storage.getItem(p.PREVIOUS)}catch{}el('profile-undo').hidden=!previous;el('profile-undo').disabled=busy;
 if(!cloud&&!statusKey)status('unavailable');else status(statusKey);
 if(pending)showPending();
}
function showPending(){const w=lang(),box=el('profile-confirm');box.hidden=!pending;if(!pending)return;
 el('profile-confirm-text').textContent=pending.preview? w.preview+new Date(pending.preview.m.time).toLocaleString(document.documentElement.lang)+' · '+w.resume+String(p.summary(pending.preview.b.state).episode).padStart(3,'0')+' · '+w.particles+' '+p.summary(pending.preview.b.state).particles+'/80. '+w.confirmRestore:w.confirmSave;
 el('profile-yes').textContent=w.yes;el('profile-no').textContent=w.no;
}
async function run(fn){if(busy)return;busy=true;status('busy');render();try{await fn()}catch(e){status(e.message==='no-save'?'empty':e.message==='no-cloud'?'missing':'fail')}finally{busy=false;render()}}
el('profile-upload').onclick=()=>run(async()=>{const raw=p.pack(storage),old=await p.manifest(cloud);if(old){pending={raw,old};status('');showPending()}else{await p.backup(cloud,raw,null);status('saved')}});
el('profile-download').onclick=()=>run(async()=>{pending={preview:await p.download(cloud)};status('');showPending()});
el('profile-no').onclick=()=>{pending=null;showPending();status('')};
el('profile-yes').onclick=()=>{if(!pending||busy)return;const x=pending;pending=null;showPending();run(async()=>{if(x.preview){p.restore(storage,x.preview.b);status('restored')}else{await p.backup(cloud,x.raw,x.old);status('saved')}})};
el('profile-undo').onclick=()=>run(async()=>{p.undo(storage);status('undone')});
el('lang').addEventListener('change',()=>render());
addEventListener('storage',e=>{if(e.key===p.SAVE)render()});addEventListener('pageshow',render);
render();
})();

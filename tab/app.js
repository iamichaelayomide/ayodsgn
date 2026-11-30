import {mountMilestoneDescription as mountDescriptionEditor, renderMilestoneDescription as renderDescription} from './milestone-description.js?v=roadmap-format-1';
import {createPeoplePicker} from './people-picker.js?v=1';
import {createInlineEditing} from './inline-edit.js?v=roadmap-items-1';
const app=document.querySelector('#app'),editor=document.querySelector('#editor'),notice=document.querySelector('#notice');
let data=null,csrf='',view='board',person='',query='',stageFilter='',archived=false,periodMode='overview',anchor=today(),selected=null,panelTab='discussion',events=[],nextEvent=null,activityRequest=0,busy=false,lastFocus=null,inviteToken='';
const stageNames={backlog:'Backlog',ready:'Ready',progress:'In progress',review:'Review',done:'Done'},colors=['#2c6bed','#bc8426','#279979','#8565d7','#dc787d'];
const paths={menu:'M4 6h16M4 12h16M4 18h16',logout:'M9 4H4v16h5m5-12 4 4-4 4m-6-4h14',board:'M4 4h16v16H4zM9 4v16m6-16v16',goals:'M5 21V3m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0',roadmap:'m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6zm6-3v15m6-12v15',activity:'M3 12h4l3-8 4 16 3-8h4',members:'M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3m17 0v-3a4 4 0 0 0-2-3M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8m8-8a4 4 0 0 1 0 8',flag:'M5 21V3m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0',research:'M21 21l-5-5m2-7a7 7 0 1 1-14 0 7 7 0 0 1 14 0',people:'M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8m8-8a4 4 0 0 1 0 8m4 11v-3a4 4 0 0 0-2-3',design:'m4 16-1 5 5-1L21 7l-4-4L4 16zm10-10 4 4',build:'m8 5-6 7 6 7m8-14 6 7-6 7m-3-16-2 20',launch:'M5 14c1-6 6-11 15-11 0 9-5 14-11 15l-4-4zm1 0H2l4-6m3 10v4l6-4M5 19l-3 3m12-13h.01',growth:'M4 20V4m0 16h17M8 15l4-5 4 2 5-7',check:'m5 12 4 4L20 5',chevron:'m9 5 7 7-7 7',close:'m6 6 12 12M18 6 6 18',plus:'M12 5v14M5 12h14',search:'M21 21l-5-5m2-7a7 7 0 1 1-14 0 7 7 0 0 1 14 0',refresh:'M20 7a9 9 0 1 0 1 8M20 3v5h-5',comment:'M21 11a8 8 0 0 1-8 8H7l-5 3V11a9 9 0 0 1 19 0',arrow:'M12 19V5m-6 6 6-6 6 6'};
const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.flag}"/></svg>`;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function today(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Lagos',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
const member=email=>data?.members.find(m=>m.email===email),name=email=>member(email)?.name||email.split('@')[0]||'Unassigned';
const initials=email=>name(email).split(/[ ._]+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
const avatar=email=>`<span class="avatar" title="${e(email||'Unassigned')}">${e(email?initials(email):'—')}</span>`;
const active=kind=>data.state[kind].filter(r=>!r.archived),niceDate=d=>d?new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'No date';
const linked=(kind,id)=>data.state[kind].find(r=>r.id===id);
const people=createPeoplePicker({members:()=>data.members,name,avatar,icon,escape:e,onFilter:value=>{person=value;render();}});
const inline=createInlineEditing({record:id=>linked('milestones',id),version:()=>data.version,save:(args,version)=>save('milestone.save',args,version),refresh:async()=>{data=await api('board');},redraw:drawRoadmap,say});
function say(message,error=false){notice.textContent=message;notice.classList.toggle('error',error);notice.classList.add('visible');clearTimeout(say.timer);say.timer=setTimeout(()=>notice.classList.remove('visible'),5000);}
async function api(action,args){const r=await fetch('/api/tab/?action='+action,{method:args?'POST':'GET',headers:args?{'Content-Type':'application/json','X-CSRF-Token':csrf}:{},body:args?JSON.stringify(args):undefined});let json;try{json=await r.json();}catch{throw Error('Tab could not be reached. Your draft is still here.');}if(!r.ok){const err=Error(json.error||'Please try again.');err.status=r.status;throw err;}return json;}
async function save(action,args,expectedVersion=data.version){if(busy)throw Error('A change is still saving.');busy=true;try{const result=await api('mutate',{version:expectedVersion,action,args});data=result;render();if(selected)await loadEvents();return result;}finally{busy=false;}}
async function refresh(){const latest=await api('board');data=latest;render();if(selected)await loadEvents();say('Up to date');}
function loginScreen(message=''){const error=message==='Sign in to Tab.'?'':message;app.innerHTML=`<main class="tab-welcome"><section class="welcome-copy"><a class="brand" href="/">tab<span>•</span></a><div><h1>Building solutions that will change the world.</h1>${inviteToken?'<p class="invite-note">Sign in with your invited email.</p>':''}<button class="primary" data-login>Sign in ${icon('chevron')}</button>${error?`<p class="error" role="alert">${e(error)}</p>`:''}</div><span class="welcome-footnote">A little more together.</span></section><div class="welcome-art"><img src="/tab/images/glass-globe.png" alt="A glass globe connected by silver orbits, representing technology and collaboration across the world."></div></main>`;}
async function beginLogin(){try{const r=await api('login',{invite:inviteToken});location.assign(r.url);}catch(err){say(err.message,true);}}
function shell(){return `<aside class="sidebar"><a href="/" class="brand">tab<span>•</span></a><div class="workspace-badge"><span class="workspace-symbol">t.</span><div><strong>Tab</strong><small>Team workspace</small></div></div><p class="nav-label">WORK TOGETHER</p><nav aria-label="Team navigation">${['board','goals','roadmap','activity','members'].map(v=>`<button data-view="${v}" ${v===view?'aria-current="page"':''}>${icon(v)}<span>${v[0].toUpperCase()+v.slice(1)}</span>${v==='members'?`<small>${data.members.filter(m=>m.status!=='removed').length}</small>`:''}</button>`).join('')}</nav><div class="sidebar-footer">${avatar(data.me.email)}<div><strong>${e(name(data.me.email))}</strong><small>${data.me.role==='admin'?'Team admin':'Team member'}</small></div><button class="text-action logout-action" data-logout>${icon('logout')}<span>Log out</span></button><a class="text-action" href="/tab/connections/">AI connections</a></div></aside><div class="workspace"><header class="topbar"><button class="icon-button mobile-menu-toggle" data-menu aria-label="Open navigation">${icon('menu')}</button><span>Tab <span class="slash">/</span> ${view[0].toUpperCase()+view.slice(1)}</span><div><span class="sync-label">Shared with the team</span><button class="icon-button" data-refresh aria-label="Refresh team workspace">${icon('refresh')}</button></div></header><main id="content" class="content ${selected?'has-inspector':''}">${content()}</main></div><div id="inspector-root"></div>`;}
function render(){if(!data)return;app.innerHTML=shell();const drawer=document.createElement('dialog');drawer.id='mobile-navigation';drawer.setAttribute('aria-label','Team navigation');drawer.innerHTML=`<button class="close-button" data-close-menu aria-label="Close navigation">${icon('close')}</button>`+document.querySelector('.sidebar').outerHTML;app.append(drawer);renderPanel();people.wire();requestAnimationFrame(drawRoadmap);}
function heading(title,description,action=''){return `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div>${action}</div>`;}
function addButton(label,kind){return `<button class="primary" data-new="${kind}">${icon('plus')}${label}</button>`;}
function content(){if(view==='board')return board();if(view==='goals')return goals();if(view==='roadmap')return roadmap();if(view==='members')return members();return heading('Team activity','The story of what changed, and who moved it forward.')+`<section class="surface activity-page" id="activity-list"><p class="empty">Loading activity…</p></section>`;}
function taskCard(t){return `<article class="task-card ${selected?.id===t.id?'selected':''}" data-task="${t.id}" draggable="${!archived}" tabindex="0" role="button" aria-label="Open task: ${e(t.title)}"><div class="card-top"><span class="task-reference">TAB-${data.state.tasks.findIndex(r=>r.id===t.id)+1}</span>${t.blocked?'<span class="pill blocked">Blocked</span>':''}</div><h3>${e(t.title)}</h3>${t.description?`<p class="task-preview">${e(t.description)}</p>`:''}${t.goalId?`<span class="linked-label">${icon('goals')}${e(linked('goals',t.goalId)?.title||'Linked goal')}</span>`:''}<footer><span class="task-date ${t.dueDate&&t.dueDate<today()&&t.stage!=='done'?'overdue':''}">${t.dueDate?niceDate(t.dueDate):'No due date'}</span>${avatar(t.assignee)}</footer></article>`;}
function board(){const rows=data.state.tasks.filter(t=>!!t.archived===archived&&(!person||t.assignee===person)&&(!query||(t.title+' '+t.description).toLowerCase().includes(query.toLowerCase())));return heading("Where we are at right now",'One team. Every owner. Nothing lost between boards.',addButton('Add task','tasks'))+`<div class="board-summary"><span><strong>${rows.filter(t=>t.stage!=='done').length}</strong> open</span><span><i class="dot review"></i><strong>${rows.filter(t=>t.stage==='review').length}</strong> in review</span><span><i class="dot done"></i><strong>${rows.filter(t=>t.stage==='done').length}</strong> done</span><span class="summary-note">${data.me.role==='admin'?'You can approve reviewed work.':'Move finished work to Review for admin approval.'}</span></div><div class="filters">${people.markup('filter',person,'Filter by person')}<div class="filter-tools"><label class="search">${icon('search')}<input type="search" id="task-search" value="${e(query)}" placeholder="Find a task" aria-label="Find a task"></label><label class="sr-only" for="stage-filter">Filter task status</label><select id="stage-filter"><option value="">All statuses</option>${Object.entries(stageNames).map(([v,n])=>`<option value="${v}" ${stageFilter===v?'selected':''}>${n}</option>`).join('')}</select><button class="text-action" data-archived aria-pressed="${archived}">${archived?'Show active':'Archived'}</button></div></div><div class="kanban">${Object.entries(stageNames).filter(([s])=>!stageFilter||s===stageFilter).map(([s,label])=>{const tasks=rows.filter(t=>t.stage===s);return `<section class="lane" data-stage="${s}" aria-label="${label}"><header><h2><i class="dot ${s}"></i>${label}<span>${tasks.length}</span></h2>${!archived&&s!=='done'?`<button class="icon-button" data-new="tasks" data-stage-new="${s}" aria-label="Add task to ${label}">${icon('plus')}</button>`:''}</header><div class="lane-cards">${tasks.map(taskCard).join('')||`<div class="lane-empty">${s==='done'?'Approved work lands here.':'A little room for what’s next.'}</div>`}</div></section>`;}).join('')}</div>`;}
function periodFor(type){const d=new Date(anchor+'T12:00:00Z'),y=d.getUTCFullYear(),m=d.getUTCMonth()+1;if(type==='quarter')return y+'-Q'+Math.ceil(m/3);if(type==='month')return anchor.slice(0,7);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);}
function revealSavedGoal(id) {
    const goal = linked('goals', id);
    if (!goal || view !== 'goals') return;
    const changesType = periodMode !== 'overview' && periodMode !== goal.type;
    const changesPeriod = periodFor(goal.type) !== goal.period;
    if (changesType) periodMode = goal.type;
    if (changesPeriod) {
        if (goal.type === 'week') anchor = goal.period;
        else if (goal.type === 'month') anchor = goal.period + '-01';
        else {
            const month = String((Number(goal.period.at(-1)) - 1) * 3 + 1).padStart(2, '0');
            anchor = goal.period.slice(0, 4) + '-' + month + '-01';
        }
    }
    if (archived || changesType || changesPeriod) {
        archived = false;
        render();
    }
    if (!selected) document.querySelector(`.goal-row[data-id="${id}"]`)?.focus();
}

function periodLabel(type){const p=periodFor(type);return type==='quarter'?p.replace('-',' '):type==='week'?'Week of '+niceDate(p):new Date(p+'-01T12:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric'});}
function goals(){const types=periodMode==='overview'?['quarter','month','week']:[periodMode];return heading("What we’re trying to achieve",'Quarterly direction. Monthly focus. Weekly steps.',addButton('Add goal','goals'))+`<div class="goal-toolbar"><button class="text-action" data-archived aria-pressed="${archived}">${archived?'Show active':'Archived goals'}</button><div class="segments" aria-label="Goal period">${['overview','quarter','month','week'].map(v=>`<button data-period="${v}" aria-pressed="${periodMode===v}">${v[0].toUpperCase()+v.slice(1)}</button>`).join('')}</div><div class="period-navigation"><button class="icon-button reverse" data-period-shift="-1" aria-label="Previous period">${icon('chevron')}</button><label><span class="sr-only">Date within goal period</span><input id="period-anchor" type="date" value="${anchor}"></label><button class="icon-button" data-period-shift="1" aria-label="Next period">${icon('chevron')}</button></div></div>${types.map(type=>{const rows=data.state.goals.filter(g=>!!g.archived===archived).filter(g=>g.type===type&&g.period===periodFor(type));return `<section class="surface goal-section"><header><div><h2>${{quarter:'Quarterly',month:'Monthly',week:'Weekly'}[type]} goals</h2><span>${periodLabel(type)}</span></div><button class="text-action" data-new="goals" data-type-new="${type}">${icon('plus')}Add goal</button></header>${rows.length?rows.map(g=>`<button class="goal-row" data-open="goals" data-id="${g.id}"><span class="goal-status ${g.status}">${g.status==='done'?icon('check'):'<i></i>'}</span><span><strong>${e(g.title)}</strong>${g.parentId?`<small>${e(linked('goals',g.parentId)?.title||'Linked goal')}</small>`:''}</span><span class="pill ${g.status}">${{todo:'To do',progress:'In progress',done:'Done'}[g.status]}</span>${icon('chevron')}</button>`).join(''):'<p class="empty">No goals here yet. Give this period a little direction.</p>'}</section>`;}).join('')}`;}
const collapsedRoadmapSections = new Set();
const roadmapKind = item => item.roadmapKind === 'milestone' ? 'milestone' : 'step';


function roadmapItems(sectionId, showArchived = false) {
    return data.state.milestones
        .filter(item => item.sectionId === sectionId && !!item.archived === showArchived)
        .sort((a, b) => a.position - b.position);
}

function roadmap() {
    const sections = data.state.roadmapSections.map(section => ({section, items: roadmapItems(section.id, archived)}));
    const visible = archived ? sections.filter(({items}) => items.length) : sections;
    const addSection = archived ? '' : `<button class="primary" data-new-section>${icon('plus')}Add section</button>`;
    return heading('Where we’re headed.', 'Plan the steps and milestones ahead.', addSection)
        + `<div class="roadmap-toolbar"><button class="text-action" data-archived aria-pressed="${archived}">${archived ? 'Show active' : 'Archived items'}</button></div>
        <div class="roadmap-sections">${visible.length
            ? visible.map(({section, items}) => roadmapSection(section, items)).join('')
            : '<p class="empty">No archived items.</p>'}</div>`;
}

function roadmapSection(section, items) {
    const id = e(section.id), title = e(section.title);
    const expanded = !collapsedRoadmapSections.has(section.id);
    const milestones = items.filter(item => roadmapKind(item) === 'milestone').length;
    const steps = items.length - milestones;
    const counts = [steps ? `${steps} ${steps === 1 ? 'step' : 'steps'}` : '',
        milestones ? `${milestones} ${milestones === 1 ? 'milestone' : 'milestones'}` : ''].filter(Boolean);
    let stepNumber = 0;
    return `<section class="roadmap-section" aria-labelledby="roadmap-heading-${id}">
        <header class="roadmap-section-header">
            <h2 id="roadmap-heading-${id}"><button type="button" class="roadmap-section-toggle" data-section-toggle="${id}"
                aria-expanded="${expanded}" aria-controls="roadmap-body-${id}">${icon('chevron')}<span>${title}</span></button></h2>
            <span class="roadmap-count">${counts.join(' · ')}</span>
            ${archived ? '' : `<div class="roadmap-section-actions">
                <button type="button" class="text-action" data-rename-section="${id}" aria-label="Rename ${title}">Rename</button>
                <button type="button" class="text-action" data-new="milestones" data-section-new="${id}" data-roadmap-kind="step" aria-label="Add step to ${title}">${icon('plus')}Add step</button>
                <button type="button" class="text-action" data-new="milestones" data-section-new="${id}" data-roadmap-kind="milestone" aria-label="Add milestone to ${title}">${icon('flag')}Add milestone</button>
            </div>`}
        </header>
        <div class="roadmap-section-body" id="roadmap-body-${id}" ${expanded ? '' : 'hidden'}>
            ${items.length ? `<div class="roadmap-track">
                <svg class="roadmap-path" aria-hidden="true"><path fill="none" stroke="#d8dee8" stroke-width="3" stroke-dasharray="5 8" stroke-linecap="round"/></svg>
                <ol class="roadmap">${items.map((item, i) => {
                    const number = roadmapKind(item) === 'step' ? ++stepNumber : null;
                    return roadmapCard(item, number, i, items.length);
                }).join('')}</ol>
            </div>` : '<p class="roadmap-empty">No steps or milestones yet.</p>'}
        </div>
    </section>`;
}

function roadmapCard(item, number, index, total) {
    const kind = roadmapKind(item);
    const label = number === null ? 'Milestone' : `Step ${String(number).padStart(2, '0')}`;
    const title = item.title || `Give this ${kind} a name`;
    const tasks = active('tasks').filter(task => task.milestoneId === item.id);
    const done = tasks.filter(task => task.stage === 'done').length;
    return `<li style="--milestone-color:${kind === 'milestone' ? '#353b45' : colors[index % colors.length]}" data-mile="${item.id}" data-step-section="${item.sectionId}"
        data-roadmap-kind="${kind}" draggable="${!archived}">
        <div class="path-marker"><button data-open="milestones" data-id="${item.id}" aria-label="Open ${label.toLowerCase()}: ${e(title)}">${icon(item.icon)}</button></div>
        <article class="milestone-card">
            <div class="milestone-main" data-id="${item.id}">
                <span class="eyebrow">${label}${item.targetDate ? ' · ' + niceDate(item.targetDate) : ''}</span>
                <h2 data-inline-field="title" tabindex="0" role="button" aria-label="Edit ${kind} title" title="Double-click to edit"
                    class="${item.title ? '' : 'placeholder'}">${e(title)}</h2>
                <div data-inline-field="description" tabindex="0" role="button" aria-label="Edit ${kind} description" title="Double-click to edit"
                    class="milestone-description ${item.description ? '' : 'placeholder'}">${renderDescription(item, e, kind === 'milestone' ? 'What will this milestone mark?' : 'What needs to happen in this step?')}</div>
            </div>
            <footer><span>${tasks.length ? `${done} of ${tasks.length} tasks done` : ''}</span><div>
                <button class="icon-button reverse" data-reorder="${item.id}" data-direction="-1" aria-label="Move ${label.toLowerCase()} up" ${index === 0 || archived ? 'disabled' : ''}>${icon('chevron')}</button>
                <button class="icon-button" data-reorder="${item.id}" data-direction="1" aria-label="Move ${label.toLowerCase()} down" ${index === total - 1 || archived ? 'disabled' : ''}>${icon('chevron')}</button>
                <button class="text-action" ${archived ? 'data-open' : 'data-edit'}="milestones" data-id="${item.id}">${archived ? 'View' : 'Edit'}</button>
            </div></footer>
        </article>
    </li>`;
}

function members(){return heading('The people behind the plan.','Everyone contributes. Admins review and approve completed work.',data.me.role==='admin'?'<button class="primary" data-invite-new>'+icon('plus')+'Invite member</button>':'')+`<section class="surface members-table"><div class="member-table-head"><span>Member</span><span>Role</span><span>Access</span><span></span></div>${data.members.map(m=>`<article class="member-row">${avatar(m.email)}<div class="member-identity"><strong>${e(name(m.email))}</strong><span>${e(m.email)}</span></div><span class="member-role">${m.role==='admin'?'Admin':'Member'}</span><span class="pill ${m.status}">${{active:'Active',pending:'Not joined',removed:'Removed'}[m.status]}</span>${data.me.role==='admin'?`<div class="member-actions">${m.status!=='active'?`<button class="text-action" data-invite="${e(m.email)}">Prepare invite</button>`:`<button class="text-action" data-role="${e(m.email)}" data-next-role="${m.role==='admin'?'member':'admin'}">Make ${m.role==='admin'?'member':'admin'}</button>`}${m.status!=='removed'?`<button class="text-action danger" data-remove="${e(m.email)}">Remove</button>`:''}</div>`:''}</article>`).join('')}</section><p class="fine">Invitations are email-bound and expire after seven days. Preparing one does not send an email.</p>`;}
function itemComments(){return data.state.comments.filter(c=>c.itemId===selected.id&&c.kind===selected.kind);}
const eventVerb=kind=>({'section.save':'saved roadmap section','task.save':'updated task','goal.save':'updated goal','milestone.save':'saved a roadmap item','task.archive':'archived task','task.restore':'restored task','goal.archive':'archived goal','goal.restore':'restored goal','milestone.archive':'archived a roadmap item','milestone.restore':'restored a roadmap item','milestone.reorder':'reordered the roadmap','member.join':'joined Tab','member.invite':'prepared an invitation','member.role':'changed a member’s role','member.remove':'removed team access','comment.add':'added a comment'}[kind]||kind);
function eventList(rows){return rows.map(r=>`<article class="event"><span class="event-symbol">${icon(r.kind.startsWith('member')?'members':r.kind==='comment.add'?'comment':'activity')}</span><div><p><strong>${e(r.actor_name||name(r.actor))}</strong> ${eventVerb(r.kind)}${r.kind==='member.join'?'':` <span>${e(r.title)}</span>`}</p><time datetime="${e(r.created_at)}">${new Date(r.created_at).toLocaleString('en-GB',{timeZone:'Africa/Lagos',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time>${r.kind==='comment.add'?'':`<details><summary>${icon('chevron')}<span>See changes</span></summary>${Object.entries(r.changes).filter(([key])=>key!=='id').map(([k,v])=>`<p class="change-line"><strong>${e(k==='descriptionDelta'?'Description formatting':k==='roadmapKind'?'Type':k==='sectionId'?'Section':k)}</strong> ${Array.isArray(v)&&v.length===2?`${e(formatValue(k,v[0]))} ${icon('chevron')} ${e(formatValue(k,v[1]))}`:e(formatValue(k,v))}</p>`).join('')}</details>`}</div></article>`).join('')||'<p class="empty">No activity yet. Changes will appear here.</p>';}
function formatValue(key,v){if(key==='roadmapKind')return v==='milestone'?'Milestone':v==='step'?'Step':'Empty';if(key==='sectionId')return linked('roadmapSections',v)?.title||'No section';if(key==='descriptionDelta')return v?'Formatted':'Plain text';if(v===null)return 'Empty';if(typeof v==='boolean')return v?'Yes':'No';if(Array.isArray(v))return v.join(', ');if(key==='stage')return stageNames[v]||v;if(key==='assignee'||key==='owner')return v?name(v):'Unassigned';if(key==='goalId')return linked('goals',v)?.title||'No goal';if(key==='milestoneId')return linked('milestones',v)?.title||'No roadmap item';return String(v||'Empty');}
async function loadEvents(append=false){const sequence=++activityRequest,item=selected?.id||'',before=append?nextEvent:null;const r=await api('activity'+(item?'&item='+encodeURIComponent(item):'')+(before?'&before='+before:''));if(sequence!==activityRequest)return;events=append?[...events,...r.events]:r.events;nextEvent=r.next;paintEvents();}
function paintEvents(){const target=selected?document.querySelector('#item-activity'):document.querySelector('#activity-list');if(!target)return;target.innerHTML=eventList(events)+(nextEvent?'<button class="text-action" data-more-events>Earlier activity</button>':'');}
function renderPanel(){const root=document.querySelector('#inspector-root');if(!root||!selected)return;const r=linked(selected.kind,selected.id);if(!r){selected=null;return;}const isTask=selected.kind==='tasks',isGoal=selected.kind==='goals';const tasks=active('tasks').filter(t=>isGoal?t.goalId===r.id:t.milestoneId===r.id),children=isGoal?active('goals').filter(g=>g.parentId===r.id):[];
root.innerHTML=`<aside class="inspector" role="dialog" aria-modal="false" aria-labelledby="inspector-title" tabindex="-1"><header><button class="text-action" data-edit="${selected.kind}" data-id="${r.id}" ${r.archived?'disabled':''}>Edit ${isTask?'task':isGoal?'goal':roadmapKind(r)}</button><button class="close-button" data-close-panel aria-label="Close details">${icon('close')}</button></header><div class="inspector-body"><p class="item-context">${isTask?'Task':isGoal?{quarter:'Quarterly goal',month:'Monthly goal',week:'Weekly goal'}[r.type]:(roadmapKind(r)==='step'?'Step':'Milestone')+' · '+e(linked('roadmapSections',r.sectionId)?.title||'Roadmap')}</p><h2 id="inspector-title">${e(r.title||'Untitled '+roadmapKind(r))}</h2>${isTask?`<span class="pill ${r.stage}">${stageNames[r.stage]}</span>${r.blocked?'<span class="pill blocked">Blocked</span>':''}<dl><div><dt>Assigned to</dt><dd>${r.assignee?e(name(r.assignee)):'Unassigned'}</dd></div><div><dt>Due date</dt><dd>${niceDate(r.dueDate)}</dd></div>${r.approvedBy?`<div><dt>Approved by</dt><dd>${e(name(r.approvedBy))}</dd></div>`:''}</dl>${r.stage==='review'&&data.me.role==='admin'&&!r.archived?`<div class="review-actions"><button class="primary" data-approve="${r.id}">${icon('check')}Approve as Done</button><button class="text-action" data-return-review="${r.id}">Return to In progress</button></div>`:''}`:isGoal?`<span class="pill ${r.status}">${{todo:'To do',progress:'In progress',done:'Done'}[r.status]}</span><p class="fine">${e(r.period)}</p>`:`<p class="fine">${r.owner?e(name(r.owner)):'No owner yet'} · ${r.targetDate?niceDate(r.targetDate):'No target date'}</p>`}<div class="item-description milestone-description">${isGoal?e(r.description||'No description yet.'):renderDescription(r,e,'No description yet.')}</div>
${!isTask&&!isGoal&&r.goalId?`<button class="linked-item" data-open="goals" data-id="${r.goalId}">${icon('goals')}${e(linked('goals',r.goalId)?.title||'Linked goal')}${icon('chevron')}</button>`:''}${isTask?['goalId','milestoneId'].map(k=>r[k]?`<button class="linked-item" data-open="${k==='goalId'?'goals':'milestones'}" data-id="${r[k]}">${icon(k==='goalId'?'goals':'roadmap')}${e(linked(k==='goalId'?'goals':'milestones',r[k])?.title||'Untitled')}${icon('chevron')}</button>`:'').join(''):`<section class="linked-section"><header><h3>Linked tasks <span>${tasks.length}</span></h3><button class="text-action" data-new="tasks" data-link="${r.id}" data-link-kind="${selected.kind}">${icon('plus')}Add task</button></header>${tasks.map(t=>`<button class="linked-item" data-open="tasks" data-id="${t.id}"><i class="dot ${t.stage}"></i>${e(t.title)}${icon('chevron')}</button>`).join('')||'<p class="fine">No tasks linked yet.</p>'}</section>${isGoal&&r.type!=='week'?`<section class="linked-section"><header><h3>${r.type==='quarter'?'Monthly':'Weekly'} goals</h3><button class="text-action" data-new="goals" data-parent="${r.id}" data-type-new="${r.type==='quarter'?'month':'week'}">${icon('plus')}Add goal</button></header>${children.map(g=>`<button class="linked-item" data-open="goals" data-id="${g.id}">${e(g.title)}${icon('chevron')}</button>`).join('')||'<p class="fine">No goals linked yet.</p>'}</section>`:''}`}
<div class="panel-tabs"><button data-panel-tab="discussion" aria-pressed="${panelTab==='discussion'}">Discussion <span>${itemComments().length}</span></button><button data-panel-tab="activity" aria-pressed="${panelTab==='activity'}">Activity</button></div><div ${panelTab==='discussion'?'':'hidden'}>${itemComments().map(c=>`<article class="comment">${avatar(c.actor)}<div><strong>${e(c.name||name(c.actor))}</strong><time>${new Date(c.createdAt).toLocaleDateString('en-GB',{timeZone:'Africa/Lagos',day:'numeric',month:'short'})}</time><p>${e(c.text)}</p></div></article>`).join('')||'<p class="empty compact">Start a conversation about this.</p>'}<form id="comment-form"><label class="sr-only" for="comment-text">Add a comment</label><textarea id="comment-text" name="text" rows="3" maxlength="6000" placeholder="Share an update or ask a question…" required></textarea><button class="text-action">${icon('arrow')}Post comment</button></form></div><div id="item-activity" ${panelTab==='activity'?'':'hidden'}>${eventList(events)}</div><div class="archive-action"><button class="text-action ${r.archived?'':'danger'}" data-archive-item="${selected.kind}" data-id="${r.id}" data-restore="${r.archived?'true':'false'}">${r.archived?'Restore':'Archive'} ${isTask?'task':isGoal?'goal':roadmapKind(r)}</button></div></div></aside>`;if(panelTab==='activity')paintEvents();}
async function openItem(kind,id){lastFocus=document.activeElement;selected={kind,id};panelTab='discussion';events=[];render();document.querySelector('.inspector')?.focus({preventScroll:true});await loadEvents();}
function closePanel(){const focusId=selected?.id;selected=null;activityRequest++;render();(document.querySelector(`[data-id="${focusId}"]`)||document.querySelector(`[data-task="${focusId}"]`)||document.querySelector('h1'))?.focus({preventScroll:true});if(view==='activity')loadEvents().catch(err=>say(err.message,true));}
function options(rows,current,label='No link'){return `<option value="">${label}</option>`+rows.map(r=>`<option value="${e(r.id)}" ${current===r.id?'selected':''}>${e(r.title||'Untitled '+roadmapKind(r))}${r.archived?' (archived)':''}</option>`).join('');}
function memberOptions(current){return '<option value="">Unassigned</option>'+data.members.filter(m=>m.status!=='removed'||m.email===current).map(m=>`<option value="${e(m.email)}" ${current===m.email?'selected':''}>${e(name(m.email))}${m.status==='pending'?' · Not joined yet':m.status==='removed'?' · Removed':''}</option>`).join('');}
let descriptionEditor;
function showEditor(kind,id='',defaults={}){lastFocus=document.activeElement;const r=id?linked(kind,id):defaults;if(!r)return;const task=kind==='tasks',goal=kind==='goals';const type=r.type||'month';const period=r.period||periodFor(type);editor.innerHTML=`<form id="item-form" data-kind="${kind}" data-id="${e(id)}"><header class="dialog-heading"><h2>${id?'Edit':'New'} ${task?'task':goal?'goal':roadmapKind(r)}</h2><button type="button" class="close-button" data-close-editor aria-label="Close editor">${icon('close')}</button></header><label>Title<input name="title" value="${e(r.title||'')}" maxlength="200" placeholder="${task?'What needs to happen?':goal?'What do we want to achieve?':'Name this '+roadmapKind(r)}" required></label>${goal?`<label>Description<textarea name="description" rows="4" maxlength="12000" placeholder="A little context goes a long way.">${e(r.description||'')}</textarea></label>`:'<div class="milestone-description-field"><span>Description</span></div>'}${task?`<div class="form-grid"><label>Assigned to${people.markup('assignee',r.assignee,'Assigned to')}</label><label>Due date<input name="dueDate" type="date" value="${e(r.dueDate||'')}"></label><label>Status<select name="stage" aria-label="Status">${Object.entries(stageNames).map(([s,n])=>`<option value="${s}" ${(r.stage||'backlog')===s?'selected':''} ${s==='done'&&r.stage!=='done'&&(data.me.role!=='admin'||r.stage!=='review')?'disabled':''}>${n}</option>`).join('')}</select></label><label class="check"><input name="blocked" type="checkbox" ${r.blocked?'checked':''}>Blocked</label></div><label>Linked goal<select name="goalId" aria-label="Linked goal">${options(data.state.goals.filter(g=>!g.archived||g.id===r.goalId),r.goalId)}</select></label><label>Roadmap item<select name="milestoneId" aria-label="Roadmap item">${options(data.state.milestones.filter(m=>!m.archived||m.id===r.milestoneId),r.milestoneId)}</select></label><p class="fine">Finished your part? Move it to Review. An admin will approve it as Done.</p>`:goal?`<div class="form-grid"><label>Goal period<select name="type" aria-label="Goal period">${['quarter','month','week'].map(t=>`<option value="${t}" ${type===t?'selected':''}>${t[0].toUpperCase()+t.slice(1)}</option>`).join('')}</select></label><label>Status<select name="status" aria-label="Status">${['todo','progress','done'].map(s=>`<option value="${s}" ${(r.status||'todo')===s?'selected':''}>${{todo:'To do',progress:'In progress',done:'Done'}[s]}</option>`).join('')}</select></label></div><div id="goal-period-fields">${goalPeriodFields(type,period,r.parentId)}</div>`:`<label>Section<select name="sectionId" aria-label="Section">${data.state.roadmapSections.map(s=>`<option value="${e(s.id)}" ${s.id===r.sectionId?'selected':''}>${e(s.title)}</option>`).join('')}</select></label>${id ? `<label>Type<select name="roadmapKind"><option value="step" ${roadmapKind(r)==='step'?'selected':''}>Step</option><option value="milestone" ${roadmapKind(r)==='milestone'?'selected':''}>Milestone</option></select></label>` : `<input type="hidden" name="roadmapKind" value="${roadmapKind(r)}">`}<div class="form-grid"><label>Owner${people.markup('owner',r.owner,'Owner')}</label><label>Target date<input type="date" name="targetDate" value="${e(r.targetDate||'')}"></label></div><label>Linked goal<select name="goalId" aria-label="Linked goal">${options(data.state.goals.filter(g=>!g.archived||g.id===r.goalId),r.goalId)}</select></label><fieldset class="icon-picker"><legend>Choose an icon</legend>${['flag','research','people','design','build','launch','growth','check'].map(i=>`<label title="${i[0].toUpperCase()+i.slice(1)}"><input type="radio" name="icon" value="${i}" ${(r.icon||'flag')===i?'checked':''}>${icon(i)}<span class="sr-only">${i}</span></label>`).join('')}</fieldset>`}<p class="form-error" role="alert"></p><button type="button" class="text-action conflict-refresh" hidden>Refresh team data and keep this draft</button><footer class="dialog-footer"><button type="button" class="text-action" data-close-editor>Cancel</button><button class="primary">Save ${task?'task':goal?'goal':roadmapKind(r)}</button></footer></form>`;descriptionEditor=goal?null:mountDescriptionEditor(editor.querySelector('.milestone-description-field'),r,{label:'Description',placeholder:task?'A little context goes a long way.':roadmapKind(r)==='milestone'?'What will this milestone mark?':'What needs to happen in this step?'});editor.showModal();people.wire();editor.querySelector('[name=title]').focus();}
function goalPeriodFields(type,period,parent){return `<label>${type==='quarter'?'Quarter':type==='week'?'Week starting Monday':'Month'}<input name="period" type="${type==='quarter'?'text':type==='month'?'month':'date'}" value="${e(period)}" ${type==='quarter'?'pattern="[0-9]{4}-Q[1-4]" placeholder="2026-Q4"':''} required></label>${type!=='quarter'?`<label>Parent ${type==='month'?'quarterly':'monthly'} goal<select name="parentId" aria-label="Parent goal">${options(active('goals').filter(g=>g.type===(type==='month'?'quarter':'month')),parent)}</select></label>`:''}`;}
function showSectionEditor(id = '') {
    lastFocus = document.activeElement;
    const title = id ? linked('roadmapSections', id).title : '';
    editor.innerHTML = `<form id="section-form" data-id="${e(id)}">
        <header class="dialog-heading"><h2>${id ? 'Rename section' : 'New section'}</h2>
            <button type="button" class="close-button" data-close-editor aria-label="Close editor">${icon('close')}</button></header>
        <label>Section name<input name="title" value="${e(title)}" maxlength="200" required></label>
        <p class="form-error" role="alert"></p>
        <button type="button" class="text-action conflict-refresh" hidden>Refresh team data and keep this draft</button>
        <footer class="dialog-footer"><button type="button" class="text-action" data-close-editor>Cancel</button>
            <button class="primary">${id ? 'Save name' : 'Add section'}</button></footer>
    </form>`;
    editor.showModal();
    editor.querySelector('[name=title]').select();
}

function toggleRoadmapSection(button, expanded) {
    const id = button.dataset.sectionToggle;
    if (expanded) collapsedRoadmapSections.delete(id);
    else collapsedRoadmapSections.add(id);
    button.setAttribute('aria-expanded', String(expanded));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !expanded;
    if (expanded) drawRoadmap();
}

function showInvite(email=''){lastFocus=document.activeElement;const m=member(email);editor.innerHTML=`<form id="invite-form"><header class="dialog-heading"><h2>Prepare an invitation</h2><button type="button" class="close-button" data-close-editor aria-label="Close invitation">${icon('close')}</button></header><p>This creates a private, email-bound link. It does not send an email.</p><label>Email<input name="email" type="email" value="${e(email)}" required></label><label>Role<select name="role" aria-label="Role"><option value="member" ${m?.role==='member'?'selected':''}>Member</option><option value="admin" ${m?.role==='admin'?'selected':''}>Admin</option></select></label><p class="fine">Preparing a new invitation replaces any earlier invitation for this email.</p><p class="form-error" role="alert"></p><footer class="dialog-footer"><button class="primary">Prepare invitation</button></footer></form>`;editor.showModal();}
function invitationPreview(invitation){editor.innerHTML=`<header class="dialog-heading"><h2>Invitation ready for review</h2><button class="close-button" data-close-editor aria-label="Close invitation preview">${icon('close')}</button></header><p class="pill pending">Not sent</p><dl><div><dt>To</dt><dd>${e(invitation.email)}</dd></div><div><dt>Role</dt><dd>${e(invitation.role)}</dd></div></dl><h3>${e(invitation.subject)}</h3><p>${e(invitation.text)}</p><label>Private invitation link<input id="invite-url" readonly value="${e(invitation.url)}"></label><p class="fine">Expires ${new Date(invitation.expires).toLocaleDateString('en-GB')}. Keep this link private.</p><button class="text-action" data-copy-invite>Copy invitation link</button>`;}
function confirmAction(title,text,action,args){lastFocus=document.activeElement;editor.innerHTML=`<form id="confirm-form"><header class="dialog-heading"><h2>${e(title)}</h2><button class="close-button" type="button" data-close-editor aria-label="Close confirmation">${icon('close')}</button></header><p>${e(text)}</p><p class="form-error" role="alert"></p><footer class="dialog-footer"><button class="text-action" type="button" data-close-editor>Cancel</button><button class="primary">Confirm</button></footer></form>`;editor.showModal();editor.querySelector('form').onsubmit=async ev=>{ev.preventDefault();await formSave(ev.target,async()=>{await save(action,args);editor.close();say('Change saved');});};}
async function formSave(form,fn){const button=form.querySelector('button[type=submit],footer button.primary,button.primary');if(button)button.disabled=true;try{await fn();}catch(err){form.querySelector('.form-error').textContent=err.message;if(err.status===409)form.querySelector('.conflict-refresh')?.removeAttribute('hidden');}finally{if(button)button.disabled=false;}}
document.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;if(inline.active()&&!b.closest('.inline-editor')){ev.preventDefault();say('Save or cancel this edit first.');return;}try{
 if(b.hasAttribute('data-menu')){document.querySelector('#mobile-navigation').showModal();return;}
 if(b.hasAttribute('data-close-menu')){document.querySelector('#mobile-navigation').close();return;}
 if(b.hasAttribute('data-login'))return await beginLogin();
 if(b.hasAttribute('data-close-editor'))return editor.close();
 if(b.hasAttribute('data-refresh')||b.classList.contains('conflict-refresh')){await refresh();if(b.classList.contains('conflict-refresh')){editor.querySelector('.form-error').textContent='Latest team data loaded. Review your draft before saving.';b.hidden=true;}return;}
 if(b.hasAttribute('data-view')){selected=null;archived=false;view=b.dataset.view;events=[];render();window.scrollTo(0,0);if(view==='activity')await loadEvents();return;}
 if(b.hasAttribute('data-person')){person=b.dataset.person;render();return;}
 if(b.hasAttribute('data-archived')){archived=!archived;render();return;}
 if(b.hasAttribute('data-new-section'))return showSectionEditor();
 if(b.hasAttribute('data-rename-section'))return showSectionEditor(b.dataset.renameSection);
 if(b.hasAttribute('data-section-toggle'))return toggleRoadmapSection(b,b.getAttribute('aria-expanded')==='false');
 if(b.hasAttribute('data-new')){
 const d={};
 if(b.dataset.new==='goals'&&periodMode!=='overview')d.type=periodMode;if(b.dataset.sectionNew){d.sectionId=b.dataset.sectionNew;d.roadmapKind=b.dataset.roadmapKind;}if(b.dataset.stageNew)d.stage=b.dataset.stageNew;if(b.dataset.typeNew)d.type=b.dataset.typeNew;if(b.dataset.parent){d.parentId=b.dataset.parent;const p=linked('goals',d.parentId);if(d.type==='month')d.period=p.period.slice(0,4)+'-'+String((Number(p.period.at(-1))-1)*3+1).padStart(2,'0');else d.period=firstMonday(p.period);}
 if(b.dataset.link)d[b.dataset.linkKind==='goals'?'goalId':'milestoneId']=b.dataset.link;showEditor(b.dataset.new,'',d);return;}
 if(b.hasAttribute('data-edit'))return showEditor(b.dataset.edit,b.dataset.id);
 if(b.hasAttribute('data-open'))return await openItem(b.dataset.open,b.dataset.id);
 if(b.hasAttribute('data-close-panel'))return closePanel();
 if(b.hasAttribute('data-panel-tab')){panelTab=b.dataset.panelTab;renderPanel();if(panelTab==='activity')await loadEvents();return;}
 if(b.hasAttribute('data-period')){periodMode=b.dataset.period;render();return;}
 if(b.hasAttribute('data-period-shift')){const d=new Date(anchor+'T12:00:00Z'),direction=Number(b.dataset.periodShift);if(periodMode==='week')d.setUTCDate(d.getUTCDate()+7*direction);else{d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+direction*(periodMode==='quarter'?3:1));}anchor=d.toISOString().slice(0,10);render();return;}
 if(b.hasAttribute('data-approve')||b.hasAttribute('data-return-review')){const id=b.dataset.approve||b.dataset.returnReview;await save('task.save',{...linked('tasks',id),stage:b.dataset.approve?'done':'progress'});say(b.dataset.approve?'Approved as Done':'Returned to In progress');return;}
 if(b.hasAttribute('data-reorder')){
    const sectionId=b.closest('[data-step-section]').dataset.stepSection;
    const ids=roadmapItems(sectionId).map(r=>r.id),i=ids.indexOf(b.dataset.reorder),j=i+Number(b.dataset.direction);
    if(j<0||j>=ids.length)return;
    [ids[i],ids[j]]=[ids[j],ids[i]];
    await save('milestone.reorder',{sectionId,ids});
    return;
 }
 if(b.hasAttribute('data-invite')||b.hasAttribute('data-invite-new'))return showInvite(b.dataset.invite||'');
 if(b.hasAttribute('data-copy-invite')){const input=editor.querySelector('#invite-url');try{await navigator.clipboard.writeText(input.value);say('Invitation link copied');}catch{input.select();say('Select and copy this private invitation link.');}return;}
 if(b.hasAttribute('data-role'))return confirmAction('Change team role?',`${name(b.dataset.role)} will become ${b.dataset.nextRole==='admin'?'an admin who can approve work and manage members':'a member'}.`,'member.role',{email:b.dataset.role,role:b.dataset.nextRole});
 if(b.hasAttribute('data-remove'))return confirmAction('Remove team access?',`${name(b.dataset.remove)} will lose access to Tab. Their work and activity remain. You can invite them again later.`,'member.remove',{email:b.dataset.remove});
 if(b.hasAttribute('data-archive-item')){const restore=b.dataset.restore==='true',kind=b.dataset.archiveItem;return confirmAction(restore?'Restore this item?':'Archive this item?',restore?'It will return to the active team view.':'It will leave the active view. Its comments and activity stay available.',kind.slice(0,-1)+'.'+(restore?'restore':'archive'),{id:b.dataset.id});}
 if(b.hasAttribute('data-more-events'))return await loadEvents(true);
 if(b.hasAttribute('data-logout')){await api('logout',{});data=null;location.replace('/');return;}
}catch(err){say(err.message,true);}});
function drawRoadmap() {
    for (const track of document.querySelectorAll('.roadmap-track')) {
        const rect = track.getBoundingClientRect();
        if (!rect.width) continue;
        const svg = track.querySelector('.roadmap-path');
        const points = [...track.querySelectorAll('.path-marker>button')].map(button => {
            const marker = button.getBoundingClientRect();
            return [marker.x - rect.x + marker.width / 2, marker.y - rect.y + marker.height / 2];
        });
        svg.setAttribute('viewBox', `0 0 ${rect.width} ${rect.height}`);
        const [first, ...rest] = points;
        let path = `M ${first.join(' ')}`;
        rest.forEach(([x, y], i) => {
            const [px, py] = points[i], mid = (py + y) / 2;
            path += ` C ${px} ${mid}, ${x} ${mid}, ${x} ${y}`;
        });
        svg.querySelector('path').setAttribute('d', path);
    }
}
window.addEventListener('resize',()=>requestAnimationFrame(drawRoadmap));
function firstMonday(month){const d=new Date(month+'-01T12:00:00Z');d.setUTCDate(1+(8-d.getUTCDay())%7);return d.toISOString().slice(0,10);}
document.addEventListener('change',ev=>{const input=ev.target;if(input.id==='stage-filter'){stageFilter=input.value;render();}if(input.id==='period-anchor'){anchor=input.value||today();render();}if(input.name==='type'&&editor.open)editor.querySelector('#goal-period-fields').innerHTML=goalPeriodFields(input.value,periodFor(input.value),'');});
document.addEventListener('input',ev=>{if(ev.target.id==='task-search'){query=ev.target.value;const position=ev.target.selectionStart;document.querySelector('.kanban').outerHTML=new DOMParser().parseFromString(board(),'text/html').querySelector('.kanban').outerHTML;const input=document.querySelector('#task-search');if(input.type!=='search')input.setSelectionRange(position,position);}});
document.addEventListener('submit',async ev=>{const f=ev.target;if(!['item-form','comment-form','invite-form','section-form'].includes(f.id))return;ev.preventDefault();
 if(f.id==='comment-form'){const text=f.elements.text.value;try{await save('comment.add',{kind:selected.kind,id:selected.id,text});say('Comment added');}catch(err){say(err.message,true);const input=document.querySelector('#comment-text');if(input)input.value=text;}return;}
 await formSave(f,async()=>{const args=Object.fromEntries(new FormData(f));if(f.id==='invite-form'){const result=await save('member.invite',args);invitationPreview(result.invitation);return;}
 args.id=f.dataset.id;
 if (f.id==='section-form') {
    const result=await save('section.save',args);
    const sectionId=args.id||result.state.roadmapSections.at(-1).id;
    editor.close();
    document.querySelector(`[data-section-toggle="${sectionId}"]`)?.focus();
    say(args.id?'Section renamed':'Section added');
    return;
 }
 if (args.sectionId) collapsedRoadmapSections.delete(args.sectionId);
 if(descriptionEditor)Object.assign(args,descriptionEditor.value());if(f.dataset.kind==='tasks')args.blocked=f.elements.blocked.checked;const result=await save(f.dataset.kind.slice(0,-1)+'.save',args);editor.close();
 if (result.roadmapItemId && !selected) {
    document.querySelector(`[data-mile="${result.roadmapItemId}"] [data-inline-field="title"]`)?.focus({preventScroll: Boolean(args.id)});
 }
 if (result.savedGoalId) revealSavedGoal(result.savedGoalId);
 say(result.savedGoalId?'Goal saved':'Saved to Tab');});});
editor.addEventListener('close',()=>{lastFocus?.isConnected&&lastFocus.focus({preventScroll:true});});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&selected&&!editor.open){ev.preventDefault();closePanel();}const card=ev.target.closest('[data-task]');if(card&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();openItem('tasks',card.dataset.task).catch(err=>say(err.message,true));}});
document.addEventListener('click',ev=>{if(ev.target.closest('button'))return;const card=ev.target.closest('[data-task]');if(card)openItem('tasks',card.dataset.task).catch(err=>say(err.message,true));});
let drag=null;document.addEventListener('dragstart',ev=>{if(inline.active()){ev.preventDefault();return;}const task=ev.target.closest('[data-task]'),mile=ev.target.closest('[data-mile]');if(task)drag={kind:'tasks',id:task.dataset.task};else if(mile)drag={kind:'milestones',id:mile.dataset.mile};if(drag){ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',drag.id);}});
document.addEventListener('dragover',ev=>{if(drag&&(ev.target.closest('[data-stage]')||ev.target.closest('[data-mile]')))ev.preventDefault();});
document.addEventListener('dragend',()=>drag=null);
document.addEventListener('drop',async ev=>{if(!drag)return;ev.preventDefault();const moving=drag;drag=null;try{const lane=ev.target.closest('[data-stage]'),mile=ev.target.closest('[data-mile]');if(moving.kind==='tasks'&&lane){await save('task.save',{...linked('tasks',moving.id),stage:lane.dataset.stage});say('Task moved');}else if(moving.kind==='milestones'&&mile){const sectionId=mile.dataset.stepSection;if(linked('milestones',moving.id)?.sectionId!==sectionId)return;const ids=roadmapItems(sectionId).map(r=>r.id);const from=ids.indexOf(moving.id),to=ids.indexOf(mile.dataset.mile);if(from===to)return;ids.splice(from,1);ids.splice(to,0,moving.id);await save('milestone.reorder',{sectionId,ids});}}catch(err){say(err.message,true);}});
async function start(){try{const hash=new URLSearchParams(location.hash.slice(1));inviteToken=hash.get('invite')||'';if(inviteToken)history.replaceState(null,'',location.pathname);const session=await api('session');csrf=session.csrf;const params=new URLSearchParams(location.search);if(params.has('auth')){const token=params.get('auth'),state=params.get('state');history.replaceState(null,'',location.pathname);data=await api('accept',{token,state});csrf=data.csrf;if(data.connection){location.replace('/tab/connections/?request='+encodeURIComponent(data.connection));return;}render();return;}
 if(!session.authenticated){loginScreen(session.notice||'');return;}data=session;render();}catch(err){loginScreen(err.message);}}
setInterval(async()=>{if(!data||document.hidden||editor.open||selected||busy||inline.active()||document.querySelector('[data-people-popover]:popover-open'))return;try{const latest=await api('board');if(!data||editor.open||selected||busy||inline.active()||document.querySelector('[data-people-popover]:popover-open'))return;if(latest.version!==data.version){data=latest;render();if(view==='activity')await loadEvents();}}catch(err){if(err.status===401||err.status===403){data=null;loginScreen(err.message);}}},20000);
start();

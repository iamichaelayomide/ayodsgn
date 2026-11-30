const endpoint = 'https://tab.ayodsgn.com/api/tab/assistant/';
const request = new URLSearchParams(location.search).get('request');
const heading = document.querySelector('#connections-heading');
const status = document.querySelector('#connections-status');
const error = document.querySelector('#connections-error');
const content = document.querySelector('#connections-content');
let csrf = '';

function element(tag, text, className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
}

function button(label, onClick, className = 'primary') {
    const control = element('button', label, className);
    control.type = 'button';
    control.addEventListener('click', async () => {
        const buttons = [...content.querySelectorAll('button')];
        buttons.forEach(item => { item.disabled = true; });
        error.hidden = true;
        try {
            await onClick();
        } catch (err) {
            error.textContent = err.message;
            error.hidden = false;
        } finally {
            buttons.forEach(item => { item.disabled = false; });
        }
    });
    return control;
}

async function api(action, data) {
    const options = data ? {method: 'POST', headers: {'Content-Type': 'application/json', 'X-CSRF-Token': csrf}, body: JSON.stringify(data)} : {};
    const response = await fetch('/api/tab/?action=' + action, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw Error(result.error || 'Tab could not complete the request. Try again.');
    return result;
}

async function showConnections() {
    const data = await api('connections.list');
    const active = data.connections.filter(connection => !Number(connection.revoked));
    content.replaceChildren();
    const urlLabel = element('label', 'Server URL');
    const url = document.createElement('input');
    url.readOnly = true;
    url.value = data.endpoint || endpoint;
    url.addEventListener('focus', () => url.select());
    urlLabel.append(url);
    content.append(urlLabel, element('p', 'In ChatGPT on the web, add a custom MCP server and use OAuth.', 'fine'));
    content.append(element('h2', 'Connected assistants'));
    if (!active.length) content.append(element('p', 'No assistants connected.', 'fine'));
    for (const connection of active) {
        const row = element('div', '', 'assistant-connection');
        const info = element('div', '');
        info.append(element('strong', connection.name), element('small',
            connection.scopes.split(' ').includes('tab.write') ? 'Can view and change tasks and goals' : 'Read only'));
        row.append(info, button('Disconnect', async () => {
            await api('connections.revoke', {id: connection.id});
            await showConnections();
            status.textContent = 'Assistant disconnected.';
        }, 'text-action'));
        content.append(row);
    }
}

async function showConsent(session) {
    const grant = await api('connections.request&id=' + encodeURIComponent(request));
    heading.textContent = 'Connect to Tab';
    content.append(element('p', `${grant.name} is requesting access to your Tab team workspace.`));
    content.append(element('p', `Signed in as ${session.me.email}`, 'fine'));
    content.append(element('p', `Return to ${grant.callbackHost} after connecting.`, 'fine'));
    content.append(element('p', 'Allow it to read team tasks, goals, the roadmap, discussions and activity.'));
    const write = document.createElement('input');
    write.type = 'checkbox';
    if (grant.scopes.includes('tab.write')) {
        const label = element('label', '', 'assistant-scope');
        label.append(write, element('span', 'Allow this assistant to add and update tasks and goals'));
        content.append(label);
    }
    const choose = async allow => {
        const data = await api('connections.authorize', {id: request, allow, write: write.checked});
        location.assign(data.redirect);
    };
    const actions = element('div', '', 'dialog-footer');
    actions.append(button('Cancel', () => choose(false), 'text-action'), button('Allow', () => choose(true)));
    content.append(actions);
}

async function start() {
    try {
        const session = await api('session');
        csrf = session.csrf;
        status.textContent = '';
        if (!session.authenticated) {
            content.append(element('p', session.notice || 'Sign in to your Tab workspace to continue.'));
            content.append(button('Sign in to Tab', async () => {
                const {url} = await api('login', {connection: request || ''});
                location.assign(url);
            }));
        } else if (request) await showConsent(session);
        else await showConnections();
    } catch (err) {
        status.textContent = '';
        error.textContent = err.message;
        error.hidden = false;
    }
}
start();

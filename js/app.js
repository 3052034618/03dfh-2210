const AppState = {
    currentPage: 'lobby',
    currentCase: null,
    simTime: 0,
    simStartTime: 0,
    realStartTime: 0,
    tempHistory: [],
    events: [],
    unreadEvents: 0,
    actions: [],
    clueStatus: {},
    eventTriggered: {},
    doorLogs: [],
    currentTemp: { supply: -18, return: -17 },
    deviceStatus: { door: 'closed', power: 'normal', comm: 'online', unit: 'running' },
    completedCases: JSON.parse(localStorage.getItem('completedCases') || '{}'),
    trainingHistory: JSON.parse(localStorage.getItem('trainingHistory') || '{}'),
    simInterval: null,
    clockInterval: null,
    pendingAction: null,
    paused: false,
    _fastForwarding: false,
    lastReviewResult: null,
    currentClass: 'class1',
    currentStudent: '新调度员',
    manualTempOffset: 0,
    manualEvents: []
};

function $(id) { return document.getElementById(id); }

function formatTime(sec) {
    if (sec == null || sec < 0) return '00:00';
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

function safeGet(obj, path, fallback) {
    try {
        return path.split('.').reduce((o, k) => o && o[k], obj) ?? fallback;
    } catch { return fallback; }
}

function showToast(title, message, type = 'info') {
    if (AppState._fastForwarding) return;
    const container = $('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <div class="toast-title">${title}</div>
        <div class="toast-message">${message}</div>
    `;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(40px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

function showModal(title, message, onConfirm, extra = '') {
    $('modalTitle').textContent = title;
    $('modalMessage').textContent = message;
    $('modalExtra').innerHTML = extra;
    $('actionModal').classList.add('active');
    AppState.pendingAction = onConfirm;
}

function closeModal() {
    $('actionModal').classList.remove('active');
    AppState.pendingAction = null;
}

function switchPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    $(`page-${page}`).classList.add('active');
    AppState.currentPage = page;
}

function updateClock() {
    const now = new Date();
    $('clock').textContent = now.toLocaleTimeString('zh-CN', { hour12: false });
}

function renderCaseLobby() {
    const grid = $('caseGrid');
    grid.innerHTML = '';

    Object.values(CASE_DATA).forEach(c => {
        const completed = AppState.completedCases[c.id];
        const card = document.createElement('div');
        card.className = 'case-card';
        card.dataset.caseId = c.id;
        card.innerHTML = `
            <div class="case-card-header">
                <div class="case-card-icon">${c.icon}</div>
                <div class="case-card-badges">
                    <span class="difficulty-badge difficulty-${c.difficulty}">${
                        c.difficulty === 'easy' ? '入门' : c.difficulty === 'medium' ? '进阶' : '挑战'
                    }</span>
                    <span class="scenario-tag">${c.scenario}</span>
                </div>
            </div>
            <div class="case-card-body">
                <h3 class="case-card-title">${c.title}</h3>
                <p class="case-card-desc">${c.description}</p>
                <div class="case-card-meta">
                    <div class="meta-item"><span>⏱️</span>约${c.duration}分钟</div>
                    <div class="meta-item"><span>📦</span>${c.cargo.substring(0, 10)}...</div>
                    <div class="meta-item"><span>🔍</span>${c.clues.length}个线索</div>
                </div>
            </div>
            <div class="case-card-footer">
                <div class="card-score">
                    ${completed ? `历史最高：<span class="score-val">${completed.bestScore}分</span>` : '未完成'}
                </div>
                <button class="start-btn" data-case="${c.id}">${completed ? '再次训练' : '开始训练'}</button>
            </div>
        `;
        card.addEventListener('click', (e) => {
            if (!e.target.classList.contains('start-btn')) {
                startCase(c.id);
            }
        });
        grid.appendChild(card);
    });

    document.querySelectorAll('.start-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            startCase(btn.dataset.case);
        });
    });

    updateLobbyStats();
}

function updateLobbyStats() {
    const completed = Object.keys(AppState.completedCases).length;
    $('completedCount').textContent = completed;

    const scores = Object.values(AppState.completedCases).map(c => c.bestScore);
    $('avgScore').textContent = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : '--';

    const totalMin = Object.values(AppState.completedCases).reduce((acc, c) => acc + (c.duration || 0), 0);
    $('totalTime').textContent = totalMin ? `${totalMin}分钟` : '0分钟';
}

function setupFilters() {
    document.querySelectorAll('.filter-group').forEach(group => {
        const buttons = group.querySelectorAll('.filter-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                buttons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                filterCases();
            });
        });
    });
}

function filterCases() {
    const diffFilter = document.querySelector('.filter-btn[data-filter]:not([data-filter^="type-"]).active')?.dataset.filter || 'all';
    const typeFilter = document.querySelector('.filter-btn[data-filter^="type-"].active')?.dataset.filter || 'type-all';

    document.querySelectorAll('.case-card').forEach(card => {
        const caseId = card.dataset.caseId;
        const c = CASE_DATA[caseId];
        const diffMatch = diffFilter === 'all' || c.difficulty === diffFilter;
        const typeMatch = typeFilter === 'type-all' || c.scenarioType === typeFilter;
        card.style.display = (diffMatch && typeMatch) ? '' : 'none';
    });
}

function startCase(caseId) {
    const caseData = CASE_DATA[caseId];
    if (!caseData) return;

    AppState.currentCase = caseId;
    AppState.simTime = 0;
    AppState.realStartTime = Date.now();
    AppState.paused = false;
    AppState._fastForwarding = false;
    AppState.tempHistory = [];
    AppState.events = [];
    AppState.unreadEvents = 0;
    AppState.actions = [];
    AppState.clueStatus = {};
    AppState.eventTriggered = {};
    AppState.doorLogs = [...caseData.initialDoorLogs];
    AppState.currentTemp = { supply: caseData.setPoint, return: caseData.setPoint + 0.8 };
    AppState.deviceStatus = { door: 'closed', power: 'normal', comm: 'online', unit: 'running' };

    for (let i = 60; i >= 0; i -= 2) {
        AppState.tempHistory.push({
            time: -i,
            supply: caseData.setPoint + (Math.random() - 0.5) * 0.4,
            return: caseData.setPoint + 0.8 + (Math.random() - 0.5) * 0.4
        });
    }

    $('caseTitle').textContent = caseData.title;
    const diffText = caseData.difficulty === 'easy' ? '入门' : caseData.difficulty === 'medium' ? '进阶' : '挑战';
    $('caseDifficulty').textContent = diffText;
    $('caseDifficulty').className = `difficulty-badge difficulty-${caseData.difficulty}`;
    $('caseScenario').textContent = caseData.scenario;
    $('setPoint').textContent = `${caseData.setPoint}°C`;
    $('humidity').textContent = `${caseData.humidity}%`;

    switchPage('monitor');
    renderRoute();
    renderTimeline();
    renderDoorLogs();
    renderEventFeed();
    renderActionHistory();
    updateTempReadouts();
    updateDeviceStatus();
    drawTempChart();

    $('elapsedTime').textContent = '00:00';
    $('pendingEvents').textContent = '0';
    $('btnPause').textContent = '⏸';
    $('btnPause').classList.remove('active');

    if (AppState.simInterval) clearInterval(AppState.simInterval);
    AppState.simInterval = setInterval(simTick, 1000);

    showToast('培训开始', `${caseData.title} - 请认真监控箱况变化，及时做出正确处置`, 'success');
}

function simTick() {
    if (AppState.paused) return;
    AppState.simTime++;
    $('elapsedTime').textContent = formatTime(AppState.simTime);

    const caseData = CASE_DATA[AppState.currentCase];

    let tempDelta = caseData.setPoint;
    caseData.events.forEach(ev => {
        if (ev.time <= AppState.simTime) {
            tempDelta += ev.tempEffect || 0;
        }
    });
    tempDelta += AppState.manualTempOffset || 0;
    const targetSupply = tempDelta + (Math.random() - 0.5) * 0.3;
    const targetReturn = targetSupply + 0.8 + (Math.random() - 0.5) * 0.3;
    AppState.currentTemp.supply += (targetSupply - AppState.currentTemp.supply) * 0.15;
    AppState.currentTemp.return += (targetReturn - AppState.currentTemp.return) * 0.15;

    AppState.tempHistory.push({
        time: AppState.simTime,
        supply: AppState.currentTemp.supply,
        return: AppState.currentTemp.return
    });
    if (AppState.tempHistory.length > 120) AppState.tempHistory.shift();

    caseData.events.forEach((ev, idx) => {
        if (!AppState.eventTriggered[idx] && ev.time <= AppState.simTime) {
            AppState.eventTriggered[idx] = true;
            triggerEvent(ev, idx);
        }
    });

    updateTimelineProgress();
    updateTruckPosition();
    updateTempReadouts();
    drawTempChart();
}

function triggerEvent(ev, idx) {
    AppState.events.push({ ...ev, _simTime: AppState.simTime, _read: false, _idx: idx });
    AppState.unreadEvents++;

    if (ev.clueId && !AppState.clueStatus[ev.clueId]) {
        AppState.clueStatus[ev.clueId] = { noticed: false, time: null, acted: false, actedByAction: null };
    }

    if (ev.deviceChange) {
        Object.assign(AppState.deviceStatus, ev.deviceChange);
    }

    if (ev.type === 'danger' && ev.title && ev.title.includes('供电')) {
        AppState.deviceStatus.power = 'off';
        AppState.deviceStatus.unit = 'standby';
    }
    if (ev.type === 'danger' && ev.title && ev.title.includes('通讯')) {
        AppState.deviceStatus.comm = 'offline';
    }
    if (ev.type === 'success' && ev.title && ev.title.includes('通讯恢复')) {
        AppState.deviceStatus.comm = 'online';
    }
    if (ev.title && ev.title.includes('开门')) {
        AppState.deviceStatus.door = 'open';
        setTimeout(() => { AppState.deviceStatus.door = 'closed'; updateDeviceStatus(); }, 2000);
    }

    if (ev.doorLogs && Array.isArray(ev.doorLogs)) {
        ev.doorLogs.forEach(dl => {
            AppState.doorLogs.push({
                time: `模拟${formatTime(AppState.simTime)}`,
                event: dl.event,
                type: dl.type
            });
        });
        renderDoorLogs();
    }

    $('pendingEvents').textContent = AppState.unreadEvents;
    renderEventFeed();
    updateDeviceStatus();

    const typeMap = { info: 'info', warning: 'warning', danger: 'error', success: 'success' };
    showToast(ev.title, (ev.content || '').substring(0, 50) + '...', typeMap[ev.type] || 'info');
}

function renderRoute() {
    const caseData = CASE_DATA[AppState.currentCase];
    if (!caseData) return;
    const checkpoints = caseData.route.checkpoints;

    let pathD = '';
    checkpoints.forEach((cp, i) => {
        pathD += (i === 0 ? 'M ' : ' L ') + `${cp.x} ${cp.y}`;
    });
    $('routePath').setAttribute('d', pathD);

    const cpGroup = $('checkpoints');
    cpGroup.innerHTML = '';
    checkpoints.forEach((cp, i) => {
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', cp.x);
        circle.setAttribute('cy', cp.y);
        circle.setAttribute('r', cp.completed ? 7 : 6);
        circle.setAttribute('fill', cp.completed ? '#00ff88' : '#1a3a5c');
        circle.setAttribute('stroke', cp.completed ? '#00ff88' : '#3a5a7c');
        circle.setAttribute('stroke-width', '2');
        cpGroup.appendChild(circle);

        const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        label.setAttribute('x', cp.x);
        label.setAttribute('y', cp.y + 22);
        label.setAttribute('text-anchor', 'middle');
        label.setAttribute('fill', cp.completed ? '#8ab4d8' : '#5a7a9a');
        label.setAttribute('font-size', '9');
        label.textContent = cp.name;
        cpGroup.appendChild(label);
    });

    const first = checkpoints[0];
    $('truckMarker').setAttribute('cx', first.x);
    $('truckMarker').setAttribute('cy', first.y);
    $('truckLabel').setAttribute('x', first.x);
    $('truckLabel').setAttribute('y', first.y - 15);
}

function updateTruckPosition() {
    const caseData = CASE_DATA[AppState.currentCase];
    if (!caseData) return;
    const checkpoints = caseData.route.checkpoints;
    const progress = Math.min(AppState.simTime / (caseData.duration * 60 * 0.9), 1);

    const totalSegments = checkpoints.length - 1;
    const segProgress = progress * totalSegments;
    const segIdx = Math.min(Math.floor(segProgress), totalSegments - 1);
    const localProgress = segProgress - segIdx;

    const from = checkpoints[segIdx];
    const to = checkpoints[segIdx + 1] || checkpoints[segIdx];
    const x = from.x + (to.x - from.x) * localProgress;
    const y = from.y + (to.y - from.y) * localProgress;

    $('truckMarker').setAttribute('cx', x);
    $('truckMarker').setAttribute('cy', y);
    $('truckLabel').setAttribute('x', x);
    $('truckLabel').setAttribute('y', y - 15);
}

function renderTimeline() {
    const caseData = CASE_DATA[AppState.currentCase];
    if (!caseData) return;
    const timeline = $('timeline');
    timeline.innerHTML = '';

    caseData.route.checkpoints.forEach(cp => {
        const node = document.createElement('div');
        node.className = `timeline-node ${cp.completed ? 'completed' : ''}`;
        node.innerHTML = `
            <div class="timeline-dot"></div>
            <div class="timeline-label">${cp.name}</div>
            <div class="timeline-time">${cp.time}</div>
        `;
        timeline.appendChild(node);
    });
}

function updateTimelineProgress() {
    const caseData = CASE_DATA[AppState.currentCase];
    if (!caseData) return;
    const nodes = document.querySelectorAll('.timeline-node');
    const progress = Math.min(AppState.simTime / (caseData.duration * 60 * 0.9), 1);
    const currentIdx = Math.floor(progress * nodes.length);

    nodes.forEach((n, i) => {
        n.classList.remove('completed', 'current');
        if (i < currentIdx) n.classList.add('completed');
        else if (i === currentIdx) n.classList.add('current');
    });
}

function renderDoorLogs() {
    const list = $('doorLogList');
    if (!list) return;
    list.innerHTML = '';
    AppState.doorLogs.slice().reverse().forEach(log => {
        const item = document.createElement('div');
        item.className = `door-log-item ${log.type === 'open' ? 'open' : ''}`;
        item.innerHTML = `
            <span class="door-log-event">${log.event}</span>
            <span class="door-log-time">${log.time}</span>
        `;
        list.appendChild(item);
    });
}

function renderEventFeed() {
    const feed = $('eventFeed');
    if (!feed) return;
    feed.innerHTML = '';
    AppState.events.slice().reverse().forEach(ev => {
        const item = document.createElement('div');
        item.className = `event-item ${ev.type || 'info'} ${!ev._read ? 'unread' : ''}`;
        item.innerHTML = `
            <div class="event-item-header">
                <span class="event-item-title">${ev.title || ''}</span>
                <span class="event-item-time">模拟${formatTime(ev._simTime)}</span>
            </div>
            <div class="event-item-content">${ev.content || ''}</div>
        `;
        item.addEventListener('click', () => {
            if (!ev._read) {
                ev._read = true;
                AppState.unreadEvents = Math.max(0, AppState.unreadEvents - 1);
                $('pendingEvents').textContent = AppState.unreadEvents;
                item.classList.remove('unread');

                if (ev.clueId && AppState.clueStatus[ev.clueId] && !AppState.clueStatus[ev.clueId].noticed) {
                    AppState.clueStatus[ev.clueId].noticed = true;
                    AppState.clueStatus[ev.clueId].time = AppState.simTime;
                }
            }
        });
        feed.appendChild(item);
    });
}

function updateTempReadouts() {
    const caseData = CASE_DATA[AppState.currentCase];
    if (!caseData) return;
    const supply = AppState.currentTemp.supply;
    const returnVal = AppState.currentTemp.return;
    const alarmHigh = caseData.alarmHigh;

    const supplyEl = $('currentSupply');
    const returnEl = $('currentReturn');

    supplyEl.textContent = `${supply.toFixed(1)}°C`;
    returnEl.textContent = `${returnVal.toFixed(1)}°C`;

    [supplyEl, returnEl].forEach(el => {
        el.classList.remove('warning', 'danger');
        const val = parseFloat(el.textContent);
        if (val > alarmHigh) el.classList.add('danger');
        else if (val > alarmHigh - 2) el.classList.add('warning');
    });
}

function updateDeviceStatus() {
    const status = AppState.deviceStatus;

    const doorEl = $('doorStatus');
    const powerEl = $('powerStatus');
    const commEl = $('commStatus');
    const unitEl = $('unitStatus');
    const doorIcon = $('doorIcon');

    doorEl.textContent = status.door === 'closed' ? '关闭' : '开启';
    doorEl.className = `door-value ${status.door === 'closed' ? '' : 'warning'}`;
    doorIcon.textContent = status.door === 'closed' ? '🚪' : '🚪‍🔥';

    const powerMap = { normal: ['正常', ''], off: ['断电', 'danger'], recovery: ['恢复中', 'warning'] };
    const ps = powerMap[status.power] || ['未知', 'warning'];
    powerEl.textContent = ps[0];
    powerEl.className = `door-value ${ps[1]}`;

    const commMap = { online: ['在线', ''], offline: ['离线', 'danger'] };
    const cs = commMap[status.comm] || ['未知', 'warning'];
    commEl.textContent = cs[0];
    commEl.className = `door-value ${cs[1]}`;

    const unitMap = { running: ['运行', ''], standby: ['待机', 'warning'], off: ['停机', 'danger'] };
    const us = unitMap[status.unit] || ['未知', 'warning'];
    unitEl.textContent = us[0];
    unitEl.className = `door-value ${us[1]}`;

    const statusDot = $('containerStatusDot');
    const statusText = $('containerStatusText');

    if (status.power === 'off' || status.unit === 'off') {
        statusDot.className = 'status-dot danger';
        statusText.textContent = '异常';
    } else if (status.door === 'open' || status.comm === 'offline' || status.unit === 'standby') {
        statusDot.className = 'status-dot warning';
        statusText.textContent = '注意';
    } else {
        statusDot.className = 'status-dot';
        statusText.textContent = '运行中';
    }
}

function drawTempChart() {
    const canvas = $('tempChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const caseData = CASE_DATA[AppState.currentCase];
    if (!caseData) return;

    ctx.clearRect(0, 0, W, H);

    const padding = { top: 20, right: 20, bottom: 35, left: 50 };
    const chartW = W - padding.left - padding.right;
    const chartH = H - padding.top - padding.bottom;

    const setPoint = caseData.setPoint;
    const alarmHigh = caseData.alarmHigh;
    const alarmLow = caseData.alarmLow;

    const histLen = AppState.tempHistory.length;
    if (histLen === 0) return;

    const allTemps = AppState.tempHistory.flatMap(p => [p.supply, p.return]);
    const tempMin = Math.min(alarmLow - 2, ...allTemps) - 1;
    const tempMax = Math.max(alarmHigh + 2, ...allTemps) + 1;
    const tempRange = tempMax - tempMin || 1;

    const tempToY = t => padding.top + chartH * (1 - (t - tempMin) / tempRange);
    const idxToX = i => padding.left + (i / Math.max(histLen - 1, 1)) * chartW;

    ctx.strokeStyle = '#1a3a5c';
    ctx.lineWidth = 1;
    const gridLines = 6;
    for (let i = 0; i <= gridLines; i++) {
        const y = padding.top + (chartH / gridLines) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(W - padding.right, y);
        ctx.stroke();

        const tempVal = tempMax - (tempRange / gridLines) * i;
        ctx.fillStyle = '#5a7a9a';
        ctx.font = '11px Consolas, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${tempVal.toFixed(0)}°C`, padding.left - 8, y + 4);
    }

    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#5a7a9a';
    ctx.lineWidth = 1.5;
    const setY = tempToY(setPoint);
    ctx.beginPath();
    ctx.moveTo(padding.left, setY);
    ctx.lineTo(W - padding.right, setY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#5a7a9a';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`设定:${setPoint}°C`, W - padding.right - 60, setY - 4);

    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#ff4757';
    ctx.lineWidth = 1.5;
    const alarmY = tempToY(alarmHigh);
    ctx.beginPath();
    ctx.moveTo(padding.left, alarmY);
    ctx.lineTo(W - padding.right, alarmY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ff4757';
    ctx.fillText(`报警:${alarmHigh}°C`, W - padding.right - 60, alarmY - 4);

    ctx.beginPath();
    ctx.strokeStyle = '#00d4ff';
    ctx.lineWidth = 2.5;
    AppState.tempHistory.forEach((p, i) => {
        const x = idxToX(i);
        const y = tempToY(p.supply);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.beginPath();
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2.5;
    AppState.tempHistory.forEach((p, i) => {
        const x = idxToX(i);
        const y = tempToY(p.return);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();

    if (histLen > 0) {
        const last = AppState.tempHistory[histLen - 1];
        const lastX = idxToX(histLen - 1);

        const supY = tempToY(last.supply);
        ctx.beginPath();
        ctx.arc(lastX, supY, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#00d4ff';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        const retY = tempToY(last.return);
        ctx.beginPath();
        ctx.arc(lastX, retY, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#00ff88';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    ctx.fillStyle = '#5a7a9a';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    const timeLabels = 5;
    for (let i = 0; i <= timeLabels; i++) {
        const x = padding.left + (chartW / timeLabels) * i;
        const idx = Math.floor((histLen - 1) / timeLabels) * i;
        const t = (AppState.tempHistory[idx] || {}).time || 0;
        ctx.fillText(formatTime(Math.max(0, t)), x, H - 12);
    }
}

function renderActionHistory() {
    const list = $('actionHistory');
    if (!list) return;
    list.innerHTML = '';
    AppState.actions.slice().reverse().forEach(a => {
        const meta = ACTION_META[a.action] || { name: a.action, icon: '?' };
        const item = document.createElement('div');
        item.className = 'action-history-item';
        item.innerHTML = `
            <span class="action-history-action"><span class="icon">${meta.icon}</span>${meta.name}</span>
            <span class="action-history-time">${formatTime(a.time)}</span>
        `;
        list.appendChild(item);
    });
}

function setupActionButtons() {
    document.querySelectorAll('.action-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const action = btn.dataset.action;
            handleAction(action);
        });
    });
}

function handleAction(action) {
    if (action === 'finish') {
        showModal(
            '结束培训',
            '确认结束当前培训并进入复盘评分页面？未处理完的事件将记入最终评估。',
            () => { finishTraining(); }
        );
        return;
    }

    const meta = ACTION_META[action] || { name: action };
    let confirmMsg = `确认执行操作：${meta.name}？`;
    let extra = '';

    if (action === 'call_driver') {
        confirmMsg = '即将联系司机核实现场情况，请确认是否执行？';
        extra = '<p style="color:#ffaa00;font-size:12px;margin-top:8px;">💡 建议：联系司机前先整理好需要询问的要点（温度读数、机组状态、现场位置等）</p>';
    }
    if (action === 'notify_station') {
        confirmMsg = '即将通知场站安排插电/供电操作，请确认是否执行？';
        extra = '<p style="color:#ffaa00;font-size:12px;margin-top:8px;">💡 建议：提供准确的箱号和位置信息，便于场站快速响应</p>';
    }
    if (action === 'escalate') {
        confirmMsg = '即将升级此事件至客服/上级，请确认是否有必要？';
        extra = '<p style="color:#ff4757;font-size:12px;margin-top:8px;">⚠️ 注意：过度升级会造成不必要的恐慌，升级不足又会延误处置，请慎重判断</p>';
    }
    if (action === 'generate_report') {
        confirmMsg = '即将生成事件说明文档，确认是否记录归档？';
    }
    if (action === 'mark_observe') {
        confirmMsg = '将当前状态标记为"观察中"，暂不执行主动干预？';
        extra = '<p style="color:#8ab4d8;font-size:12px;margin-top:8px;">💡 提示：标记观察适用于信号不明确、需要更多数据判断的场景，但持续观察可能导致延误</p>';
    }

    showModal(meta.name, confirmMsg, () => {
        executeAction(action);
    }, extra);
}

function executeAction(action) {
    const caseData = CASE_DATA[AppState.currentCase];
    const meta = ACTION_META[action] || { name: action, icon: '?' };

    AppState.actions.push({
        action,
        time: AppState.simTime,
        realTime: Date.now()
    });

    const clueActionMap = safeGet(caseData, 'scoring.clueActionMap', {});
    Object.keys(clueActionMap).forEach(clueId => {
        const matchingActions = clueActionMap[clueId];
        if (matchingActions.includes(action)) {
            if (AppState.clueStatus[clueId] && AppState.clueStatus[clueId].noticed && !AppState.clueStatus[clueId].acted) {
                AppState.clueStatus[clueId].acted = true;
                AppState.clueStatus[clueId].actedByAction = action;
            }
        }
    });

    if (action === 'notify_station') {
        setTimeout(() => {
            if (AppState.deviceStatus.power === 'off') {
                AppState.deviceStatus.power = 'recovery';
                AppState.deviceStatus.unit = 'running';
                updateDeviceStatus();
                showToast('场站响应', '已安排人员前往插电，机组预计10分钟内恢复正常运行', 'success');
            }
        }, 3000);
    }
    if (action === 'call_driver') {
        showToast('通话中', '已拨通司机电话，请根据监控情况询问关键信息', 'info');
    }

    const typeMap = {
        call_driver: 'success',
        notify_station: 'success',
        mark_observe: 'info',
        escalate: 'warning',
        generate_report: 'success'
    };

    AppState.events.push({
        type: typeMap[action] || 'info',
        title: `[操作记录] ${meta.name}`,
        content: `调度员于模拟时间 ${formatTime(AppState.simTime)} 执行操作：${meta.name}`,
        _simTime: AppState.simTime,
        _read: true,
        _idx: `action_${Date.now()}`,
        clueId: null
    });

    $('pendingEvents').textContent = AppState.unreadEvents;
    renderEventFeed();
    renderActionHistory();

    showToast('操作已执行', `${meta.name} 已记录到操作历史`, typeMap[action]);
}

function finishTraining() {
    if (AppState.simInterval) clearInterval(AppState.simInterval);
    try {
        generateReview();
    } catch (err) {
        console.error('复盘生成出错:', err);
        const caseData = CASE_DATA[AppState.currentCase];
        $('reviewCaseName').textContent = caseData ? caseData.title : '未知案例';
        $('reviewDuration').textContent = formatTime(AppState.simTime);
        $('reviewActionCount').textContent = AppState.actions.length;
        $('finalScore').textContent = '0';
        $('scoreRank').textContent = '计算异常';
        $('scoreBreakdown').innerHTML = '<div class="breakdown-item"><div class="breakdown-header"><span class="breakdown-name">评分计算异常</span><span class="breakdown-score">0/100</span></div></div>';
        $('clueList').innerHTML = '<div class="clue-item missed"><div class="clue-content"><p class="clue-desc">评分计算出现异常，请重新训练</p></div></div>';
        $('timingAnalysis').innerHTML = '';
        $('actionReplay').innerHTML = '';
        $('timingChart')?.getContext('2d')?.clearRect(0, 0, 900, 300);
    }
    switchPage('review');
}

function generateReview() {
    const caseData = CASE_DATA[AppState.currentCase];
    if (!caseData) return;

    const result = calculateScore(caseData);

    $('reviewCaseName').textContent = caseData.title;
    $('reviewDuration').textContent = formatTime(AppState.simTime);
    $('reviewActionCount').textContent = AppState.actions.length;
    $('reviewEventCount').textContent = AppState.events.filter(e => typeof e._idx === 'number').length;

    animateScore(result.totalScore);

    const rankEl = $('scoreRank');
    const s = result.totalScore;
    if (s >= 90) rankEl.textContent = '优秀调度员';
    else if (s >= 75) rankEl.textContent = '合格调度员';
    else if (s >= 60) rankEl.textContent = '需加强训练';
    else rankEl.textContent = '建议重新学习';

    renderScoreBreakdown(result.breakdown);
    renderClueList(caseData, result.clueResults);
    renderTimingAnalysis(caseData, result.timingResults);
    renderActionReplay(caseData, result.actionResults, result.deductions);
    renderScripts(caseData);
    renderCompareMode(caseData, result.actionResults);

    const prev = AppState.completedCases[caseData.id];
    if (!prev || result.totalScore > prev.bestScore) {
        AppState.completedCases[caseData.id] = {
            bestScore: result.totalScore,
            duration: Math.round(AppState.simTime / 60),
            completedAt: Date.now()
        };
        localStorage.setItem('completedCases', JSON.stringify(AppState.completedCases));
    }

    AppState.lastReviewResult = result;

    if (!AppState.trainingHistory[caseData.id]) AppState.trainingHistory[caseData.id] = [];
    AppState.trainingHistory[caseData.id].unshift({
        date: Date.now(),
        score: result.totalScore,
        duration: Math.round(AppState.simTime / 60),
        classId: AppState.currentClass,
        className: $('classSelect') ? $('classSelect').selectedOptions[0].textContent : AppState.currentClass,
        student: AppState.currentStudent,
        deductions: (result.deductions || []).map(d => ({ type: d.type, desc: d.desc, penalty: d.penalty, reason: d.reason })),
        missedClues: (result.clueResults || []).filter(c => c.status === 'missed').map(c => c.title),
        partialClues: (result.clueResults || []).filter(c => c.status === 'partial').map(c => c.title),
        foundClues: (result.clueResults || []).filter(c => c.status === 'found').length,
        totalClues: (result.clueResults || []).length
    });
    if (AppState.trainingHistory[caseData.id].length > 30) {
        AppState.trainingHistory[caseData.id] = AppState.trainingHistory[caseData.id].slice(0, 30);
    }
    localStorage.setItem('trainingHistory', JSON.stringify(AppState.trainingHistory));
}

function calculateScore(caseData) {
    const breakdown = [];
    const clueResults = [];
    const timingResults = [];
    const actionResults = [];
    const deductions = [];

    const clueActionMap = safeGet(caseData, 'scoring.clueActionMap', {});
    const idealActions = safeGet(caseData, 'scoring.idealActions', []);
    const forbiddenActions = safeGet(caseData, 'scoring.forbiddenActions', []);

    caseData.clues.forEach(clue => {
        const status = AppState.clueStatus[clue.id] || { noticed: false, acted: false, actedByAction: null };
        let statusType = 'missed';
        if (status.noticed && status.acted) statusType = 'found';
        else if (status.noticed) statusType = 'partial';
        clueResults.push({ ...clue, status: statusType, userStatus: status });
    });

    const clueScore = clueResults.length > 0
        ? Math.round((clueResults.filter(c => c.status === 'found').length * 100 +
                       clueResults.filter(c => c.status === 'partial').length * 50) /
                      clueResults.length)
        : 0;
    breakdown.push({ name: '线索识别率', score: clueScore, max: 100 });

    AppState.actions.forEach(a => { a._scored = false; });

    function findRelatedEvent(action, actionTime) {
        let bestEvent = null;
        let bestTime = -1;
        AppState.events.forEach(ev => {
            if (ev._simTime != null && ev._simTime <= actionTime && ev._simTime >= bestTime) {
                if (ev.clueId && clueActionMap[ev.clueId] && clueActionMap[ev.clueId].includes(action)) {
                    bestEvent = ev;
                    bestTime = ev._simTime;
                }
            }
        });
        if (!bestEvent) {
            AppState.events.forEach(ev => {
                if (ev._simTime != null && ev._simTime <= actionTime && ev._simTime > bestTime && typeof ev._idx === 'number') {
                    bestEvent = ev;
                    bestTime = ev._simTime;
                }
            });
        }
        return bestEvent;
    }

    const sortedIdeals = [...idealActions].sort((a, b) => (a.eventTime || 0) - (b.eventTime || 0));
    sortedIdeals.forEach(ideal => { ideal._matched = false; });

    function addGood(ideal, action, actionTime) {
        ideal._matched = true;
        action._scored = true;
        const relEv = findRelatedEvent(ideal.action, actionTime);
        timingResults.push({
            time: actionTime,
            idealTime: ideal.idealTime,
            window: ideal.window,
            title: ideal.desc,
            tag: 'correct',
            desc: `在模拟时间${formatTime(actionTime)}执行，在最佳窗口期[${formatTime(ideal.window[0])}-${formatTime(ideal.window[1])}]内`
        });
        actionResults.push({
            action: ideal.action,
            desc: ideal.desc,
            eval: 'good',
            feedback: '✓ 操作时机正确',
            time: actionTime,
            deduction: 0,
            deductionReason: '',
            relatedEvent: relEv ? relEv.title : null,
            _idealId: ideal._idealId
        });
    }

    function addBadTiming(ideal, action, actionTime) {
        ideal._matched = true;
        action._scored = true;
        const diff = actionTime - ideal.idealTime;
        const tag = diff < 0 ? 'too-early' : 'too-late';
        const tagText = diff < 0 ? '过早' : '过晚';
        const penalty = Math.min(10, Math.round(Math.abs(diff) / 2));
        const relEv = findRelatedEvent(ideal.action, actionTime);
        deductions.push({ action: ideal.action, desc: ideal.desc, type: tag, penalty, reason: `操作${tagText}，偏离最佳时间${formatTime(ideal.idealTime)}约${Math.abs(diff)}秒` });
        timingResults.push({
            time: actionTime,
            idealTime: ideal.idealTime,
            window: ideal.window,
            title: ideal.desc,
            tag,
            desc: `在${formatTime(actionTime)}执行，${tagText}于最佳时间${formatTime(ideal.idealTime)}约${Math.abs(diff)}秒。窗口期：[${formatTime(ideal.window[0])}-${formatTime(ideal.window[1])}]`
        });
        actionResults.push({
            action: ideal.action,
            desc: ideal.desc,
            eval: tag,
            feedback: `操作${tagText}，建议在${formatTime(ideal.window[0])}-${formatTime(ideal.window[1])}之间执行`,
            time: actionTime,
            deduction: penalty,
            deductionReason: `操作${tagText} -${penalty}分`,
            relatedEvent: relEv ? relEv.title : null,
            _idealId: ideal._idealId
        });
    }

    function addMissed(ideal) {
        ideal._matched = true;
        const penalty = 12;
        deductions.push({ action: ideal.action, desc: ideal.desc, type: 'missed', penalty, reason: `未执行此关键操作（窗口期：${formatTime(ideal.window[0])}-${formatTime(ideal.window[1])}）` });
        timingResults.push({
            time: ideal.idealTime,
            idealTime: ideal.idealTime,
            window: ideal.window,
            title: ideal.desc,
            tag: 'missed',
            desc: `最佳执行时间：${formatTime(ideal.idealTime)}，窗口期：[${formatTime(ideal.window[0])}-${formatTime(ideal.window[1])}]，未执行此操作`
        });
        actionResults.push({
            action: ideal.action,
            desc: ideal.desc,
            eval: 'missed',
            feedback: '未执行此关键操作',
            time: null,
            deduction: penalty,
            deductionReason: `未执行关键操作 -${penalty}分`,
            relatedEvent: null,
            _idealId: ideal._idealId
        });
    }

    sortedIdeals.forEach((ideal, idx) => { ideal._idealId = 'ideal_' + idx; });

    // ========== PASS 1: Strict window matching for ALL ideals FIRST ==========
    // For each ideal, find an unscored action that STRICTLY falls within its window
    // This ensures actions prefer the window they actually belong to (not stolen by earlier ideals)
    sortedIdeals.forEach(ideal => {
        const candidateIdx = AppState.actions.findIndex(a =>
            a.action === ideal.action &&
            !a._scored &&
            a.time != null &&
            a.time >= ideal.window[0] &&
            a.time <= ideal.window[1]
        );
        if (candidateIdx >= 0) {
            addGood(ideal, AppState.actions[candidateIdx], AppState.actions[candidateIdx].time);
        }
    });

    // ========== PASS 2: For remaining unmatched ideals, try closest unscored action (too-early / too-late) ==========
    // Sort ideals by idealTime to handle early/late consistently
    sortedIdeals.filter(i => !i._matched).sort((a, b) => a.idealTime - b.idealTime).forEach(ideal => {
        // Find the closest unscored action of same type (but still prefer one within 2x window distance)
        const candidates = AppState.actions.filter(a =>
            a.action === ideal.action && !a._scored && a.time != null
        ).map(a => ({ a, dist: Math.abs(a.time - ideal.idealTime) }))
         .sort((x, y) => x.dist - y.dist);

        if (candidates.length > 0) {
            addBadTiming(ideal, candidates[0].a, candidates[0].a.time);
        } else {
            addMissed(ideal);
        }
    });

    // ========== PASS 3: Handle remaining unmatched user actions (repeated / forbidden / neutral) ==========
    AppState.actions.forEach((a, i) => {
        if (a._scored) return;
        a._scored = true;

        const relEv = findRelatedEvent(a.action, a.time);
        const isForbidden = forbiddenActions.some(f => f.action === a.action);

        if (isForbidden) {
            const fb = forbiddenActions.find(f => f.action === a.action);
            const alreadyInResults = actionResults.some(r => r.action === a.action && r.eval === 'should-not-do' && r.time === a.time);
            if (!alreadyInResults) {
                deductions.push({ action: a.action, desc: fb.desc, type: 'should-not-do', penalty: fb.penalty, reason: fb.reason });
                actionResults.push({
                    action: a.action,
                    desc: fb.desc,
                    eval: 'should-not-do',
                    feedback: `🚫 不应执行此操作：${fb.reason}`,
                    time: a.time,
                    deduction: fb.penalty,
                    deductionReason: `过度反应 -${fb.penalty}分`,
                    relatedEvent: relEv ? relEv.title : null
                });
            }
            return;
        }

        const hasNearbySameAction = AppState.actions.some((other, j) =>
            j !== i && other.action === a.action && other._scored &&
            other.time != null && a.time != null && Math.abs(other.time - a.time) < 60
        );

        const hasSupportingClue = (function() {
            for (const ev of AppState.events) {
                if (ev._simTime != null && ev._simTime <= a.time && ev.clueId) {
                    const map = clueActionMap[ev.clueId];
                    if (map && map.includes(a.action)) {
                        const earlierSameAction = AppState.actions.some((other, j) =>
                            j !== i && other.action === a.action && other._scored &&
                            other.time != null && other.time <= ev._simTime
                        );
                        if (!earlierSameAction) return true;
                    }
                }
            }
            return false;
        })();

        if (hasNearbySameAction && !hasSupportingClue) {
            const penalty = 5;
            deductions.push({ action: a.action, desc: ACTION_META[a.action]?.name || a.action, type: 'repeated', penalty, reason: '重复操作，短时间内无新线索支撑' });
            actionResults.push({
                action: a.action,
                desc: `重复${ACTION_META[a.action]?.name || a.action}`,
                eval: 'repeated',
                feedback: '重复操作无额外效果，无新线索支撑',
                time: a.time,
                deduction: penalty,
                deductionReason: `重复操作 -${penalty}分`,
                relatedEvent: relEv ? relEv.title : null
            });
        } else {
            actionResults.push({
                action: a.action,
                desc: ACTION_META[a.action]?.name || a.action,
                eval: 'neutral',
                feedback: '非关键流程操作，不影响评分',
                time: a.time,
                deduction: 0,
                deductionReason: '',
                relatedEvent: relEv ? relEv.title : null
            });
        }
    });

    // ========== Cleanup temporary flags ==========
    AppState.actions.forEach(a => { delete a._scored; });
    sortedIdeals.forEach(i => { delete i._matched; delete i._idealId; });
    actionResults.forEach(r => { delete r._idealId; });

    let actionMatchScore = 100;
    deductions.forEach(d => { actionMatchScore -= d.penalty; });
    actionMatchScore = Math.max(0, actionMatchScore);
    breakdown.push({ name: '操作完整性与时机', score: actionMatchScore, max: 100 });

    let processScore = 100;
    const hasReport = AppState.actions.some(a => a.action === 'generate_report');
    const hasOtherActions = AppState.actions.some(a => a.action !== 'generate_report' && a.action !== 'mark_observe');
    if (hasReport && !hasOtherActions) {
        processScore -= 10;
    }
    breakdown.push({ name: '处置流程规范', score: Math.max(0, processScore), max: 100 });

    const avgDuration = caseData.duration * 60 * 0.7;
    let efficiencyScore;
    if (AppState.simTime >= avgDuration) efficiencyScore = 100;
    else efficiencyScore = Math.round(60 + (AppState.simTime / Math.max(avgDuration, 1)) * 40);
    breakdown.push({ name: '响应效率', score: efficiencyScore, max: 100 });

    let totalScore = Math.round(breakdown.reduce((sum, b) => sum + b.score, 0) / Math.max(breakdown.length, 1));

    return { totalScore, breakdown, clueResults, timingResults, actionResults, deductions };
}

function animateScore(targetScore) {
    const arc = $('scoreArc');
    const numEl = $('finalScore');
    const circumference = 2 * Math.PI * 85;
    let current = 0;
    const duration = 1500;
    const start = Date.now();

    function update() {
        const elapsed = Date.now() - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        current = Math.round(targetScore * eased);

        numEl.textContent = current;
        const offset = circumference * (1 - current / 100);
        arc.style.strokeDashoffset = offset;

        if (progress < 1) requestAnimationFrame(update);
    }
    update();
}

function renderScoreBreakdown(breakdown) {
    const list = $('scoreBreakdown');
    if (!list) return;
    list.innerHTML = '';
    (breakdown || []).forEach(b => {
        const item = document.createElement('div');
        item.className = 'breakdown-item';
        item.innerHTML = `
            <div class="breakdown-header">
                <span class="breakdown-name">${b.name}</span>
                <span class="breakdown-score">${b.score}/${b.max}</span>
            </div>
            <div class="breakdown-bar">
                <div class="breakdown-fill" style="width:0%"></div>
            </div>
        `;
        list.appendChild(item);
        setTimeout(() => {
            item.querySelector('.breakdown-fill').style.width = `${(b.score / b.max) * 100}%`;
        }, 100);
    });
}

function renderClueList(caseData, clueResults) {
    const list = $('clueList');
    if (!list) return;
    list.innerHTML = '';
    (clueResults || []).forEach(c => {
        const item = document.createElement('div');
        item.className = `clue-item ${c.status}`;
        const statusText = { found: '✓ 已识别并处置', partial: '△ 仅注意未处置', missed: '✗ 完全忽略' }[c.status] || '未知';
        item.innerHTML = `
            <div class="clue-icon">${c.icon}</div>
            <div class="clue-content">
                <div class="clue-header">
                    <span class="clue-title">${c.title}</span>
                    <span class="clue-status ${c.status}">${statusText}</span>
                </div>
                <p class="clue-desc">${c.description}</p>
                <div class="clue-hint">💡 教学提示：${c.hint}</div>
            </div>
        `;
        list.appendChild(item);
    });
}

function renderTimingAnalysis(caseData, timingResults) {
    drawTimingChart(caseData, timingResults || []);
    const list = $('timingAnalysis');
    if (!list) return;
    list.innerHTML = '';
    (timingResults || []).forEach(t => {
        const item = document.createElement('div');
        item.className = 'timing-item';
        const tagTextMap = {
            correct: '✓ 时机正确',
            'too-early': '⚠ 操作过早',
            'too-late': '✗ 操作过晚',
            missed: '✗ 未执行',
            'should-not-do': '🚫 不该做',
            repeated: '🔁 重复操作'
        };
        const tagText = tagTextMap[t.tag] || t.tag;
        item.innerHTML = `
            <div class="timing-time">${formatTime(t.time != null ? t.time : t.idealTime)}</div>
            <div class="timing-content">
                <div class="timing-title">
                    ${t.title}
                    <span class="timing-tag ${t.tag}">${tagText}</span>
                </div>
                <p class="timing-desc">${t.desc}</p>
            </div>
        `;
        list.appendChild(item);
    });
}

function drawTimingChart(caseData, timingResults) {
    const canvas = $('timingChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    if (!timingResults || timingResults.length === 0) {
        ctx.fillStyle = '#5a7a9a';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('暂无处置时机数据', W / 2, H / 2);
        return;
    }

    const padding = { top: 30, right: 30, bottom: 40, left: 120 };
    const chartW = W - padding.left - padding.right;
    const chartH = H - padding.top - padding.bottom;

    const maxTime = Math.max(
        safeGet(caseData, 'duration', 10) * 60,
        ...timingResults.map(t => Math.max(t.time != null ? t.time : 0, t.idealTime != null ? t.idealTime : 0))
    );
    if (maxTime <= 0) return;

    ctx.strokeStyle = '#1a3a5c';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
        const x = padding.left + (chartW / 8) * i;
        ctx.beginPath();
        ctx.moveTo(x, padding.top);
        ctx.lineTo(x, padding.top + chartH);
        ctx.stroke();

        const t = Math.round((maxTime / 8) * i);
        ctx.fillStyle = '#5a7a9a';
        ctx.font = '10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(formatTime(t), x, H - 15);
    }

    const rowH = chartH / timingResults.length;
    timingResults.forEach((t, i) => {
        const y = padding.top + rowH * (i + 0.5);

        ctx.fillStyle = '#8ab4d8';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        const titleText = (t.title || '').substring(0, 10) + ((t.title || '').length > 10 ? '...' : '');
        ctx.fillText(titleText, padding.left - 10, y);

        if (t.window && t.window.length >= 2 && t.window[0] >= 0 && t.window[1] >= 0) {
            const ws = padding.left + (t.window[0] / maxTime) * chartW;
            const we = padding.left + (t.window[1] / maxTime) * chartW;
            ctx.fillStyle = 'rgba(0, 255, 136, 0.1)';
            ctx.fillRect(ws, y - 12, we - ws, 24);
            ctx.strokeStyle = 'rgba(0, 255, 136, 0.3)';
            ctx.strokeRect(ws, y - 12, we - ws, 24);
        }

        const colors = {
            correct: '#00ff88',
            'too-early': '#ffaa00',
            'too-late': '#ff4757',
            missed: '#ff4757',
            'should-not-do': '#ff4757',
            repeated: '#a855f7'
        };

        const idealX = (t.idealTime != null && t.idealTime >= 0)
            ? padding.left + (t.idealTime / maxTime) * chartW
            : -1;

        if (t.time != null && t.time >= 0) {
            const actX = padding.left + (t.time / maxTime) * chartW;
            ctx.beginPath();
            ctx.arc(actX, y, 8, 0, Math.PI * 2);
            ctx.fillStyle = colors[t.tag] || '#8ab4d8';
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();

            if (t.tag !== 'correct' && idealX >= 0) {
                ctx.setLineDash([3, 3]);
                ctx.strokeStyle = colors[t.tag] || '#ff4757';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(actX, y);
                ctx.lineTo(idealX, y);
                ctx.stroke();
                ctx.setLineDash([]);
            }
        }

        if (idealX >= 0) {
            ctx.beginPath();
            ctx.arc(idealX, y, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#00d4ff';
            ctx.fill();
        }
    });

    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    let lx = padding.left;
    ctx.fillStyle = '#00ff88';
    ctx.beginPath(); ctx.arc(lx, 8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8ab4d8'; ctx.fillText('实际执行', lx + 12, 4);
    lx += 90;
    ctx.fillStyle = '#00d4ff';
    ctx.beginPath(); ctx.arc(lx, 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8ab4d8'; ctx.fillText('最佳时间', lx + 10, 4);
    lx += 90;
    ctx.fillStyle = 'rgba(0, 255, 136, 0.3)';
    ctx.fillRect(lx, 2, 20, 12);
    ctx.strokeStyle = 'rgba(0, 255, 136, 0.5)'; ctx.strokeRect(lx, 2, 20, 12);
    ctx.fillStyle = '#8ab4d8'; ctx.fillText('最佳窗口', lx + 28, 4);
}

function renderActionReplay(caseData, actionResults, deductions) {
    const list = $('actionReplay');
    if (!list) return;
    list.innerHTML = '';

    const evalOrder = ['should-not-do', 'missed', 'too-late', 'too-early', 'repeated', 'neutral', 'good'];

    const sorted = [...(actionResults || [])].sort((a, b) => {
        const ta = a.time != null ? a.time : 99999;
        const tb = b.time != null ? b.time : 99999;
        return ta - tb;
    });

    if (deductions && deductions.length > 0) {
        const summaryItem = document.createElement('div');
        summaryItem.className = 'replay-item deduction-summary';
        let deductionHtml = '<div class="replay-info"><div class="replay-action"><span>📊 扣分明细</span></div>';
        deductions.forEach(d => {
            const typeLabel = {
                'too-early': '⚠ 过早',
                'too-late': '✗ 过晚',
                missed: '✗ 缺失',
                'should-not-do': '🚫 不该做',
                repeated: '🔁 重复'
            }[d.type] || d.type;
            deductionHtml += `<div class="replay-detail" style="margin-top:6px;color:#ff4757;">${typeLabel} ${d.desc}：${d.reason} <strong>-${d.penalty}分</strong></div>`;
        });
        deductionHtml += '</div>';
        summaryItem.innerHTML = `<div class="replay-step">!</div>${deductionHtml}`;
        list.appendChild(summaryItem);
    }

    sorted.forEach((r, i) => {
        const meta = ACTION_META[r.action] || { name: r.desc || r.action, icon: '📌' };
        const evalTextMap = {
            good: '✓ 操作恰当',
            'too-early': '⚠ 操作过早',
            'too-late': '✗ 操作过晚',
            missed: '✗ 未执行',
            'should-not-do': '🚫 不该做',
            repeated: '🔁 重复操作',
            neutral: '— 中性操作'
        };
        const evalText = evalTextMap[r.eval] || r.eval;
        const eventTag = r.relatedEvent ? `<span class="replay-event-tag">📍 ${r.relatedEvent}</span>` : '';

        const item = document.createElement('div');
        item.className = 'replay-item';
        item.innerHTML = `
            <div class="replay-step">${i + 1}</div>
            <div class="replay-info">
                <div class="replay-action">
                    <span>${meta.icon} ${meta.name}${eventTag}</span>
                    <span class="replay-eval ${r.eval}">${evalText}</span>
                </div>
                <div class="replay-detail">${r.desc} | 执行时间：${r.time != null ? '模拟' + formatTime(r.time) : '未执行'}</div>
                <div class="replay-feedback">📝 ${r.feedback}${r.deductionReason ? ` <span style="color:#ff4757;font-weight:600;">${r.deductionReason}</span>` : ''}</div>
            </div>
        `;
        list.appendChild(item);
    });
}

function renderScripts(caseData) {
    if (!caseData || !caseData.scripts) return;

    function renderScriptBox(elId, lines) {
        const el = $(elId);
        if (!el) return;
        el.innerHTML = '';
        (lines || []).forEach(line => {
            if (line.label === '分隔') {
                const hr = document.createElement('hr');
                hr.className = 'script-divider';
                el.appendChild(hr);
                return;
            }
            if (line.label === '重要') {
                const div = document.createElement('div');
                div.className = 'script-important';
                div.textContent = `⭐ ${line.text}`;
                el.appendChild(div);
                return;
            }
            if (['注意', '风险', '建议', '警示'].includes(line.label)) {
                const div = document.createElement('div');
                div.className = 'script-note';
                div.textContent = `⚠️ ${line.label}：${line.text}`;
                el.appendChild(div);
                return;
            }
            const row = document.createElement('div');
            row.className = 'script-line';
            row.innerHTML = `
                <span class="script-label">${line.label}：</span>
                <span class="script-text">${line.text || ''}</span>
            `;
            el.appendChild(row);
        });
    }

    renderScriptBox('scriptCallDriver', caseData.scripts.callDriver);
    renderScriptBox('scriptNotifyStation', caseData.scripts.notifyStation);
    renderScriptBox('scriptEscalate', caseData.scripts.escalate);
    renderScriptBox('scriptReport', caseData.scripts.report);
}

function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
            $(`tab-${tab}`).classList.add('active');
        });
    });
}

function setupNav() {
    $('backToLobby').addEventListener('click', () => {
        showModal('返回大厅', '返回大厅将中断当前培训，进度不会保存。确认返回吗？', () => {
            if (AppState.simInterval) clearInterval(AppState.simInterval);
            AppState.paused = false;
            switchPage('lobby');
            renderCaseLobby();
        });
    });

    $('backToLobby2').addEventListener('click', () => {
        switchPage('lobby');
        renderCaseLobby();
    });

    $('retryCase').addEventListener('click', () => {
        if (AppState.currentCase) startCase(AppState.currentCase);
    });

    $('modalClose').addEventListener('click', closeModal);
    $('modalCancel').addEventListener('click', closeModal);
    $('modalConfirm').addEventListener('click', () => {
        if (AppState.pendingAction) AppState.pendingAction();
        closeModal();
    });
}

function togglePause() {
    AppState.paused = !AppState.paused;
    const btn = $('btnPause');
    if (AppState.paused) {
        btn.textContent = '▶';
        btn.classList.add('active');
        showToast('已暂停', '模拟已暂停，事件推送和温度变化已停止', 'warning');
    } else {
        btn.textContent = '⏸';
        btn.classList.remove('active');
        showToast('继续运行', '模拟已继续', 'success');
    }
}

function fastForward() {
    const caseData = CASE_DATA[AppState.currentCase];
    if (!caseData) return;

    const nextEventIdx = caseData.events.findIndex((ev, idx) => !AppState.eventTriggered[idx]);
    if (nextEventIdx < 0) {
        showToast('快进', '已无后续事件', 'info');
        return;
    }

    const targetTime = caseData.events[nextEventIdx].time;
    if (targetTime <= AppState.simTime) {
        showToast('快进', '下一事件已在当前时间或之前', 'info');
        return;
    }

    AppState._fastForwarding = true;

    while (AppState.simTime < targetTime) {
        AppState.simTime++;

        let tempDelta = caseData.setPoint;
        caseData.events.forEach(ev => {
            if (ev.time <= AppState.simTime) {
                tempDelta += ev.tempEffect || 0;
            }
        });
        tempDelta += AppState.manualTempOffset || 0;
        const targetSupply = tempDelta + (Math.random() - 0.5) * 0.3;
        const targetReturn = targetSupply + 0.8 + (Math.random() - 0.5) * 0.3;
        AppState.currentTemp.supply += (targetSupply - AppState.currentTemp.supply) * 0.15;
        AppState.currentTemp.return += (targetReturn - AppState.currentTemp.return) * 0.15;

        if (AppState.simTime % 5 === 0 || AppState.simTime === targetTime) {
            AppState.tempHistory.push({
                time: AppState.simTime,
                supply: AppState.currentTemp.supply,
                return: AppState.currentTemp.return
            });
        }

        caseData.events.forEach((ev, idx) => {
            if (!AppState.eventTriggered[idx] && ev.time <= AppState.simTime) {
                AppState.eventTriggered[idx] = true;
                triggerEvent(ev, idx);
            }
        });
    }

    while (AppState.tempHistory.length > 120) AppState.tempHistory.shift();

    AppState._fastForwarding = false;

    $('elapsedTime').textContent = formatTime(AppState.simTime);
    $('pendingEvents').textContent = AppState.unreadEvents;
    updateTempReadouts();
    updateDeviceStatus();
    drawTempChart();
    updateTruckPosition();
    updateTimelineProgress();
    renderEventFeed();

    showToast('快进完成', `已快进到模拟时间${formatTime(AppState.simTime)}`, 'info');
}

function collectAllSessions() {
    const all = [];
    Object.entries(AppState.trainingHistory).forEach(([caseId, list]) => {
        (list || []).forEach(session => {
            all.push({ ...session, caseId });
        });
    });
    return all;
}

function populateStudentFilter() {
    const all = collectAllSessions();
    const students = [...new Set(all.map(s => s.student).filter(Boolean))].sort();
    const sel = $('trainerStudentFilter');
    if (!sel) return;
    const curValue = sel.value;
    sel.innerHTML = '<option value="all">全部学员</option>';
    students.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s;
        opt.textContent = s;
        sel.appendChild(opt);
    });
    if (students.includes(curValue)) sel.value = curValue;
}

function renderTrainerView() {
    const content = $('trainerContent');
    const agg = $('trainerAggregate');
    if (!content || !agg) return;
    content.innerHTML = '';
    agg.innerHTML = '';

    populateStudentFilter();

    const classFilter = $('trainerClassFilter')?.value || 'all';
    const studentFilter = $('trainerStudentFilter')?.value || 'all';

    const caseIds = Object.keys(CASE_DATA);

    const allFiltered = [];
    caseIds.forEach(caseId => {
        const list = (AppState.trainingHistory[caseId] || []).filter(s => {
            if (classFilter !== 'all' && s.classId !== classFilter) return false;
            if (studentFilter !== 'all' && s.student !== studentFilter) return false;
            return true;
        });
        list.forEach(s => allFiltered.push({ ...s, caseId }));
    });

    const deductionTypeMap = {
        'too-early': '过早',
        'too-late': '过晚',
        missed: '漏做',
        'should-not-do': '不该做',
        repeated: '重复操作'
    };

    const deductionTypeCount = {};
    const deductionDescCount = {};
    const missedClueCount = {};
    let totalScore = 0;

    allFiltered.forEach(s => {
        totalScore += s.score;
        (s.deductions || []).forEach(d => {
            deductionTypeCount[d.type] = (deductionTypeCount[d.type] || 0) + 1;
            const key = `${deductionTypeMap[d.type] || d.type}：${d.desc}`;
            deductionDescCount[key] = (deductionDescCount[key] || 0) + 1;
        });
        (s.missedClues || []).forEach(c => {
            missedClueCount[c] = (missedClueCount[c] || 0) + 1;
        });
    });

    function topEntries(obj, n = 5) {
        return Object.entries(obj)
            .sort((a, b) => b[1] - a[1])
            .slice(0, n);
    }

    const avgScore = allFiltered.length > 0 ? Math.round(totalScore / allFiltered.length) : '--';

    agg.innerHTML = `
        <div class="agg-card">
            <div class="agg-card-title">筛选后样本</div>
            <div class="agg-value">${allFiltered.length}<span style="font-size:14px;color:var(--text-muted);"> 次</span></div>
        </div>
        <div class="agg-card">
            <div class="agg-card-title">平均得分</div>
            <div class="agg-value" style="color:${
                typeof avgScore === 'number'
                    ? avgScore >= 80 ? 'var(--accent-green)'
                        : avgScore >= 60 ? 'var(--accent-orange)'
                        : 'var(--accent-red)'
                    : 'var(--text-muted)'
            }">${typeof avgScore === 'number' ? avgScore + '分' : avgScore}</div>
        </div>
        <div class="agg-card">
            <div class="agg-card-title">常见扣分项 Top 5</div>
            <div class="agg-list">
                ${topEntries(deductionDescCount, 5).length === 0
                    ? '<span style="color:var(--text-muted);">暂无数据</span>'
                    : topEntries(deductionDescCount, 5).map(([k, v], i) =>
                        `<div><span class="rank">${i + 1}</span>${k}<span class="count">${v}次</span></div>`
                      ).join('')
                }
            </div>
        </div>
        <div class="agg-card">
            <div class="agg-card-title">高频遗漏线索 Top 5</div>
            <div class="agg-list">
                ${topEntries(missedClueCount, 5).length === 0
                    ? '<span style="color:var(--text-muted);">暂无数据</span>'
                    : topEntries(missedClueCount, 5).map(([k, v], i) =>
                        `<div><span class="rank">${i + 1}</span>${k}<span class="count">${v}次</span></div>`
                      ).join('')
                }
            </div>
        </div>
    `;

    let hasAny = false;

    caseIds.forEach(caseId => {
        const caseData = CASE_DATA[caseId];
        const filteredList = (AppState.trainingHistory[caseId] || []).filter(s => {
            if (classFilter !== 'all' && s.classId !== classFilter) return false;
            if (studentFilter !== 'all' && s.student !== studentFilter) return false;
            return true;
        });

        const section = document.createElement('div');
        section.className = 'trainer-case-section';

        const title = document.createElement('div');
        title.className = 'trainer-case-title';
        const caseAvg = filteredList.length > 0
            ? Math.round(filteredList.reduce((s, r) => s + r.score, 0) / filteredList.length)
            : '--';
        title.textContent = `${caseData.icon} ${caseData.title} （${filteredList.length}条，平均：${typeof caseAvg === 'number' ? caseAvg + '分' : caseAvg}）`;
        section.appendChild(title);

        if (filteredList.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'trainer-empty';
            empty.textContent = '此筛选条件下暂无记录';
            section.appendChild(empty);
        } else {
            hasAny = true;
            filteredList.slice(0, 8).forEach(session => {
                const row = document.createElement('div');
                row.className = 'trainer-session';

                const dateStr = new Date(session.date).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
                const scoreClass = session.score >= 80 ? 'high' : session.score >= 60 ? 'mid' : 'low';

                let deductionsHtml = '<strong>扣分项：</strong>';
                if (session.deductions && session.deductions.length > 0) {
                    deductionsHtml += session.deductions.map(d => {
                        const typeLabel = { 'too-early': '⚠过早', 'too-late': '✗过晚', missed: '✗缺失', 'should-not-do': '🚫不该做', repeated: '🔁重复' }[d.type] || d.type;
                        return `${typeLabel} ${d.desc}(-${d.penalty})`;
                    }).join('<br>');
                } else {
                    deductionsHtml += '无';
                }

                let cluesHtml = '<strong>线索遗漏：</strong>';
                if (session.missedClues && session.missedClues.length > 0) {
                    cluesHtml += session.missedClues.join('、');
                } else if (session.foundClues === session.totalClues) {
                    cluesHtml += '全部识别✓';
                } else {
                    cluesHtml += `识别${session.foundClues}/${session.totalClues}`;
                }
                if (session.partialClues && session.partialClues.length > 0) {
                    cluesHtml += `<br>部分识别：${session.partialClues.join('、')}`;
                }
                if (session.student) {
                    cluesHtml += `<br><strong>学员：</strong>${session.student}`;
                }
                if (session.className) {
                    cluesHtml += ` · <strong>班级：</strong>${session.className}`;
                }

                row.innerHTML = `
                    <div class="trainer-session-date">${dateStr}<br>${session.duration || 0}分钟</div>
                    <div class="trainer-session-score ${scoreClass}">${session.score}分</div>
                    <div class="trainer-session-deductions">${deductionsHtml}</div>
                    <div class="trainer-session-clues">${cluesHtml}</div>
                `;
                section.appendChild(row);
            });
        }

        content.appendChild(section);
    });

    if (!hasAny) {
        // Keep per-case sections with empty messages; they are useful
    }

    $('trainerModal').classList.add('active');
}

function exportReviewSummary() {
    const caseData = CASE_DATA[AppState.currentCase];
    const result = AppState.lastReviewResult;
    if (!caseData || !result) {
        showToast('导出失败', '没有可导出的复盘数据', 'error');
        return;
    }

    let text = '';
    text += `═══════════════════════════════════════\n`;
    text += `  冷链智训 · 课堂讲评摘要\n`;
    text += `═══════════════════════════════════════\n\n`;
    text += `案例：${caseData.title}\n`;
    text += `总分：${result.totalScore}分 / 100分\n`;
    text += `训练时长：${formatTime(AppState.simTime)}\n`;
    text += `执行操作数：${AppState.actions.length}\n\n`;

    text += `【评分维度】\n`;
    (result.breakdown || []).forEach(b => {
        text += `  ${b.name}：${b.score}/${b.max}\n`;
    });
    text += '\n';

    text += `【关键处置时间线】\n`;
    const sortedActions = [...(result.actionResults || [])].sort((a, b) => {
        const ta = a.time != null ? a.time : 99999;
        const tb = b.time != null ? b.time : 99999;
        return ta - tb;
    });
    sortedActions.forEach(r => {
        const evalText = { good: '✓', 'too-early': '⚠过早', 'too-late': '✗过晚', missed: '✗缺失', 'should-not-do': '🚫不该做', repeated: '🔁重复', neutral: '—' }[r.eval] || r.eval;
        const timeStr = r.time != null ? formatTime(r.time) : '未执行';
        const eventStr = r.relatedEvent ? `[${r.relatedEvent}]` : '';
        text += `  ${timeStr} ${evalText} ${r.desc} ${eventStr}`;
        if (r.deductionReason) text += ` ← ${r.deductionReason}`;
        text += '\n';
    });
    text += '\n';

    text += `【线索识别情况】\n`;
    (result.clueResults || []).forEach(c => {
        const statusText = { found: '✓已识别并处置', partial: '△仅注意未处置', missed: '✗完全忽略' }[c.status] || c.status;
        text += `  ${statusText} ${c.icon}${c.title}\n`;
    });
    text += '\n';

    if (result.deductions && result.deductions.length > 0) {
        text += `【扣分明细】\n`;
        result.deductions.forEach(d => {
            const typeLabel = { 'too-early': '⚠过早', 'too-late': '✗过晚', missed: '✗缺失', 'should-not-do': '🚫不该做', repeated: '🔁重复' }[d.type] || d.type;
            text += `  ${typeLabel} ${d.desc}：${d.reason} (-${d.penalty}分)\n`;
        });
        text += '\n';
    }

    text += `【话术建议要点】\n`;
    const scripts = caseData.scripts || {};
    Object.entries(scripts).forEach(([key, lines]) => {
        const scriptName = { callDriver: '联系司机', notifyStation: '通知场站', escalate: '升级客服', report: '事件说明' }[key] || key;
        const importantLines = (lines || []).filter(l => l.label === '重要' || l.label === '风险' || l.label === '注意' || l.label === '警示');
        if (importantLines.length > 0) {
            text += `  [${scriptName}]\n`;
            importantLines.forEach(l => { text += `    · ${l.text}\n`; });
        }
    });

    text += `\n═══════════════════════════════════════\n`;
    text += `  导出时间：${new Date().toLocaleString('zh-CN')}\n`;
    text += `═══════════════════════════════════════\n`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showToast('导出成功', '讲评摘要已复制到剪贴板', 'success');
        }).catch(() => {
            fallbackCopy(text);
        });
    } else {
        fallbackCopy(text);
    }
}

function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    try {
        document.execCommand('copy');
        showToast('导出成功', '讲评摘要已复制到剪贴板', 'success');
    } catch (e) {
        showToast('导出失败', '请手动复制', 'error');
    }
    document.body.removeChild(textarea);
}

function renderCompareMode(caseData, actionResults) {
    const tableEl = $('compareTable');
    if (!tableEl) return;
    tableEl.innerHTML = '';

    const idealActions = safeGet(caseData, 'scoring.idealActions', []);
    const actionArr = actionResults || [];

    const merged = [];
    const usedIndex = new Set();

    function findActionResult(idealDesc, acceptedEvals) {
        for (let i = 0; i < actionArr.length; i++) {
            if (usedIndex.has(i)) continue;
            const r = actionArr[i];
            if (r.desc === idealDesc && acceptedEvals.includes(r.eval)) {
                usedIndex.add(i);
                return r;
            }
        }
        return null;
    }

    idealActions.sort((a, b) => a.idealTime - b.idealTime).forEach(ideal => {
        const accepted = ['good', 'too-early', 'too-late'];
        let matched = findActionResult(ideal.desc, accepted);

        let rowType = 'missed';
        if (matched) {
            rowType = matched.eval;
        } else {
            matched = findActionResult(ideal.desc, ['missed']);
        }

        merged.push({
            sortKey: ideal.idealTime,
            ideal,
            student: matched,
            type: rowType
        });
    });

    actionArr.forEach((r, idx) => {
        if (usedIndex.has(idx)) return;
        const sortKey = r.time != null ? r.time : 99999;
        merged.push({
            sortKey,
            ideal: null,
            student: r,
            type: 'extra_' + (r.eval || 'neutral')
        });
    });

    merged.sort((a, b) => a.sortKey - b.sortKey);
    merged.forEach((m, i) => { m._seq = i + 1; });

    const header = document.createElement('div');
    header.className = 'compare-row header';
    header.innerHTML = `
        <div>#</div>
        <div>标准流程</div>
        <div>学员操作</div>
        <div>讲评标签</div>
    `;
    tableEl.appendChild(header);

    const tagTextMap = {
        good: { text: '✓ 匹配正确', cls: 'good', hl: 'highlight-good' },
        'too-early': { text: '⚠ 操作过早', cls: 'too-early', hl: 'highlight-warn' },
        'too-late': { text: '✗ 操作过晚', cls: 'too-late', hl: 'highlight-bad' },
        missed: { text: '✗ 漏做', cls: 'missed', hl: 'highlight-bad' },
        'should-not-do': { text: '🚫 不该做', cls: 'should-not-do', hl: 'highlight-bad' },
        repeated: { text: '🔁 重复操作', cls: 'repeated', hl: 'highlight-repeat' },
        neutral: { text: '— 附加操作', cls: 'extra', hl: '' }
    };

    merged.forEach(row => {
        const ideal = row.ideal;
        const stu = row.student;
        const evalType = stu ? stu.eval : 'missed';
        const tInfo = tagTextMap[evalType] || tagTextMap.neutral;

        const rowEl = document.createElement('div');
        rowEl.className = `compare-row ${tInfo.hl || ''}`;

        const meta = stu ? (ACTION_META[stu.action] || { name: stu.desc, icon: '📌' }) : null;
        const idealMeta = ideal ? (ACTION_META[ideal.action] || { name: ideal.desc, icon: '📌' }) : null;

        const idealHtml = ideal
            ? `<div class="compare-col-label">最佳 ${formatTime(ideal.idealTime)} · 窗口 [${formatTime(ideal.window[0])}-${formatTime(ideal.window[1])}]</div>
               <div class="compare-col-action"><span class="icon">${idealMeta.icon || '📌'}</span>${ideal.desc}</div>`
            : `<div class="std-empty">（无对应标准步骤）</div>`;

        let studentHtml;
        if (stu) {
            const eventTag = stu.relatedEvent ? `<div class="replay-event-tag" style="display:inline-block;margin-top:4px;">📍 ${stu.relatedEvent}</div>` : '';
            const timePart = stu.time != null
                ? `<div class="compare-col-label">学员 ${formatTime(stu.time)}</div>`
                : `<div class="compare-col-label">未执行</div>`;
            studentHtml = `${timePart}
                <div class="compare-col-action"><span class="icon">${meta?.icon || '📌'}</span>${stu.desc}</div>
                ${stu.deductionReason ? `<div style="color:var(--accent-red);font-size:11px;margin-top:4px;">${stu.deductionReason}</div>` : ''}
                ${eventTag}`;
        } else {
            studentHtml = `<div class="stu-empty">未执行此操作</div>`;
        }

        const tagHtml = `<div class="compare-col-tag">
            <span class="cmp-tag standard" style="margin-right:4px;">标准</span>
            <span class="cmp-tag ${tInfo.cls}">${tInfo.text}</span>
        </div>`;

        rowEl.innerHTML = `
            <div><strong>${row._seq}</strong></div>
            <div>${idealHtml}</div>
            <div>${studentHtml}</div>
            <div>${tagHtml}</div>
        `;
        tableEl.appendChild(rowEl);
    });
}

function openInsertEventDialog() {
    const caseData = CASE_DATA[AppState.currentCase];
    if (!caseData) {
        showToast('错误', '请先开始一个案例', 'error');
        return;
    }

    const eventOptions = [
        { v: 'temp_rise', t: '🌡️ 温度异常（供风+3°C，持续）', desc: '手动插入：供风温度异常上升', tempEffect: 3, deviceChange: null, doorLogs: null },
        { v: 'temp_drop', t: '❄️ 温度过冷（供风-3°C）', desc: '手动插入：供风温度异常下降', tempEffect: -3, deviceChange: null, doorLogs: null },
        { v: 'door_open', t: '🚪 门磁异常开门', desc: '手动插入：门磁记录异常打开', tempEffect: 1, deviceChange: { door: 'open' },
          doorLogs: [{ event: '手动模拟：异常开门', type: 'open' }, { event: '手动模拟：数秒后自动关门', type: 'close' }] },
        { v: 'comm_loss', t: '📡 通讯中断', desc: '手动插入：设备通讯断开', tempEffect: 0, deviceChange: { comm: 'offline' }, doorLogs: null },
        { v: 'comm_back', t: '📶 通讯恢复', desc: '手动插入：设备通讯恢复', tempEffect: 0, deviceChange: { comm: 'online' }, doorLogs: null },
        { v: 'power_loss', t: '⚡ 供电中断', desc: '手动插入：外接电源断开', tempEffect: 2, deviceChange: { power: 'lost', unit: 'standby' }, doorLogs: null },
        { v: 'power_back', t: '🔌 供电恢复', desc: '手动插入：外接电源恢复', tempEffect: -2, deviceChange: { power: 'normal', unit: 'running' }, doorLogs: null }
    ];

    const optionsHtml = eventOptions.map((o, i) =>
        `<label class="manual-event-option" style="display:block;padding:8px 10px;margin-bottom:6px;background:var(--bg-card);border:1px solid var(--border-color);border-radius:6px;cursor:pointer;">
            <input type="radio" name="manualEvent" value="${o.v}" ${i === 0 ? 'checked' : ''} style="margin-right:8px;">
            <strong>${o.t}</strong>
            <div style="margin-left:24px;font-size:11px;color:var(--text-muted);margin-top:2px;">${o.desc}</div>
        </label>`
    ).join('');

    const extra = `
        <div style="margin-top:12px;">
            <div style="font-size:12px;color:var(--text-secondary);margin-bottom:8px;font-weight:600;">选择要插入的事件类型：</div>
            ${optionsHtml}
        </div>
        <input type="hidden" id="_manualEventData" value='${JSON.stringify(eventOptions)}'>
    `;

    showModal('手动插入事件', '选择一个事件立即插入当前模拟时间。事件会立刻生效并进入事件流、回放和评分。', () => {
        const selected = document.querySelector('input[name="manualEvent"]:checked');
        if (!selected) return;
        const eventData = JSON.parse($('_manualEventData').value || '[]');
        const chosen = eventData.find(o => o.v === selected.value);
        if (!chosen) return;
        insertManualEvent(chosen);
    }, extra);
}

function insertManualEvent(evData) {
    const caseData = CASE_DATA[AppState.currentCase];
    if (!caseData) return;

    const newEvent = {
        time: AppState.simTime,
        title: evData.t.replace(/^[^\s]+\s/, ''),
        level: 'warning',
        description: evData.desc + '（教员手动插入）',
        tempEffect: evData.tempEffect || 0,
        clueId: null,
        deviceChange: evData.deviceChange || null,
        doorLogs: evData.doorLogs || null,
        _manual: true
    };

    const evIndex = caseData.events.length;
    AppState.eventTriggered[evIndex] = true;
    triggerEvent(newEvent, evIndex);

    showToast('事件已插入', `${evData.desc}`, 'warning');
}

function init() {
    AppState.clockInterval = setInterval(updateClock, 1000);
    updateClock();

    renderCaseLobby();
    setupFilters();
    setupActionButtons();
    setupTabs();
    setupNav();

    $('btnPause').addEventListener('click', togglePause);
    $('btnFastForward').addEventListener('click', fastForward);
    $('btnTrainerView').addEventListener('click', renderTrainerView);
    $('trainerClose').addEventListener('click', () => {
        $('trainerModal').classList.remove('active');
    });
    $('btnExport').addEventListener('click', exportReviewSummary);
    $('btnInsertEvent').addEventListener('click', openInsertEventDialog);

    $('trainerModal').addEventListener('click', (e) => {
        if (e.target === $('trainerModal')) {
            $('trainerModal').classList.remove('active');
        }
    });

    $('trainerClassFilter')?.addEventListener('change', renderTrainerView);
    $('trainerStudentFilter')?.addEventListener('change', renderTrainerView);

    $('classSelect')?.addEventListener('change', (e) => {
        AppState.currentClass = e.target.value;
    });

    $('studentName')?.addEventListener('change', (e) => {
        const v = e.target.value.trim();
        AppState.currentStudent = v || '匿名学员';
    });
    $('studentName')?.addEventListener('input', (e) => {
        const v = e.target.value.trim();
        AppState.currentStudent = v || '匿名学员';
    });
}

document.addEventListener('DOMContentLoaded', init);

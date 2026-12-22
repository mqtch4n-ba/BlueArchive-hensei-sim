// Main application controller for Blue Archive Formation Simulator
(function () {
  const BA = window.BAState;
  const Renderer = window.BARenderer;

  let state = BA.loadInitialState();
  let selectedSlot = { pIdx: 0, group: 'strikers', sIdx: 0 };
  let pickerTarget = null;
  let activeTab = 'student';
  let zoom = 1;
  let autoFit = true;
  let renderPending = false;
  let dragSource = null;

  const pickerFilters = {
    search: '',
    squad: 'all',
    bullet: 'all',
    armor: 'all',
    role: 'all',
    pos: 'all',
    school: 'all',
    sort: 'order',
  };

  // DOM refs
  const canvas = document.getElementById('formation-canvas');
  const slotOverlay = document.getElementById('slot-overlay');
  const stageScroll = document.getElementById('stage-scroll');
  const stageViewport = document.getElementById('stage-viewport');
  const zoomReadout = document.getElementById('zoom-readout');
  const dataCountEl = document.getElementById('data-count');

  const tabStudentEl = document.getElementById('tab-student');
  const tabHeaderEl = document.getElementById('tab-header');
  const tabDesignEl = document.getElementById('tab-design');

  const pickerModal = document.getElementById('picker-modal');
  const pickerSearch = document.getElementById('picker-search');
  const pickerSort = document.getElementById('picker-sort');
  const pickerGrid = document.getElementById('picker-grid');
  const pickerCount = document.getElementById('picker-count');
  const pickerSubtitle = document.getElementById('picker-subtitle');
  const btnPickerRemove = document.getElementById('btn-picker-remove');

  const templatesModal = document.getElementById('templates-modal');
  const batchModal = document.getElementById('batch-modal');
  const toastContainer = document.getElementById('toast-container');

  // Toast helper
  function showToast(msg, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2400);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function persist() {
    BA.saveCurrentState(state);
  }

  function updateDataCount() {
    dataCountEl.textContent = `(${BA.getStudents().length}名収録)`;
  }

  function clampSelection() {
    if (!state.parties[selectedSlot.pIdx]) selectedSlot.pIdx = 0;
    const party = state.parties[selectedSlot.pIdx];
    const arr = party[selectedSlot.group];
    if (!arr || !arr[selectedSlot.sIdx]) {
      selectedSlot = { pIdx: selectedSlot.pIdx, group: 'strikers', sIdx: 0 };
    }
  }

  function getSelectedSlotObj() {
    clampSelection();
    return state.parties[selectedSlot.pIdx][selectedSlot.group][selectedSlot.sIdx];
  }

  // Schedule crisp canvas render
  function scheduleRender() {
    if (renderPending) return;
    renderPending = true;
    requestAnimationFrame(() => {
      renderPending = false;
      doRender();
    });
  }

  function doRender() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const layout = Renderer.render(canvas, state, { scale: dpr, forExport: false });

    if (autoFit) {
      const availW = Math.max(320, stageScroll.clientWidth - 44);
      zoom = Math.min(1.15, Math.max(0.32, availW / layout.logicalW));
    }

    const dispW = Math.round(layout.logicalW * zoom);
    const dispH = Math.round(layout.logicalH * zoom);
    canvas.style.width = `${dispW}px`;
    canvas.style.height = `${dispH}px`;
    stageViewport.style.width = `${dispW}px`;
    stageViewport.style.height = `${dispH}px`;
    zoomReadout.textContent = `${Math.round(zoom * 100)}%`;

    syncSlotOverlay(layout);
  }

  function syncSlotOverlay(layout) {
    slotOverlay.innerHTML = '';
    const frag = document.createDocumentFragment();

    layout.slotRects.forEach((r) => {
      const slot = state.parties[r.pIdx][r.group][r.sIdx];
      const div = document.createElement('div');
      div.className = 'slot-hitbox';
      const isSelected =
        selectedSlot.pIdx === r.pIdx &&
        selectedSlot.group === r.group &&
        selectedSlot.sIdx === r.sIdx;
      if (isSelected) div.classList.add('is-selected');

      div.style.left = `${(r.x + r.skewPx * 0.45) * zoom}px`;
      div.style.top = `${r.y * zoom}px`;
      div.style.width = `${r.w * zoom}px`;
      div.style.height = `${r.h * zoom}px`;
      div.draggable = true;

      const stu = BA.getStudent(slot.studentId);
      div.title = stu
        ? `${stu.name}（クリックで編集 / ダブルクリックで変更 / ドラッグで入替 / 右クリックで削除）`
        : 'クリックして生徒を追加';

      if (stu) {
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'slot-quick-btn';
        rm.textContent = '✕';
        rm.title = '外す';
        rm.addEventListener('click', (e) => {
          e.stopPropagation();
          state.parties[r.pIdx][r.group][r.sIdx] = BA.createEmptySlot();
          persist();
          scheduleRender();
          renderInspector();
        });
        div.appendChild(rm);
      }

      div.addEventListener('click', () => {
        selectedSlot = { pIdx: r.pIdx, group: r.group, sIdx: r.sIdx };
        if (!stu) {
          openPicker(selectedSlot);
        } else {
          switchTab('student');
          scheduleRender();
          renderInspector();
        }
      });

      div.addEventListener('dblclick', () => {
        selectedSlot = { pIdx: r.pIdx, group: r.group, sIdx: r.sIdx };
        openPicker(selectedSlot);
      });

      div.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (!stu) return;
        state.parties[r.pIdx][r.group][r.sIdx] = BA.createEmptySlot();
        persist();
        scheduleRender();
        renderInspector();
        showToast(`${stu.name} を枠から外しました`);
      });

      // Drag & Drop swap
      div.addEventListener('dragstart', (e) => {
        dragSource = { pIdx: r.pIdx, group: r.group, sIdx: r.sIdx };
        div.classList.add('is-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', JSON.stringify(dragSource));
      });
      div.addEventListener('dragend', () => {
        div.classList.remove('is-dragging');
        dragSource = null;
        slotOverlay.querySelectorAll('.is-drag-over').forEach((el) => el.classList.remove('is-drag-over'));
      });
      div.addEventListener('dragover', (e) => {
        if (!dragSource) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        div.classList.add('is-drag-over');
      });
      div.addEventListener('dragleave', () => {
        div.classList.remove('is-drag-over');
      });
      div.addEventListener('drop', (e) => {
        e.preventDefault();
        div.classList.remove('is-drag-over');
        if (!dragSource) return;
        const src = dragSource;
        const dst = { pIdx: r.pIdx, group: r.group, sIdx: r.sIdx };
        if (src.pIdx === dst.pIdx && src.group === dst.group && src.sIdx === dst.sIdx) return;

        const a = state.parties[src.pIdx][src.group][src.sIdx];
        const b = state.parties[dst.pIdx][dst.group][dst.sIdx];
        state.parties[src.pIdx][src.group][src.sIdx] = b;
        state.parties[dst.pIdx][dst.group][dst.sIdx] = a;
        selectedSlot = dst;
        persist();
        scheduleRender();
        renderInspector();
        showToast('位置を入れ替えました');
      });

      frag.appendChild(div);
    });

    slotOverlay.appendChild(frag);
  }

  // Re-render canvas when remote SchaleDB images finish loading
  Renderer.setOnImageLoaded(() => {
    scheduleRender();
  });

  // Tabs
  function switchTab(tabId) {
    activeTab = tabId;
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const act = btn.dataset.tab === tabId;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-selected', String(act));
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabId}`);
    });
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Render all inspector tabs
  function renderInspector() {
    clampSelection();
    renderStudentTab();
    renderHeaderTab();
    renderDesignTab();
  }

  function renderStudentTab() {
    const party = state.parties[selectedSlot.pIdx];
    const slot = getSelectedSlotObj();
    const stu = BA.getStudent(slot.studentId);
    const groupLabel = selectedSlot.group === 'strikers' ? 'STRIKER' : 'SPECIAL';
    const slotNum = selectedSlot.sIdx + 1;
    const loc = BA.getLoc();

    let slotCardHtml = '';
    if (!stu) {
      slotCardHtml = `
        <div class="card">
          <div class="card-title">
            <span>選択中: ${escapeHtml(party.label)} / ${groupLabel} #${slotNum}</span>
          </div>
          <p style="margin:0;font-size:12px;color:var(--ba-text-muted);">この枠はまだ空です。</p>
          <button id="insp-pick-btn" class="btn btn-primary">＋ 生徒を選択する</button>
        </div>
      `;
    } else {
      const schoolName = loc.school?.[stu.school] || stu.school;
      const roleName = loc.role?.[stu.role] || stu.role;
      const skills = Array.isArray(slot.skills) ? slot.skills : [5, 10, 10, 10];
      const equip = Array.isArray(slot.equip) ? slot.equip : [9, 9, 9];
      const pot = Array.isArray(slot.potential) ? slot.potential : [0, 0, 0];

      const starButtons = [
        ...[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-opt gold ${slot.ue === 0 && slot.star === n ? 'active' : ''}" data-star="${n}" data-ue="0">★${n}</button>`),
        ...[1, 2, 3, 4].map((n) => `<button type="button" class="star-opt blue ${slot.ue === n ? 'active' : ''}" data-star="5" data-ue="${n}">固有${n}</button>`),
      ].join('');

      const startBtns = [0, 1, 2, 3, 4, 5].map((n) => `
        <button type="button" class="pill-btn ${slot.startSkill === n ? 'active' : ''}" data-start="${n}">${n === 0 ? 'なし' : n}</button>
      `).join('');

      slotCardHtml = `
        <div class="card">
          <div class="card-title">
            <span>${escapeHtml(party.label)} / ${groupLabel} #${slotNum}</span>
            <span class="card-title-tag">${escapeHtml(schoolName)}</span>
          </div>

          <div class="selected-student-head">
            <div class="selected-student-thumb">
              <img src="${BA.SCHALE_IMG.collection(stu.id)}" alt="${escapeHtml(stu.name)}" crossorigin="anonymous" />
            </div>
            <div class="selected-student-info">
              <div class="selected-student-name">${escapeHtml(stu.name)}</div>
              <div class="selected-student-badges">
                <span class="mini-badge ${stu.squad === 'Main' ? 'striker' : 'special'}">${stu.squad === 'Main' ? 'STRIKER' : 'SPECIAL'}</span>
                <span class="mini-badge ${stu.bullet}">${BA.ATTR_LABELS[stu.bullet] || stu.bullet}</span>
                <span class="mini-badge ${stu.armor}">${BA.ATTR_LABELS[stu.armor] || stu.armor}</span>
                <span class="mini-badge">${escapeHtml(roleName)}</span>
              </div>
              <div class="pill-row" style="margin-top:2px;">
                <button type="button" id="insp-pick-btn" class="pill-btn">生徒変更</button>
                <button type="button" id="insp-assist-btn" class="pill-btn assist ${slot.assist ? 'active' : ''}">${slot.assist ? '✓ 助っ人中' : '助っ人'}</button>
                <button type="button" id="insp-clear-btn" class="pill-btn" style="color:var(--ba-danger);">外す</button>
              </div>
            </div>
          </div>

          <div class="field">
            <span>★ / 固有武器</span>
            <div class="star-picker">${starButtons}</div>
          </div>

          <div class="form-grid-3">
            <label class="field">
              <span>Lv</span>
              <input id="insp-level" type="number" class="input" min="1" max="100" value="${slot.level ?? 90}" />
            </label>
            <label class="field">
              <span>絆ランク</span>
              <input id="insp-bond" type="number" class="input" min="1" max="100" value="${slot.bond ?? 50}" />
            </label>
            <label class="field">
              <span>愛用品</span>
              <select id="insp-gear" class="select" ${stu.hasGear ? '' : 'disabled'}>
                <option value="0" ${slot.gear === 0 ? 'selected' : ''}>${stu.hasGear ? 'なし' : '未実装'}</option>
                ${stu.hasGear ? `<option value="1" ${slot.gear === 1 ? 'selected' : ''}>T1</option><option value="2" ${slot.gear === 2 ? 'selected' : ''}>T2</option>` : ''}
              </select>
            </label>
          </div>

          <div class="field">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span>スキル (Ex / NS / PS / SS)</span>
              <span class="pill-row">
                <button type="button" class="pill-btn" data-sk-preset="5,10,10,10">MMMM</button>
                <button type="button" class="pill-btn" data-sk-preset="5,7,7,7">M777</button>
              </span>
            </div>
            <div class="form-grid-4">
              <input class="input" data-sk="0" type="number" min="1" max="5" value="${skills[0]}" title="EX (1-5)" />
              <input class="input" data-sk="1" type="number" min="1" max="10" value="${skills[1]}" title="NS (1-10)" />
              <input class="input" data-sk="2" type="number" min="1" max="10" value="${skills[2]}" title="PS (1-10)" />
              <input class="input" data-sk="3" type="number" min="1" max="10" value="${skills[3]}" title="SS (1-10)" />
            </div>
          </div>

          <div class="field">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span>装備 (T1〜T10)</span>
              <span class="pill-row">
                <button type="button" class="pill-btn" data-eq-preset="10,10,10">T10</button>
                <button type="button" class="pill-btn" data-eq-preset="9,9,9">T9</button>
                <button type="button" class="pill-btn" data-eq-preset="8,8,8">T8</button>
              </span>
            </div>
            <div class="form-grid-3">
              <input class="input" data-eq="0" type="number" min="1" max="10" value="${equip[0]}" />
              <input class="input" data-eq="1" type="number" min="1" max="10" value="${equip[1]}" />
              <input class="input" data-eq="2" type="number" min="1" max="10" value="${equip[2]}" />
            </div>
          </div>

          <div class="field">
            <span>能力解放 (HP / 攻撃 / 治癒)</span>
            <div class="form-grid-3">
              <input class="input" data-pot="0" type="number" min="0" max="25" value="${pot[0]}" placeholder="HP" />
              <input class="input" data-pot="1" type="number" min="0" max="25" value="${pot[1]}" placeholder="ATK" />
              <input class="input" data-pot="2" type="number" min="0" max="25" value="${pot[2]}" placeholder="HEAL" />
            </div>
          </div>

          <div class="field">
            <span>開始スキル（初期手札）順番</span>
            <div class="pill-row">${startBtns}</div>
          </div>
        </div>
      `;
    }

    // Party Manager
    const partiesHtml = state.parties.map((p, idx) => `
      <div class="party-item ${idx === selectedSlot.pIdx ? 'active' : ''}" data-party-idx="${idx}">
        <div class="party-item-head">
          <span class="party-item-label">${escapeHtml(p.label || `${idx + 1}部隊`)}</span>
          <div class="party-item-actions">
            <button type="button" data-p-act="up" data-p-idx="${idx}" title="上へ" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" data-p-act="down" data-p-idx="${idx}" title="下へ" ${idx === state.parties.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" data-p-act="dup" data-p-idx="${idx}" title="複製">⧉</button>
            <button type="button" class="del" data-p-act="del" data-p-idx="${idx}" title="削除" ${state.parties.length <= 1 ? 'disabled' : ''}>✕</button>
          </div>
        </div>
        <div class="form-grid-3">
          <input class="input" data-p-field="label" data-p-idx="${idx}" value="${escapeHtml(p.label)}" placeholder="ラベル(例:1凸)" />
          <input class="input" data-p-field="hpLeft" data-p-idx="${idx}" value="${escapeHtml(p.hpLeft)}" placeholder="結果/残HP" />
          <input class="input" data-p-field="time" data-p-idx="${idx}" value="${escapeHtml(p.time)}" placeholder="02:14.333" />
        </div>
        <input class="input" data-p-field="memo" data-p-idx="${idx}" value="${escapeHtml(p.memo)}" placeholder="部隊メモ（例：前半CC・助っ人軸）" />
      </div>
    `).join('');

    tabStudentEl.innerHTML = `
      ${slotCardHtml}
      <div class="card">
        <div class="card-title">
          <span>部隊管理（${state.parties.length}部隊）</span>
          <button type="button" id="insp-add-party" class="btn btn-sm btn-accent">＋ 追加</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">${partiesHtml}</div>
      </div>
    `;

    // Wire events
    tabStudentEl.querySelector('#insp-pick-btn')?.addEventListener('click', () => openPicker(selectedSlot));
    tabStudentEl.querySelector('#insp-clear-btn')?.addEventListener('click', () => {
      state.parties[selectedSlot.pIdx][selectedSlot.group][selectedSlot.sIdx] = BA.createEmptySlot();
      persist();
      scheduleRender();
      renderInspector();
    });
    tabStudentEl.querySelector('#insp-assist-btn')?.addEventListener('click', () => {
      slot.assist = !slot.assist;
      persist();
      scheduleRender();
      renderStudentTab();
    });
    tabStudentEl.querySelectorAll('[data-star]').forEach((btn) => {
      btn.addEventListener('click', () => {
        slot.star = Number(btn.dataset.star);
        slot.ue = Number(btn.dataset.ue);
        persist();
        scheduleRender();
        renderStudentTab();
      });
    });
    tabStudentEl.querySelector('#insp-level')?.addEventListener('input', (e) => {
      slot.level = Math.max(1, Math.min(100, Number(e.target.value) || 1));
      persist();
      scheduleRender();
    });
    tabStudentEl.querySelector('#insp-bond')?.addEventListener('input', (e) => {
      slot.bond = Math.max(1, Math.min(100, Number(e.target.value) || 1));
      persist();
      scheduleRender();
    });
    tabStudentEl.querySelector('#insp-gear')?.addEventListener('change', (e) => {
      slot.gear = Number(e.target.value) || 0;
      persist();
      scheduleRender();
    });
    tabStudentEl.querySelectorAll('[data-sk]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const i = Number(e.target.dataset.sk);
        const max = i === 0 ? 5 : 10;
        if (!Array.isArray(slot.skills)) slot.skills = [5, 10, 10, 10];
        slot.skills[i] = Math.max(1, Math.min(max, Number(e.target.value) || 1));
        persist();
        scheduleRender();
      });
    });
    tabStudentEl.querySelectorAll('[data-sk-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        slot.skills = btn.dataset.skPreset.split(',').map(Number);
        persist();
        scheduleRender();
        renderStudentTab();
      });
    });
    tabStudentEl.querySelectorAll('[data-eq]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const i = Number(e.target.dataset.eq);
        if (!Array.isArray(slot.equip)) slot.equip = [9, 9, 9];
        slot.equip[i] = Math.max(1, Math.min(10, Number(e.target.value) || 1));
        persist();
        scheduleRender();
      });
    });
    tabStudentEl.querySelectorAll('[data-eq-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        slot.equip = btn.dataset.eqPreset.split(',').map(Number);
        persist();
        scheduleRender();
        renderStudentTab();
      });
    });
    tabStudentEl.querySelectorAll('[data-pot]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const i = Number(e.target.dataset.pot);
        if (!Array.isArray(slot.potential)) slot.potential = [0, 0, 0];
        slot.potential[i] = Math.max(0, Math.min(25, Number(e.target.value) || 0));
        persist();
        scheduleRender();
      });
    });
    tabStudentEl.querySelectorAll('[data-start]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const n = Number(btn.dataset.start);
        // Clear duplicate start order inside same party if assigning non-zero
        if (n > 0) {
          ['strikers', 'specials'].forEach((g) => {
            party[g].forEach((s) => {
              if (s.startSkill === n) s.startSkill = 0;
            });
          });
        }
        slot.startSkill = n;
        persist();
        scheduleRender();
        renderStudentTab();
      });
    });

    // Party manager listeners
    tabStudentEl.querySelector('#insp-add-party')?.addEventListener('click', addParty);
    tabStudentEl.querySelectorAll('[data-party-idx]').forEach((item) => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('input, button')) return;
        selectedSlot = { pIdx: Number(item.dataset.partyIdx), group: 'strikers', sIdx: 0 };
        scheduleRender();
        renderStudentTab();
      });
    });
    tabStudentEl.querySelectorAll('[data-p-field]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const idx = Number(e.target.dataset.pIdx);
        const f = e.target.dataset.pField;
        state.parties[idx][f] = e.target.value;
        persist();
        scheduleRender();
      });
    });
    tabStudentEl.querySelectorAll('[data-p-act]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.pIdx);
        const act = btn.dataset.pAct;
        if (act === 'up' && idx > 0) {
          const [m] = state.parties.splice(idx, 1);
          state.parties.splice(idx - 1, 0, m);
          selectedSlot.pIdx = idx - 1;
        } else if (act === 'down' && idx < state.parties.length - 1) {
          const [m] = state.parties.splice(idx, 1);
          state.parties.splice(idx + 1, 0, m);
          selectedSlot.pIdx = idx + 1;
        } else if (act === 'dup' && state.parties.length < 6) {
          const copy = BA.deepClone(state.parties[idx]);
          copy.id = 'p_' + Math.random().toString(36).slice(2, 9);
          copy.label = `${state.parties.length + 1}凸`;
          state.parties.splice(idx + 1, 0, copy);
          selectedSlot.pIdx = idx + 1;
        } else if (act === 'del' && state.parties.length > 1) {
          state.parties.splice(idx, 1);
          selectedSlot.pIdx = Math.max(0, Math.min(idx, state.parties.length - 1));
        }
        persist();
        scheduleRender();
        renderStudentTab();
      });
    });
  }

  function renderHeaderTab() {
    const h = state.header;
    const opts = state.options;
    const raids = BA.getRaids();
    const curRaid = BA.getRaid(h.raidKey);
    const isRaid = h.mode === 'total_assault' || h.mode === 'grand_assault' || h.mode === 'multifloor';

    const modeOpts = Object.entries(BA.MODE_LABELS).map(([k, v]) =>
      `<option value="${k}" ${h.mode === k ? 'selected' : ''}>${v}</option>`
    ).join('');

    const raidOpts = raids.map((r) => {
      const key = `${r.devName}:${r.id}`;
      const prefix = r.category === 'multifloor' ? '[制約] ' : '';
      return `<option value="${key}" ${h.raidKey === key ? 'selected' : ''}>${prefix}${escapeHtml(r.name)}</option>`;
    }).join('');

    const diffOpts = BA.DIFFICULTIES.map((d) =>
      `<option value="${d.id}" ${h.difficulty === d.id ? 'selected' : ''}>${d.label}</option>`
    ).join('');

    tabHeaderEl.innerHTML = `
      <div class="card">
        <div class="card-title"><span>コンテンツ設定</span></div>
        <label class="field">
          <span>モード</span>
          <select id="hdr-mode" class="select">${modeOpts}</select>
        </label>

        ${isRaid ? `
          <label class="field">
            <span>ボス選択</span>
            <div class="boss-select-preview">
              ${curRaid ? `<img class="boss-thumb" src="${BA.SCHALE_IMG.raidLobby(curRaid.devName)}" alt="" crossorigin="anonymous" />` : ''}
              <select id="hdr-raid" class="select">${raidOpts}</select>
            </div>
          </label>
          <div class="form-grid-3">
            <label class="field">
              <span>地形</span>
              <select id="hdr-terrain" class="select">
                <option value="Outdoor" ${h.terrain === 'Outdoor' ? 'selected' : ''}>屋外</option>
                <option value="Street" ${h.terrain === 'Street' ? 'selected' : ''}>市街地</option>
                <option value="Indoor" ${h.terrain === 'Indoor' ? 'selected' : ''}>屋内</option>
              </select>
            </label>
            <label class="field">
              <span>防御タイプ</span>
              <select id="hdr-armor" class="select">
                <option value="LightArmor" ${h.armor === 'LightArmor' ? 'selected' : ''}>軽装備</option>
                <option value="HeavyArmor" ${h.armor === 'HeavyArmor' ? 'selected' : ''}>重装甲</option>
                <option value="Unarmed" ${h.armor === 'Unarmed' ? 'selected' : ''}>特殊装甲</option>
                <option value="ElasticArmor" ${h.armor === 'ElasticArmor' ? 'selected' : ''}>弾力装甲</option>
                <option value="CompositeArmor" ${h.armor === 'CompositeArmor' ? 'selected' : ''}>複合装甲</option>
              </select>
            </label>
            ${h.mode === 'multifloor' ? `
              <label class="field">
                <span>段階</span>
                <input id="hdr-floor" class="input" value="${escapeHtml(h.floorLabel)}" placeholder="100段階" />
              </label>
            ` : `
              <label class="field">
                <span>難易度</span>
                <select id="hdr-diff" class="select">${diffOpts}</select>
              </label>
            `}
          </div>
        ` : `
          <label class="field">
            <span>見出しタイトル</span>
            <input id="hdr-title" class="input" value="${escapeHtml(h.customTitle)}" placeholder="例：合同火力演習 突破編成" />
          </label>
        `}

        <label class="field">
          <span>サブタイトル / メモ</span>
          <input id="hdr-subtitle" class="input" value="${escapeHtml(h.subtitle)}" placeholder="例：屋外・重装甲 / 1凸クリア編成" />
        </label>
      </div>

      <div class="card">
        <div class="card-title"><span>ランキング・先生情報</span></div>
        <div class="form-grid-2">
          <label class="field">
            <span>順位</span>
            <input id="hdr-rank" class="input" value="${escapeHtml(h.rank)}" placeholder="1位" />
          </label>
          <label class="field">
            <span>スコア</span>
            <input id="hdr-score" class="input" value="${escapeHtml(h.score)}" placeholder="40,051,200" />
          </label>
          <label class="field">
            <span>クリアタイム</span>
            <input id="hdr-time" class="input" value="${escapeHtml(h.time)}" placeholder="02:14.333" />
          </label>
          <label class="field">
            <span>先生Lv</span>
            <input id="hdr-plv" class="input" value="${escapeHtml(h.playerLevel)}" placeholder="90" />
          </label>
        </div>
        <label class="field">
          <span>先生名 / サークル名</span>
          <input id="hdr-pname" class="input" value="${escapeHtml(h.playerName)}" placeholder="センセイ" />
        </label>
        <label class="field">
          <span>フッター文字</span>
          <input id="hdr-footer" class="input" value="${escapeHtml(h.footerText)}" placeholder="ブルーアーカイブ 編成シミュレーター" />
        </label>

        <div class="toggle-grid" style="margin-top:4px;">
          <label class="toggle-row"><span>順位を表示</span><input type="checkbox" data-opt="showHeaderRank" ${opts.showHeaderRank ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>スコアを表示</span><input type="checkbox" data-opt="showHeaderScore" ${opts.showHeaderScore ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>タイムを表示</span><input type="checkbox" data-opt="showHeaderTime" ${opts.showHeaderTime ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>先生情報を表示</span><input type="checkbox" data-opt="showHeaderPlayer" ${opts.showHeaderPlayer ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>ボス背景を表示</span><input type="checkbox" data-opt="showBossArt" ${opts.showBossArt ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>フッターを表示</span><input type="checkbox" data-opt="showFooter" ${opts.showFooter ? 'checked' : ''} /></label>
        </div>
      </div>
    `;

    tabHeaderEl.querySelector('#hdr-mode')?.addEventListener('change', (e) => {
      h.mode = e.target.value;
      if (h.mode === 'multifloor' && !state.multiFloor) {
        toggleMultiFloorMode(true);
      }
      persist();
      scheduleRender();
      renderHeaderTab();
    });
    tabHeaderEl.querySelector('#hdr-raid')?.addEventListener('change', (e) => {
      h.raidKey = e.target.value;
      const r = BA.getRaid(h.raidKey);
      if (r) {
        if (r.terrain?.[0]) h.terrain = r.terrain[0];
        if (r.armor) h.armor = r.armor;
      }
      persist();
      scheduleRender();
      renderHeaderTab();
    });
    const bindInput = (sel, key) => {
      tabHeaderEl.querySelector(sel)?.addEventListener('input', (e) => {
        h[key] = e.target.value;
        persist();
        scheduleRender();
      });
    };
    bindInput('#hdr-terrain', 'terrain');
    bindInput('#hdr-armor', 'armor');
    bindInput('#hdr-diff', 'difficulty');
    bindInput('#hdr-floor', 'floorLabel');
    bindInput('#hdr-title', 'customTitle');
    bindInput('#hdr-subtitle', 'subtitle');
    bindInput('#hdr-rank', 'rank');
    bindInput('#hdr-score', 'score');
    bindInput('#hdr-time', 'time');
    bindInput('#hdr-plv', 'playerLevel');
    bindInput('#hdr-pname', 'playerName');
    bindInput('#hdr-footer', 'footerText');

    tabHeaderEl.querySelectorAll('[data-opt]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        state.options[e.target.dataset.opt] = e.target.checked;
        persist();
        scheduleRender();
      });
    });
  }

  function renderDesignTab() {
    const o = state.options;
    const themes = [
      { id: 'dark-ba', name: 'ダークブルー（ランキング風）' },
      { id: 'light-ba', name: 'ライトシアン（編成画面風）' },
      { id: 'black-x', name: 'ブラック（SNS投稿向け）' },
      { id: 'transparent', name: '透過背景PNG' },
    ];

    tabDesignEl.innerHTML = `
      <div class="card">
        <div class="card-title"><span>テーマ</span></div>
        <div class="theme-grid">
          ${themes.map((t) => `
            <button type="button" class="theme-card ${o.theme === t.id ? 'active' : ''}" data-theme="${t.id}">
              <div class="theme-swatch ${t.id}"></div>
              <span class="theme-name">${t.name}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-title"><span>カード表示項目</span></div>
        <label class="field">
          <span>固有武器の表示スタイル</span>
          <select id="opt-ue-style" class="select">
            <option value="both" ${o.ueStyle === 'both' ? 'selected' : ''}>青★ ＋ 固X（おすすめ）</option>
            <option value="star" ${o.ueStyle === 'star' ? 'selected' : ''}>青★アイコンのみ</option>
            <option value="text" ${o.ueStyle === 'text' ? 'selected' : ''}>「固有1〜4」テキストバッジ</option>
          </select>
        </label>
        <div class="toggle-grid">
          <label class="toggle-row"><span>生徒名</span><input type="checkbox" data-opt="showName" ${o.showName ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>レベル</span><input type="checkbox" data-opt="showLevel" ${o.showLevel ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>★ / 固有</span><input type="checkbox" data-opt="showStar" ${o.showStar ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>スキル (MMMM)</span><input type="checkbox" data-opt="showSkills" ${o.showSkills ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>装備 (T9/9/9)</span><input type="checkbox" data-opt="showEquip" ${o.showEquip ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>絆ランク</span><input type="checkbox" data-opt="showBond" ${o.showBond ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>愛用品バッジ</span><input type="checkbox" data-opt="showGear" ${o.showGear ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>能力解放バー</span><input type="checkbox" data-opt="showPotential" ${o.showPotential ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>開始スキル枠</span><input type="checkbox" data-opt="showStartSkillBox" ${o.showStartSkillBox ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>攻撃属性バー</span><input type="checkbox" data-opt="showAttrStripe" ${o.showAttrStripe ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>役割バッジ</span><input type="checkbox" data-opt="showRoleBadge" ${o.showRoleBadge ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>部隊メモ</span><input type="checkbox" data-opt="showPartyMemo" ${o.showPartyMemo ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>空き枠も描画</span><input type="checkbox" data-opt="showEmptySlots" ${o.showEmptySlots ? 'checked' : ''} /></label>
        </div>
      </div>

      <div class="card">
        <div class="card-title"><span>PNG出力設定</span></div>
        <div class="form-grid-2">
          <label class="field">
            <span>解像度スケール</span>
            <select id="opt-scale" class="select">
              <option value="1" ${o.exportScale === 1 ? 'selected' : ''}>1x（標準）</option>
              <option value="2" ${o.exportScale === 2 ? 'selected' : ''}>2x（高画質・推奨）</option>
              <option value="3" ${o.exportScale === 3 ? 'selected' : ''}>3x（超高画質）</option>
            </select>
          </label>
          <label class="field">
            <span>ファイル名</span>
            <input id="opt-filename" class="input" value="${escapeHtml(o.fileName)}" placeholder="ba_formation" />
          </label>
        </div>
        <div class="form-grid-2" style="margin-top:4px;">
          <button type="button" id="design-copy-btn" class="btn btn-secondary" style="border-color:var(--ba-border);">📋 画像をコピー</button>
          <button type="button" id="design-save-btn" class="btn btn-primary">⬇ PNG保存</button>
        </div>
      </div>
    `;

    tabDesignEl.querySelectorAll('[data-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.options.theme = btn.dataset.theme;
        persist();
        scheduleRender();
        renderDesignTab();
      });
    });
    tabDesignEl.querySelector('#opt-ue-style')?.addEventListener('change', (e) => {
      state.options.ueStyle = e.target.value;
      persist();
      scheduleRender();
    });
    tabDesignEl.querySelector('#opt-scale')?.addEventListener('change', (e) => {
      state.options.exportScale = Number(e.target.value) || 2;
      persist();
    });
    tabDesignEl.querySelector('#opt-filename')?.addEventListener('input', (e) => {
      state.options.fileName = e.target.value;
      persist();
    });
    tabDesignEl.querySelectorAll('[data-opt]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        state.options[e.target.dataset.opt] = e.target.checked;
        persist();
        scheduleRender();
      });
    });
    tabDesignEl.querySelector('#design-copy-btn')?.addEventListener('click', handleCopyImage);
    tabDesignEl.querySelector('#design-save-btn')?.addEventListener('click', handleDownloadImage);
  }

  // Party Actions
  function addParty() {
    if (state.parties.length >= 6) {
      showToast('部隊は最大6部隊まで追加できます', 'error');
      return;
    }
    const nextNum = state.parties.length + 1;
    state.parties.push(BA.createParty(`${nextNum}凸`, !!state.multiFloor));
    selectedSlot = { pIdx: state.parties.length - 1, group: 'strikers', sIdx: 0 };
    persist();
    scheduleRender();
    renderStudentTab();
    showToast(`${nextNum}凸目の部隊を追加しました`);
  }

  function toggleMultiFloorMode(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !state.multiFloor;
    state.multiFloor = next;
    const sLen = next ? 6 : 4;
    const pLen = next ? 4 : 2;
    state.parties.forEach((p) => {
      while (p.strikers.length < sLen) p.strikers.push(BA.createEmptySlot());
      while (p.specials.length < pLen) p.specials.push(BA.createEmptySlot());
      if (p.strikers.length > sLen) p.strikers.length = sLen;
      if (p.specials.length > pLen) p.specials.length = pLen;
    });
    clampSelection();
    persist();
    scheduleRender();
    renderInspector();
    showToast(next ? '10人編成（STRIKER 6 + SPECIAL 4）に切り替えました' : '通常編成（STRIKER 4 + SPECIAL 2）に切り替えました');
  }

  // Student Picker Modal
  function initPickerFilters() {
    const makeChips = (containerId, key, items, addClass = false) => {
      const box = document.getElementById(containerId);
      box.innerHTML = items.map(([val, label]) =>
        `<button type="button" class="filter-chip ${addClass && val !== 'all' ? val : ''} ${pickerFilters[key] === val ? 'active' : ''}" data-fkey="${key}" data-fval="${val}">${label}</button>`
      ).join('');
      box.querySelectorAll('.filter-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          pickerFilters[key] = btn.dataset.fval;
          updateFilterChipActive();
          renderPickerGrid();
        });
      });
    };

    makeChips('filter-squad', 'squad', [['all', 'すべて'], ['Main', 'STRIKER'], ['Support', 'SPECIAL']]);
    makeChips('filter-bullet', 'bullet', [['all', 'すべて'], ['Explosion', '爆発'], ['Pierce', '貫通'], ['Mystic', '神秘'], ['Sonic', '振動']], true);
    makeChips('filter-armor', 'armor', [['all', 'すべて'], ['LightArmor', '軽装備'], ['HeavyArmor', '重装甲'], ['Unarmed', '特殊装甲'], ['ElasticArmor', '弾力装甲'], ['CompositeArmor', '複合装甲']], true);
    makeChips('filter-role', 'role', [['all', 'すべて'], ['Tanker', 'タンク'], ['DamageDealer', 'アタッカー'], ['Healer', 'ヒーラー'], ['Supporter', 'サポーター'], ['Vehicle', 'T.S']]);
    makeChips('filter-pos', 'pos', [['all', 'すべて'], ['Front', 'FRONT'], ['Middle', 'MIDDLE'], ['Back', 'BACK']]);

    // Schools
    const locSchools = BA.getLoc().school || {};
    const schoolsInData = [...new Set(BA.getStudents().map((s) => s.school))];
    const schoolBox = document.getElementById('filter-school');
    schoolBox.innerHTML = `
      <button type="button" class="school-chip active" data-fkey="school" data-fval="all">すべて</button>
      ${schoolsInData.map((sc) => `
        <button type="button" class="school-chip" data-fkey="school" data-fval="${sc}">
          <img src="${BA.SCHALE_IMG.school(sc)}" alt="" onerror="this.style.display='none'" />
          <span>${escapeHtml(locSchools[sc] || sc)}</span>
        </button>
      `).join('')}
    `;
    schoolBox.querySelectorAll('.school-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        pickerFilters.school = btn.dataset.fval;
        updateFilterChipActive();
        renderPickerGrid();
      });
    });
  }

  function updateFilterChipActive() {
    document.querySelectorAll('[data-fkey]').forEach((btn) => {
      btn.classList.toggle('active', pickerFilters[btn.dataset.fkey] === btn.dataset.fval);
    });
  }

  function openPicker(target) {
    pickerTarget = { ...target };
    const party = state.parties[target.pIdx];
    const slot = party[target.group][target.sIdx];
    const squadExpected = target.group === 'strikers' ? 'Main' : 'Support';
    pickerSubtitle.textContent = `${party.label || `${target.pIdx + 1}部隊`} / ${target.group === 'strikers' ? 'STRIKER' : 'SPECIAL'} 枠 #${target.sIdx + 1}`;
    btnPickerRemove.classList.toggle('hidden', !slot.studentId);

    pickerFilters.squad = squadExpected;
    pickerFilters.search = '';
    pickerSearch.value = '';
    updateFilterChipActive();
    renderPickerGrid();
    pickerModal.classList.remove('hidden');
    setTimeout(() => pickerSearch.focus(), 40);
  }

  function closePicker() {
    pickerModal.classList.add('hidden');
    pickerTarget = null;
  }

  function renderPickerGrid() {
    const q = BA.normalizeJp(pickerFilters.search);
    const usedMap = BA.getUsedStudentOccurrences(state);
    const locSchools = BA.getLoc().school || {};

    let list = BA.getStudents().filter((s) => {
      if (pickerFilters.squad !== 'all' && s.squad !== pickerFilters.squad) return false;
      if (pickerFilters.bullet !== 'all' && s.bullet !== pickerFilters.bullet) return false;
      if (pickerFilters.armor !== 'all' && s.armor !== pickerFilters.armor) return false;
      if (pickerFilters.role !== 'all' && s.role !== pickerFilters.role) return false;
      if (pickerFilters.pos !== 'all' && s.pos !== pickerFilters.pos) return false;
      if (pickerFilters.school !== 'all' && s.school !== pickerFilters.school) return false;
      if (q) {
        const hay = BA.normalizeJp([
          s.name, s.family, s.familyRuby, s.personal, s.personalRuby,
          locSchools[s.school] || '', s.school, s.exName, ...(s.tags || []),
        ].join(' '));
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (pickerFilters.sort === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'ja'));
    } else if (pickerFilters.sort === 'star') {
      list = [...list].sort((a, b) => b.star - a.star || a.order - b.order);
    } else if (pickerFilters.sort === 'range') {
      list = [...list].sort((a, b) => b.range - a.range || a.order - b.order);
    }

    pickerCount.textContent = `${list.length} 人`;

    if (list.length === 0) {
      pickerGrid.innerHTML = `<div class="empty-hint" style="grid-column:1/-1;">条件に一致する生徒が見つかりませんでした。</div>`;
      return;
    }

    pickerGrid.innerHTML = list.map((s) => {
      const used = usedMap.has(s.id);
      return `
        <button type="button" class="stu-card ${used ? 'is-used' : ''}" data-stu-id="${s.id}" title="${escapeHtml(s.name)} (${BA.ATTR_LABELS[s.bullet] || ''} / ${BA.ATTR_LABELS[s.armor] || ''})">
          <div class="stu-card-img-wrap">
            <img loading="lazy" src="${BA.SCHALE_IMG.collection(s.id)}" alt="${escapeHtml(s.name)}" crossorigin="anonymous" onerror="this.src='${BA.SCHALE_IMG.icon(s.id)}'" />
            <span class="stu-card-squad ${s.squad}">${s.squad === 'Main' ? 'STRIKER' : 'SPECIAL'}</span>
            ${used ? '<span class="stu-card-used">使用中</span>' : ''}
            <span class="stu-card-armor ${s.armor}" title="${BA.ATTR_LABELS[s.armor] || ''}"></span>
            <span class="stu-card-stripe ${s.bullet}"></span>
          </div>
          <div class="stu-card-name">${escapeHtml(s.name)}</div>
        </button>
      `;
    }).join('');

    pickerGrid.querySelectorAll('.stu-card').forEach((card) => {
      card.addEventListener('click', () => {
        if (!pickerTarget) return;
        const id = Number(card.dataset.stuId);
        const stu = BA.getStudent(id);
        const slot = state.parties[pickerTarget.pIdx][pickerTarget.group][pickerTarget.sIdx];
        const prevEmpty = !slot.studentId;
        slot.studentId = id;
        if (prevEmpty) {
          slot.level = 90;
          slot.star = 5;
          slot.ue = 3;
          slot.skills = [5, 10, 10, 10];
          slot.equip = [9, 9, 9];
          slot.bond = 50;
        }
        slot.gear = stu?.hasGear ? (slot.gear || 2) : 0;
        selectedSlot = { ...pickerTarget };
        closePicker();
        persist();
        scheduleRender();
        renderInspector();
        switchTab('student');
      });
    });
  }

  pickerSearch.addEventListener('input', (e) => {
    pickerFilters.search = e.target.value;
    renderPickerGrid();
  });
  pickerSort.addEventListener('change', (e) => {
    pickerFilters.sort = e.target.value;
    renderPickerGrid();
  });
  document.getElementById('btn-picker-reset').addEventListener('click', () => {
    pickerFilters.search = '';
    pickerFilters.squad = 'all';
    pickerFilters.bullet = 'all';
    pickerFilters.armor = 'all';
    pickerFilters.role = 'all';
    pickerFilters.pos = 'all';
    pickerFilters.school = 'all';
    pickerSearch.value = '';
    updateFilterChipActive();
    renderPickerGrid();
  });
  btnPickerRemove.addEventListener('click', () => {
    if (!pickerTarget) return;
    state.parties[pickerTarget.pIdx][pickerTarget.group][pickerTarget.sIdx] = BA.createEmptySlot();
    closePicker();
    persist();
    scheduleRender();
    renderInspector();
  });
  document.getElementById('btn-picker-close').addEventListener('click', closePicker);
  pickerModal.addEventListener('click', (e) => {
    if (e.target === pickerModal) closePicker();
  });

  // Templates & Saved Formations Modal
  function openTemplatesModal() {
    renderTemplatesModal();
    templatesModal.classList.remove('hidden');
  }
  function closeTemplatesModal() {
    templatesModal.classList.add('hidden');
  }
  function renderTemplatesModal() {
    const presetList = document.getElementById('preset-list');
    presetList.innerHTML = BA.PRESETS.map((p) => `
      <div class="tpl-item">
        <div class="tpl-item-info">
          <div class="tpl-item-title">${escapeHtml(p.title)}</div>
          <div class="tpl-item-meta">${escapeHtml(p.meta)}</div>
        </div>
        <div class="tpl-item-actions">
          <button type="button" class="btn btn-sm btn-primary" data-load-preset="${p.id}">読み込む</button>
        </div>
      </div>
    `).join('');
    presetList.querySelectorAll('[data-load-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = BA.PRESETS.find((x) => x.id === btn.dataset.loadPreset);
        if (!preset) return;
        state = preset.build();
        selectedSlot = { pIdx: 0, group: 'strikers', sIdx: 0 };
        persist();
        scheduleRender();
        renderInspector();
        closeTemplatesModal();
        showToast(`「${preset.title}」を読み込みました`, 'success');
      });
    });

    const saved = BA.loadSavedList();
    const savedList = document.getElementById('saved-list');
    if (saved.length === 0) {
      savedList.innerHTML = `<div class="empty-hint">まだ保存された編成はありません。上のフォームから保存できます。</div>`;
    } else {
      savedList.innerHTML = saved.map((item, idx) => `
        <div class="tpl-item">
          <div class="tpl-item-info">
            <div class="tpl-item-title">${escapeHtml(item.name)}</div>
            <div class="tpl-item-meta">${escapeHtml(item.savedAt)} / ${item.data.parties.length}部隊</div>
          </div>
          <div class="tpl-item-actions">
            <button type="button" class="btn btn-sm btn-primary" data-load-saved="${idx}">読込</button>
            <button type="button" class="btn btn-sm btn-danger-ghost" data-del-saved="${idx}">削除</button>
          </div>
        </div>
      `).join('');
      savedList.querySelectorAll('[data-load-saved]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = saved[Number(btn.dataset.loadSaved)];
          if (!item) return;
          state = BA.deepClone(item.data);
          state.options = { ...BA.createDefaultOptions(), ...state.options };
          state.header = { ...BA.createDefaultHeader(), ...state.header };
          selectedSlot = { pIdx: 0, group: 'strikers', sIdx: 0 };
          persist();
          scheduleRender();
          renderInspector();
          closeTemplatesModal();
          showToast(`「${item.name}」を読み込みました`, 'success');
        });
      });
      savedList.querySelectorAll('[data-del-saved]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.delSaved);
          saved.splice(idx, 1);
          BA.saveSavedList(saved);
          renderTemplatesModal();
          showToast('保存済み編成を削除しました');
        });
      });
    }
  }

  document.getElementById('btn-save-formation').addEventListener('click', () => {
    const inp = document.getElementById('save-name-input');
    const raid = BA.getRaid(state.header.raidKey);
    const name = inp.value.trim() || `${raid?.name || '編成'} ${state.header.difficulty} (${state.parties.length}部隊)`;
    const saved = BA.loadSavedList();
    saved.unshift({
      name,
      savedAt: new Date().toLocaleString('ja-JP'),
      data: BA.deepClone(state),
    });
    BA.saveSavedList(saved.slice(0, 30));
    inp.value = '';
    renderTemplatesModal();
    showToast(`「${name}」を保存しました`, 'success');
  });

  document.getElementById('btn-export-json').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.options.fileName || 'ba_formation'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSONファイルをダウンロードしました');
  });

  document.getElementById('input-import-json').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.parties) || !parsed.header) throw new Error('形式が不正です');
        state = parsed;
        state.options = { ...BA.createDefaultOptions(), ...state.options };
        state.header = { ...BA.createDefaultHeader(), ...state.header };
        selectedSlot = { pIdx: 0, group: 'strikers', sIdx: 0 };
        persist();
        scheduleRender();
        renderInspector();
        closeTemplatesModal();
        showToast('JSONから編成を読み込みました', 'success');
      } catch (err) {
        showToast(`読込失敗: ${err.message}`, 'error');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  document.getElementById('btn-templates').addEventListener('click', openTemplatesModal);
  document.getElementById('btn-templates-close').addEventListener('click', closeTemplatesModal);
  templatesModal.addEventListener('click', (e) => {
    if (e.target === templatesModal) closeTemplatesModal();
  });

  // Batch Modal
  function applyBatch(allParties) {
    const level = Math.max(1, Math.min(100, Number(document.getElementById('batch-level').value) || 90));
    const starVal = document.getElementById('batch-star').value;
    const skills = document.getElementById('batch-skills').value.split(',').map(Number);
    const equip = document.getElementById('batch-equip').value.split(',').map(Number);
    const star = starVal.startsWith('ue') ? 5 : Number(starVal);
    const ue = starVal.startsWith('ue') ? Number(starVal.slice(2)) : 0;

    const targetParties = allParties ? state.parties : [state.parties[selectedSlot.pIdx]];
    let count = 0;
    targetParties.forEach((p) => {
      ['strikers', 'specials'].forEach((g) => {
        p[g].forEach((slot) => {
          if (!slot.studentId) return;
          slot.level = level;
          slot.star = star;
          slot.ue = ue;
          slot.skills = [...skills];
          slot.equip = [...equip];
          count++;
        });
      });
    });
    batchModal.classList.add('hidden');
    persist();
    scheduleRender();
    renderInspector();
    showToast(`${count}人の育成値を一括適用しました`, 'success');
  }

  document.getElementById('btn-batch-max').addEventListener('click', () => batchModal.classList.remove('hidden'));
  document.getElementById('btn-batch-close').addEventListener('click', () => batchModal.classList.add('hidden'));
  batchModal.addEventListener('click', (e) => {
    if (e.target === batchModal) batchModal.classList.add('hidden');
  });
  document.getElementById('btn-batch-apply-party').addEventListener('click', () => applyBatch(false));
  document.getElementById('btn-batch-apply-all').addEventListener('click', () => applyBatch(true));

  // Export PNG & Clipboard Copy
  async function handleDownloadImage() {
    try {
      const scale = state.options.exportScale || 2;
      showToast('高画質PNG画像を生成中...');
      const blob = await Renderer.exportToBlob(state, scale);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cleanName = (state.options.fileName || 'ba_formation').replace(/[\\/:*?"<>|]/g, '_');
      a.download = `${cleanName}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`PNG画像を保存しました（${scale}x）`, 'success');
    } catch (err) {
      showToast(`画像保存エラー: ${err.message}`, 'error');
    }
  }

  async function handleCopyImage() {
    try {
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        showToast('このブラウザ環境ではクリップボードコピー非対応です。PNG保存をご利用ください。', 'error');
        return;
      }
      const scale = state.options.exportScale || 2;
      const blob = await Renderer.exportToBlob(state, scale);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('画像をクリップボードにコピーしました！', 'success');
    } catch (err) {
      showToast(`コピー失敗: ${err.message}`, 'error');
    }
  }

  document.getElementById('btn-download').addEventListener('click', handleDownloadImage);
  document.getElementById('btn-copy').addEventListener('click', handleCopyImage);

  // Sync from SchaleDB
  document.getElementById('btn-sync').addEventListener('click', async () => {
    const label = document.getElementById('sync-label');
    label.textContent = '更新中...';
    try {
      const count = await BA.syncFromSchaleDB();
      updateDataCount();
      initPickerFilters();
      scheduleRender();
      renderInspector();
      showToast(`SchaleDBから最新データ（${count}名）を取得しました！`, 'success');
    } catch (err) {
      showToast(`データ更新に失敗しました（${err.message}）`, 'error');
    } finally {
      label.textContent = 'データ更新';
    }
  });

  // Bottom bar quick buttons
  document.getElementById('btn-add-party').addEventListener('click', addParty);
  document.getElementById('btn-toggle-multifloor').addEventListener('click', () => toggleMultiFloorMode());
  document.getElementById('btn-clear-all').addEventListener('click', () => {
    if (!confirm('現在の編成スロットをすべてクリアしますか？')) return;
    state.parties.forEach((p) => {
      p.strikers = p.strikers.map(() => BA.createEmptySlot());
      p.specials = p.specials.map(() => BA.createEmptySlot());
    });
    persist();
    scheduleRender();
    renderInspector();
    showToast('すべての枠をクリアしました');
  });

  // Zoom Controls
  document.getElementById('btn-zoom-in').addEventListener('click', () => {
    autoFit = false;
    zoom = Math.min(2, zoom + 0.12);
    doRender();
  });
  document.getElementById('btn-zoom-out').addEventListener('click', () => {
    autoFit = false;
    zoom = Math.max(0.3, zoom - 0.12);
    doRender();
  });
  document.getElementById('btn-zoom-fit').addEventListener('click', () => {
    autoFit = true;
    doRender();
  });

  window.addEventListener('resize', () => {
    if (autoFit) scheduleRender();
  });

  // Escape closes modals
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closePicker();
      closeTemplatesModal();
      batchModal.classList.add('hidden');
    }
  });

  // Boot
  updateDataCount();
  initPickerFilters();
  renderInspector();
  doRender();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => scheduleRender());
  }
})();

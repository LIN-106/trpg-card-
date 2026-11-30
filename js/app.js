// 异界人物工坊 · 核心应用逻辑
(function () {
  const STORAGE_KEY = 'aether_atelier_roster_v1';
  const THEME_KEY = 'aether_atelier_theme_v1';
  const GUIDE_SEEN_KEY = 'aether_atelier_guide_seen_v1';
  const DATA = window.ATELIER_DATA;
  const EXPORT = window.ATELIER_EXPORT;

  const state = {
    roster: [],
    activeId: null,
    activeAppearanceKey: 'race',
    activePersonaKey: 'personality',
    appearanceSearch: '',
    personaSearch: ''
  };

  function uid() {
    return 'char_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function createEmptyCharacter() {
    return {
      id: uid(),
      updatedAt: Date.now(),
      name: '',
      title: '',
      age: '',
      gender: '',
      alignment: '',
      role: '',
      origin: '',
      motto: '',
      avatar: '',
      avatarPos: 'center top',
      tags: {},
      appearanceExtra: '',
      ideal: '',
      bond: '',
      secret: '',
      backstory: '',
      items: [],
      relations: [],
      notes: ''
    };
  }

  function activeChar() {
    return state.roster.find(c => c.id === state.activeId) || state.roster[0];
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function saveRoster() {
    const char = activeChar();
    if (char) char.updatedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        activeId: state.activeId,
        roster: state.roster
      }));
      const ind = document.getElementById('saveIndicator');
      ind.textContent = '● 已自动保存';
    } catch (e) {
      showToast('存储空间不足，请尝试导出 JSON 备份或缩小立绘图片');
    }
    document.getElementById('rosterCount').textContent = state.roster.length;
  }

  function normalizeCharacter(c) {
    const merged = Object.assign(createEmptyCharacter(), c || {});
    const normalizedTags = {};
    if (merged.tags && typeof merged.tags === 'object') {
      Object.keys(merged.tags).forEach(k => {
        const v = merged.tags[k];
        if (Array.isArray(v)) normalizedTags[k] = v.filter(Boolean);
        else if (typeof v === 'string' && v.trim()) normalizedTags[k] = [v.trim()];
        else normalizedTags[k] = [];
      });
    }
    merged.tags = normalizedTags;
    if (!Array.isArray(merged.items)) merged.items = [];
    if (!Array.isArray(merged.relations)) merged.relations = [];
    return merged;
  }

  function loadRoster() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.roster) && parsed.roster.length > 0) {
          state.roster = parsed.roster.map(normalizeCharacter);
          state.activeId = parsed.activeId || state.roster[0].id;
          return;
        }
      }
    } catch (e) {
      // ignore corrupted storage
    }
    // 首次访问载入一个精美示例角色，让用户直观感受效果
    const sample = normalizeCharacter(JSON.parse(JSON.stringify(DATA.sampleCharacters[0])));
    state.roster = [sample];
    state.activeId = sample.id;
    saveRoster();
  }

  // ==================== 主题 ====================
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'parchment') {
      document.body.classList.add('theme-parchment');
    }
    document.getElementById('btnThemeToggle').addEventListener('click', () => {
      const isLight = document.body.classList.toggle('theme-parchment');
      localStorage.setItem(THEME_KEY, isLight ? 'parchment' : 'dark');
      showToast(isLight ? '已切换至「羊皮卷轴」浅色主题' : '已切换至「暗金典籍」深色主题');
    });
  }

  // ==================== 标签系统 ====================
  function getGroupKeysBySection(section) {
    return Object.keys(DATA.tagGroups).filter(k => DATA.tagGroups[k].section === section);
  }

  function renderTagSection(section) {
    const isApp = section === 'appearance';
    const keys = getGroupKeysBySection(section);
    const activeKey = isApp ? state.activeAppearanceKey : state.activePersonaKey;
    const searchVal = (isApp ? state.appearanceSearch : state.personaSearch).trim().toLowerCase();

    const summaryEl = document.getElementById(isApp ? 'appearanceSelectedSummary' : 'personaSelectedSummary');
    const catGridEl = document.getElementById(isApp ? 'appearanceCatGrid' : 'personaCatGrid');
    const titleEl = document.getElementById(isApp ? 'appearanceDrawerTitle' : 'personaDrawerTitle');
    const poolEl = document.getElementById(isApp ? 'appearanceTagPool' : 'personaTagPool');

    const char = activeChar();
    char.tags = char.tags || {};

    // 1. 已选摘要
    summaryEl.innerHTML = '';
    keys.forEach(key => {
      const list = char.tags[key] || [];
      list.forEach(tag => {
        const chip = document.createElement('span');
        chip.className = 'chip';
        chip.innerHTML = `<b>${DATA.tagGroups[key].label}</b> ${escapeHtml(tag)} <button type="button" aria-label="移除">×</button>`;
        chip.querySelector('button').addEventListener('click', () => toggleTag(section, key, tag));
        summaryEl.appendChild(chip);
      });
    });

    // 2. 分类按钮网格
    catGridEl.innerHTML = '';
    keys.forEach(key => {
      const group = DATA.tagGroups[key];
      const count = (char.tags[key] || []).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-btn' + (key === activeKey ? ' active' : '');
      btn.textContent = group.label;
      if (count > 0) {
        const badge = document.createElement('span');
        badge.className = 'cat-badge';
        badge.textContent = count;
        btn.appendChild(badge);
      }
      btn.addEventListener('click', () => {
        if (isApp) state.activeAppearanceKey = key;
        else state.activePersonaKey = key;
        renderTagSection(section);
      });
      catGridEl.appendChild(btn);
    });

    // 3. 当前分类标签池
    const currentGroup = DATA.tagGroups[activeKey];
    titleEl.textContent = `${currentGroup.label} · ${currentGroup.hint}`;
    poolEl.innerHTML = '';

    const selected = char.tags[activeKey] || [];
    const mergedTags = [...currentGroup.tags];
    selected.forEach(t => {
      if (!mergedTags.includes(t)) mergedTags.push(t);
    });

    const filtered = searchVal
      ? mergedTags.filter(t => t.toLowerCase().includes(searchVal))
      : mergedTags;

    if (filtered.length === 0) {
      poolEl.innerHTML = '<span style="font-size:13px;color:var(--text-muted)">未找到匹配标签，可直接在下方自定义添加。</span>';
    } else {
      filtered.forEach(tag => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tag-item' + (selected.includes(tag) ? ' selected' : '');
        btn.textContent = tag;
        btn.addEventListener('click', () => toggleTag(section, activeKey, tag));
        poolEl.appendChild(btn);
      });
    }
  }

  function toggleTag(section, key, tag) {
    const char = activeChar();
    char.tags = char.tags || {};
    char.tags[key] = char.tags[key] || [];
    const idx = char.tags[key].indexOf(tag);
    if (idx > -1) char.tags[key].splice(idx, 1);
    else char.tags[key].push(tag);
    saveRoster();
    renderTagSection(section);
    renderPreview();
  }

  function addCustomTag(section) {
    const isApp = section === 'appearance';
    const input = document.getElementById(isApp ? 'appearanceCustomInput' : 'personaCustomInput');
    const val = input.value.trim();
    if (!val) return;
    const key = isApp ? state.activeAppearanceKey : state.activePersonaKey;
    const char = activeChar();
    char.tags = char.tags || {};
    char.tags[key] = char.tags[key] || [];
    if (!char.tags[key].includes(val)) {
      char.tags[key].push(val);
      saveRoster();
      renderTagSection(section);
      renderPreview();
    }
    input.value = '';
  }

  // ==================== 动态列表（装备与关系） ====================
  function renderItemsList() {
    const char = activeChar();
    const container = document.getElementById('itemsList');
    container.innerHTML = '';
    if (!char.items || char.items.length === 0) {
      container.innerHTML = '<div style="font-size:13px;color:var(--text-muted);padding:6px 2px;">暂无随身物品，点击右上角「+ 添加物品」记录角色的标志性道具或武器。</div>';
      return;
    }
    char.items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'dynamic-row';
      row.innerHTML = `
        <input class="input" type="text" placeholder="物品名称（如：黄铜星盘）" value="${escapeAttr(item.name)}">
        <input class="input" type="text" placeholder="外观特征或故事意义..." value="${escapeAttr(item.desc)}">
        <button class="btn btn-danger btn-sm" type="button">删除</button>
      `;
      const inputs = row.querySelectorAll('input');
      inputs[0].addEventListener('input', e => {
        char.items[idx].name = e.target.value;
        saveRoster();
        renderPreview();
      });
      inputs[1].addEventListener('input', e => {
        char.items[idx].desc = e.target.value;
        saveRoster();
        renderPreview();
      });
      row.querySelector('button').addEventListener('click', () => {
        char.items.splice(idx, 1);
        saveRoster();
        renderItemsList();
        renderPreview();
      });
      container.appendChild(row);
    });
  }

  function renderRelationsList() {
    const char = activeChar();
    const container = document.getElementById('relationsList');
    container.innerHTML = '';
    if (!char.relations || char.relations.length === 0) {
      container.innerHTML = '<div style="font-size:13px;color:var(--text-muted);padding:6px 2px;">暂无人物关系，可添加导师、队友、仇敌或家人。</div>';
      return;
    }
    char.relations.forEach((rel, idx) => {
      const row = document.createElement('div');
      row.className = 'dynamic-row rel-row';
      row.innerHTML = `
        <input class="input" type="text" placeholder="人物姓名" value="${escapeAttr(rel.name)}">
        <input class="input" type="text" placeholder="关系（如：恩师/宿敌）" value="${escapeAttr(rel.relation)}">
        <input class="input" type="text" placeholder="简短渊源描述..." value="${escapeAttr(rel.desc)}">
        <button class="btn btn-danger btn-sm" type="button">删除</button>
      `;
      const inputs = row.querySelectorAll('input');
      inputs[0].addEventListener('input', e => { char.relations[idx].name = e.target.value; saveRoster(); renderPreview(); });
      inputs[1].addEventListener('input', e => { char.relations[idx].relation = e.target.value; saveRoster(); renderPreview(); });
      inputs[2].addEventListener('input', e => { char.relations[idx].desc = e.target.value; saveRoster(); renderPreview(); });
      row.querySelector('button').addEventListener('click', () => {
        char.relations.splice(idx, 1);
        saveRoster();
        renderRelationsList();
        renderPreview();
      });
      container.appendChild(row);
    });
  }

  // ==================== 性别与阵营渲染 ====================
  function renderGenderAndAlignment() {
    const char = activeChar();

    // 性别
    const genderGroup = document.getElementById('genderGroup');
    const customInput = document.getElementById('inputCustomGender');
    genderGroup.innerHTML = '';
    const isPreset = DATA.genders.slice(0, -1).includes(char.gender);
    const isCustomActive = char.gender && !isPreset;

    DATA.genders.forEach(g => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = (g === '自定义' && isCustomActive) || (g === char.gender);
      btn.className = 'pill-btn' + (active ? ' active' : '');
      btn.textContent = g;
      btn.addEventListener('click', () => {
        if (g === '自定义') {
          customInput.style.display = 'block';
          customInput.focus();
          if (isPreset) char.gender = '';
        } else {
          customInput.style.display = 'none';
          char.gender = g;
        }
        saveRoster();
        renderGenderAndAlignment();
        renderPreview();
      });
      genderGroup.appendChild(btn);
    });

    if (isCustomActive) {
      customInput.style.display = 'block';
      customInput.value = char.gender;
    } else if (customInput.style.display !== 'block') {
      customInput.value = '';
    }

    // 阵营九宫格
    const alignGrid = document.getElementById('alignmentGrid');
    alignGrid.innerHTML = '';
    DATA.alignments.forEach(a => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'align-btn' + (char.alignment === a.id ? ' active' : '');
      btn.title = a.desc;
      btn.innerHTML = `<strong>${a.name}</strong><span>${a.short}</span>`;
      btn.addEventListener('click', () => {
        char.alignment = char.alignment === a.id ? '' : a.id;
        saveRoster();
        renderGenderAndAlignment();
        renderPreview();
      });
      alignGrid.appendChild(btn);
    });
  }

  // ==================== 立绘上传与压缩 ====================
  function handleAvatarFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('请选择有效的图片文件');
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        // 压缩到最大边 720px，保持高清且节省 LocalStorage
        const maxSide = 720;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w > h) { h = Math.round(h * maxSide / w); w = maxSide; }
          else { w = Math.round(w * maxSide / h); h = maxSide; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        activeChar().avatar = dataUrl;
        saveRoster();
        renderPortraitControls();
        renderPreview();
        showToast('立绘已更新');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function renderPortraitControls() {
    const char = activeChar();
    const imgEl = document.getElementById('portraitPreviewImg');
    const hintEl = document.getElementById('portraitEmptyHint');
    if (char.avatar) {
      imgEl.src = char.avatar;
      imgEl.style.objectPosition = char.avatarPos || 'center top';
      imgEl.hidden = false;
      hintEl.hidden = true;
    } else {
      imgEl.hidden = true;
      hintEl.hidden = false;
    }

    document.querySelectorAll('#avatarPosGroup .pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.pos === (char.avatarPos || 'center top'));
    });
  }

  // ==================== 右侧实时档案卡预览 ====================
  function renderPreview() {
    const char = activeChar();
    const avatarBox = document.getElementById('previewAvatar');
    if (char.avatar) {
      avatarBox.innerHTML = `<img src="${char.avatar}" alt="角色立绘" style="object-position:${escapeAttr(char.avatarPos || 'center top')}">`;
    } else {
      const initial = (char.name || '✦').trim().slice(0, 1);
      avatarBox.innerHTML = `<div class="dossier-avatar-placeholder">${escapeHtml(initial)}</div><div class="dossier-avatar-sub">未上传立绘</div>`;
    }

    document.getElementById('previewTitleTag').textContent = char.title ? `✦ ${char.title}` : '✦ 异界人物档案';
    document.getElementById('previewName').textContent = char.name || '未命名角色';

    const metaEl = document.getElementById('previewMeta');
    metaEl.innerHTML = '';
    const race = (char.tags && char.tags.race || []).join('·');
    const pills = [
      { text: race, accent: true },
      { text: char.gender },
      { text: char.age },
      { text: EXPORT.getAlignmentName(char.alignment), accent: true },
      { text: char.role },
      { text: char.origin }
    ].filter(p => p.text);

    pills.forEach(p => {
      const span = document.createElement('span');
      span.className = 'meta-pill' + (p.accent ? ' accent' : '');
      span.textContent = p.text;
      metaEl.appendChild(span);
    });

    const mottoEl = document.getElementById('previewMotto');
    if (char.motto && char.motto.trim()) {
      mottoEl.textContent = char.motto.trim();
      mottoEl.hidden = false;
    } else {
      mottoEl.hidden = true;
    }

    // 档案正文
    const bodyEl = document.getElementById('previewBody');
    const blocks = [];

    // 1. 外貌摘要 + 标签
    const appearanceText = EXPORT.buildAppearanceSentence(char);
    const appTags = [];
    getGroupKeysBySection('appearance').forEach(k => {
      if (k === 'race') return;
      (char.tags && char.tags[k] || []).forEach(t => appTags.push(t));
    });
    blocks.push(`
      <div>
        <div class="dossier-sec-title">外貌与形象</div>
        <div class="dossier-prose">${escapeHtml(appearanceText)}</div>
        ${appTags.length ? `<div class="dossier-tags-wrap" style="margin-top:8px;">${appTags.map(t => `<span class="dossier-tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
      </div>
    `);

    // 2. 性格与内核
    const personality = (char.tags && char.tags.personality || []).join('、');
    const likes = (char.tags && char.tags.likes || []).join('、');
    const dislikes = (char.tags && char.tags.dislikes || []).join('、');
    const kvRows = [];
    if (personality) kvRows.push(['性格特质', personality]);
    if (likes) kvRows.push(['喜好', likes]);
    if (dislikes) kvRows.push(['厌恶', dislikes]);
    if (char.ideal) kvRows.push(['核心信念', char.ideal]);
    if (char.bond) kvRows.push(['重要羁绊', char.bond]);
    if (char.secret) kvRows.push(['秘密/弱点', char.secret]);

    if (kvRows.length) {
      blocks.push(`
        <div>
          <div class="dossier-sec-title">性格与内核</div>
          <dl class="dossier-kv">
            ${kvRows.map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`).join('')}
          </dl>
        </div>
      `);
    }

    // 3. 背景经历
    if (char.backstory && char.backstory.trim()) {
      blocks.push(`
        <div>
          <div class="dossier-sec-title">背景经历</div>
          <div class="dossier-prose">${escapeHtml(char.backstory.trim())}</div>
        </div>
      `);
    }

    // 4. 随身物品
    const validItems = (char.items || []).filter(i => i.name && i.name.trim());
    if (validItems.length) {
      blocks.push(`
        <div>
          <div class="dossier-sec-title">标志性随身物品</div>
          <div class="dossier-list">
            ${validItems.map(i => `<div class="dossier-list-item"><strong>${escapeHtml(i.name)}</strong>${escapeHtml(i.desc || '')}</div>`).join('')}
          </div>
        </div>
      `);
    }

    // 5. 人物关系
    const validRels = (char.relations || []).filter(r => r.name && r.name.trim());
    if (validRels.length) {
      blocks.push(`
        <div>
          <div class="dossier-sec-title">人物关系网</div>
          <div class="dossier-list">
            ${validRels.map(r => `<div class="dossier-list-item"><strong>${escapeHtml(r.name)}</strong>${r.relation ? `<span class="rel-badge">${escapeHtml(r.relation)}</span>` : ''}${escapeHtml(r.desc || '')}</div>`).join('')}
          </div>
        </div>
      `);
    }

    // 6. 备注
    if (char.notes && char.notes.trim()) {
      blocks.push(`
        <div>
          <div class="dossier-sec-title">给 DM / KP 的备注</div>
          <div class="dossier-prose">${escapeHtml(char.notes.trim())}</div>
        </div>
      `);
    }

    bodyEl.innerHTML = blocks.join('');
  }

  // ==================== 表单全量回填 ====================
  function syncFormFromActive() {
    const char = activeChar();
    document.getElementById('inputName').value = char.name || '';
    document.getElementById('inputTitle').value = char.title || '';
    document.getElementById('inputAge').value = char.age || '';
    document.getElementById('inputRole').value = char.role || '';
    document.getElementById('inputOrigin').value = char.origin || '';
    document.getElementById('inputMotto').value = char.motto || '';
    document.getElementById('inputAppearanceExtra').value = char.appearanceExtra || '';
    document.getElementById('inputIdeal').value = char.ideal || '';
    document.getElementById('inputBond').value = char.bond || '';
    document.getElementById('inputSecret').value = char.secret || '';
    document.getElementById('inputBackstory').value = char.backstory || '';
    document.getElementById('inputNotes').value = char.notes || '';

    renderPortraitControls();
    renderGenderAndAlignment();
    renderTagSection('appearance');
    renderTagSection('persona');
    renderItemsList();
    renderRelationsList();
    renderPreview();
    renderRosterDrawer();
  }

  // ==================== 角色库抽屉 ====================
  function openRoster(open) {
    document.getElementById('drawerBackdrop').classList.toggle('open', open);
    document.getElementById('rosterDrawer').classList.toggle('open', open);
    if (open) renderRosterDrawer();
  }

  function renderRosterDrawer() {
    const listEl = document.getElementById('rosterList');
    listEl.innerHTML = '';
    state.roster.forEach(c => {
      const item = document.createElement('div');
      item.className = 'roster-item' + (c.id === state.activeId ? ' active' : '');
      const race = (c.tags && c.tags.race || []).join('·') || '未知种族';
      const initial = (c.name || '✦').slice(0, 1);
      item.innerHTML = `
        <div class="roster-mini-avatar">
          ${c.avatar ? `<img src="${c.avatar}" alt="">` : escapeHtml(initial)}
        </div>
        <div class="roster-info">
          <div class="roster-name">${escapeHtml(c.name || '未命名角色')}</div>
          <div class="roster-sub">${escapeHtml(race)}${c.role ? ' · ' + escapeHtml(c.role) : ''}</div>
        </div>
        <div class="roster-item-ops">
          <button class="btn btn-sm" data-op="dup" title="复制副本">复制</button>
          <button class="btn btn-danger btn-sm" data-op="del" title="删除角色">删除</button>
        </div>
      `;
      item.addEventListener('click', e => {
        const op = e.target.dataset && e.target.dataset.op;
        if (op === 'dup') {
          e.stopPropagation();
          const copy = JSON.parse(JSON.stringify(c));
          copy.id = uid();
          copy.name = (copy.name || '未命名角色') + ' (副本)';
          state.roster.unshift(copy);
          state.activeId = copy.id;
          saveRoster();
          syncFormFromActive();
          showToast('已复制角色副本');
          return;
        }
        if (op === 'del') {
          e.stopPropagation();
          if (state.roster.length === 1) {
            showToast('至少保留一个角色档案');
            return;
          }
          if (!confirm(`确定删除角色「${c.name || '未命名角色'}」吗？`)) return;
          state.roster = state.roster.filter(x => x.id !== c.id);
          if (state.activeId === c.id) state.activeId = state.roster[0].id;
          saveRoster();
          syncFormFromActive();
          showToast('已删除角色');
          return;
        }
        state.activeId = c.id;
        saveRoster();
        syncFormFromActive();
        openRoster(false);
      });
      listEl.appendChild(item);
    });
  }

  // ==================== 一键随机灵感 ====================
  function pick(arr, count = 1) {
    const copy = [...arr];
    const res = [];
    for (let i = 0; i < count && copy.length; i++) {
      const idx = Math.floor(Math.random() * copy.length);
      res.push(copy.splice(idx, 1)[0]);
    }
    return count === 1 ? res[0] : res;
  }

  function applyRandomToCharacter(char) {
    char.name = pick(DATA.randomNames);
    char.title = pick(DATA.randomTitles);
    char.age = (16 + Math.floor(Math.random() * 140)) + '岁';
    char.gender = pick(['男', '女', '女', '男', '无性']);
    char.alignment = pick(DATA.alignments).id;
    char.role = pick(DATA.randomRoles);
    char.origin = pick(DATA.randomOrigins);
    char.motto = pick(DATA.randomMottos);
    char.tags = {
      race: [pick(DATA.tagGroups.race.tags)],
      figure: [pick(DATA.tagGroups.figure.tags)],
      hairStyle: [pick(DATA.tagGroups.hairStyle.tags)],
      hairColor: [pick(DATA.tagGroups.hairColor.tags)],
      eyes: [pick(DATA.tagGroups.eyes.tags)],
      skin: [pick(DATA.tagGroups.skin.tags)],
      features: pick(DATA.tagGroups.features.tags, 2),
      outfit: [pick(DATA.tagGroups.outfit.tags)],
      vibe: [pick(DATA.tagGroups.vibe.tags)],
      personality: pick(DATA.tagGroups.personality.tags, 3),
      likes: pick(DATA.tagGroups.likes.tags, 2),
      dislikes: [pick(DATA.tagGroups.dislikes.tags)]
    };
  }

  function openRandomModal(open) {
    const el = document.getElementById('randomModalBackdrop');
    if (el) el.classList.toggle('open', open);
  }

  let isRollingDice = false;
  function runDiceRollAndRandomize(createNew) {
    if (isRollingDice) return;
    isRollingDice = true;
    openRandomModal(false);

    const overlay = document.getElementById('diceOverlay');
    const ticker = document.getElementById('diceTicker');
    const statusEl = overlay.querySelector('.dice-status');
    const orbEl = document.getElementById('diceOrb');
    const diceFaces = ['🎲', '✦', '⚔️', '🔮', '🌙', '🎲'];

    overlay.classList.remove('settled');
    overlay.classList.add('active');
    statusEl.textContent = '命运之骰滚动中...';

    let step = 0;
    const interval = setInterval(() => {
      step++;
      const rRace = pick(DATA.tagGroups.race.tags);
      const rRole = pick(DATA.randomRoles);
      const rPers = pick(DATA.tagGroups.personality.tags);
      ticker.textContent = `${rRace} · ${rRole} · ${rPers}`;
      orbEl.textContent = diceFaces[step % diceFaces.length];
    }, 95);

    setTimeout(() => {
      clearInterval(interval);

      let targetChar;
      if (createNew) {
        targetChar = createEmptyCharacter();
        state.roster.unshift(targetChar);
        state.activeId = targetChar.id;
      } else {
        targetChar = activeChar();
      }
      applyRandomToCharacter(targetChar);
      saveRoster();
      syncFormFromActive();

      orbEl.textContent = '✦';
      statusEl.textContent = `命运定格 · ${targetChar.name}`;
      ticker.textContent = `${(targetChar.tags.race || []).join('')} · ${targetChar.role}`;
      overlay.classList.add('settled');

      setTimeout(() => {
        overlay.classList.remove('active', 'settled');
        orbEl.textContent = '🎲';
        isRollingDice = false;
        showToast(createNew ? '✨ 已新建一套随机异世界人设！' : '🎲 已为当前角色摇出新灵感！');
      }, 480);
    }, 760);
  }

  // ==================== 首次访问使用指引 ====================
  function openGuideModal(open) {
    const el = document.getElementById('guideModalBackdrop');
    if (el) el.classList.toggle('open', open);
    if (!open) {
      try { localStorage.setItem(GUIDE_SEEN_KEY, '1'); } catch (e) {}
    }
  }

  function checkFirstVisitGuide() {
    try {
      if (!localStorage.getItem(GUIDE_SEEN_KEY)) {
        setTimeout(() => openGuideModal(true), 280);
      }
    } catch (e) {}
  }

  // ==================== 剪贴板与 JSON 导入导出 ====================
  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(okMsg)).catch(() => fallbackCopy(text, okMsg));
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(okMsg);
  }

  function downloadJson(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const parsed = JSON.parse(e.target.result);
        const list = Array.isArray(parsed)
          ? parsed
          : (parsed && Array.isArray(parsed.roster) ? parsed.roster : [parsed]);
        let count = 0;
        list.forEach(item => {
          if (!item || typeof item !== 'object') return;
          const merged = normalizeCharacter(Object.assign({}, item, { id: uid(), updatedAt: Date.now() }));
          state.roster.unshift(merged);
          count++;
        });
        if (count > 0) {
          state.activeId = state.roster[0].id;
          saveRoster();
          syncFormFromActive();
          showToast(`成功导入 ${count} 个角色档案`);
        } else {
          showToast('JSON 文件中未找到有效角色数据');
        }
      } catch (err) {
        showToast('JSON 解析失败，请检查文件格式');
      }
    };
    reader.readAsText(file);
  }

  let lastPngExport = null;

  function openPngModal(open) {
    const backdrop = document.getElementById('pngModalBackdrop');
    if (backdrop) backdrop.classList.toggle('open', open);
    if (!open && lastPngExport && lastPngExport.objectUrl) {
      URL.revokeObjectURL(lastPngExport.objectUrl);
      lastPngExport.objectUrl = null;
    }
  }

  function triggerBlobDownload(blob, filename, fallbackDataUrl) {
    const a = document.createElement('a');
    a.download = filename;
    if (blob) {
      const url = URL.createObjectURL(blob);
      a.href = url;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } else {
      a.href = fallbackDataUrl;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  }

  async function handleExportPng() {
    showToast('正在绘制高清人物卡...');
    try {
      const isParchment = document.body.classList.contains('theme-parchment');
      const result = await EXPORT.exportPngCard(activeChar(), isParchment);
      if (lastPngExport && lastPngExport.objectUrl) {
        URL.revokeObjectURL(lastPngExport.objectUrl);
      }
      const objectUrl = result.blob ? URL.createObjectURL(result.blob) : null;
      lastPngExport = { ...result, objectUrl };

      // 优先展示高清成品图弹窗（手机端长按即可 100% 保存到相册，绝不黑屏）
      const imgEl = document.getElementById('pngModalImg');
      imgEl.src = result.dataUrl;

      const shareBtn = document.getElementById('btnSharePngNative');
      const canNativeShare = !!(navigator.canShare && result.blob && navigator.canShare({
        files: [new File([result.blob], result.filename, { type: 'image/png' })]
      }));
      shareBtn.style.display = canNativeShare ? 'inline-flex' : 'none';

      openPngModal(true);

      // 桌面端顺手自动触发一次文件下载；手机端避免 QQ/微信浏览器跳黑屏查看器，由用户长按或点按钮下载
      const isMobile = /Android|iPhone|iPad|iPod|Mobile|MQQBrowser|MicroMessenger/i.test(navigator.userAgent);
      if (!isMobile) {
        triggerBlobDownload(result.blob, result.filename, result.dataUrl);
        showToast('🖼️ 高清人物卡已生成并下载');
      } else {
        showToast('🖼️ 已生成！长按图片即可保存到相册');
      }
    } catch (err) {
      showToast('人物卡绘制失败，请检查立绘图片格式');
    }
  }

  // ==================== 工具函数 ====================
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }

  // ==================== 事件绑定 ====================
  function bindEvents() {
    // 顶部 Tab 切换
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      });
    });

    // 文本字段绑定
    const fieldMap = [
      ['inputName', 'name'],
      ['inputTitle', 'title'],
      ['inputAge', 'age'],
      ['inputRole', 'role'],
      ['inputOrigin', 'origin'],
      ['inputMotto', 'motto'],
      ['inputAppearanceExtra', 'appearanceExtra'],
      ['inputIdeal', 'ideal'],
      ['inputBond', 'bond'],
      ['inputSecret', 'secret'],
      ['inputBackstory', 'backstory'],
      ['inputNotes', 'notes']
    ];
    fieldMap.forEach(([elId, prop]) => {
      document.getElementById(elId).addEventListener('input', e => {
        activeChar()[prop] = e.target.value;
        saveRoster();
        renderPreview();
      });
    });

    document.getElementById('inputCustomGender').addEventListener('input', e => {
      activeChar().gender = e.target.value.trim();
      saveRoster();
      renderPreview();
    });

    document.getElementById('btnClearAlign').addEventListener('click', () => {
      activeChar().alignment = '';
      saveRoster();
      renderGenderAndAlignment();
      renderPreview();
    });

    // 立绘上传 & 拖拽
    const fileInput = document.getElementById('avatarFileInput');
    const thumb = document.getElementById('portraitThumb');
    document.getElementById('btnUploadAvatar').addEventListener('click', () => fileInput.click());
    thumb.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', e => {
      if (e.target.files[0]) handleAvatarFile(e.target.files[0]);
      fileInput.value = '';
    });
    thumb.addEventListener('dragover', e => { e.preventDefault(); thumb.style.borderColor = 'var(--gold-bright)'; });
    thumb.addEventListener('dragleave', () => { thumb.style.borderColor = ''; });
    thumb.addEventListener('drop', e => {
      e.preventDefault();
      thumb.style.borderColor = '';
      if (e.dataTransfer.files[0]) handleAvatarFile(e.dataTransfer.files[0]);
    });
    document.getElementById('btnClearAvatar').addEventListener('click', () => {
      activeChar().avatar = '';
      saveRoster();
      renderPortraitControls();
      renderPreview();
    });
    document.querySelectorAll('#avatarPosGroup .pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeChar().avatarPos = btn.dataset.pos;
        saveRoster();
        renderPortraitControls();
        renderPreview();
      });
    });

    // 标签搜索 & 自定义添加
    document.getElementById('appearanceTagSearch').addEventListener('input', e => {
      state.appearanceSearch = e.target.value;
      renderTagSection('appearance');
    });
    document.getElementById('personaTagSearch').addEventListener('input', e => {
      state.personaSearch = e.target.value;
      renderTagSection('persona');
    });
    document.getElementById('btnAddAppearanceCustom').addEventListener('click', () => addCustomTag('appearance'));
    document.getElementById('btnAddPersonaCustom').addEventListener('click', () => addCustomTag('persona'));
    document.getElementById('appearanceCustomInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); addCustomTag('appearance'); }
    });
    document.getElementById('personaCustomInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); addCustomTag('persona'); }
    });
    document.getElementById('btnClearAppearanceTags').addEventListener('click', () => {
      getGroupKeysBySection('appearance').forEach(k => { activeChar().tags[k] = []; });
      saveRoster();
      renderTagSection('appearance');
      renderPreview();
    });
    document.getElementById('btnClearPersonaTags').addEventListener('click', () => {
      getGroupKeysBySection('persona').forEach(k => { activeChar().tags[k] = []; });
      saveRoster();
      renderTagSection('persona');
      renderPreview();
    });

    // 随身物品与关系
    document.getElementById('btnAddItem').addEventListener('click', () => {
      activeChar().items = activeChar().items || [];
      activeChar().items.push({ name: '', desc: '' });
      saveRoster();
      renderItemsList();
    });
    document.getElementById('btnAddRelation').addEventListener('click', () => {
      activeChar().relations = activeChar().relations || [];
      activeChar().relations.push({ name: '', relation: '', desc: '' });
      saveRoster();
      renderRelationsList();
    });

    // 角色库抽屉
    document.getElementById('btnOpenRoster').addEventListener('click', () => openRoster(true));
    document.getElementById('btnCloseRoster').addEventListener('click', () => openRoster(false));
    document.getElementById('drawerBackdrop').addEventListener('click', () => openRoster(false));
    document.getElementById('btnNewChar').addEventListener('click', () => {
      const fresh = createEmptyCharacter();
      state.roster.unshift(fresh);
      state.activeId = fresh.id;
      saveRoster();
      syncFormFromActive();
      openRoster(false);
      showToast('已创建新的空白角色档案');
    });

    // 随机灵感（二次确认 + 骰子滚动动画）
    document.getElementById('btnRandomize').addEventListener('click', () => openRandomModal(true));
    document.getElementById('btnCloseRandomModal').addEventListener('click', () => openRandomModal(false));
    document.getElementById('btnCancelRandomModal').addEventListener('click', () => openRandomModal(false));
    document.getElementById('randomModalBackdrop').addEventListener('click', e => {
      if (e.target.id === 'randomModalBackdrop') openRandomModal(false);
    });
    document.getElementById('btnConfirmRandomOverwrite').addEventListener('click', () => runDiceRollAndRandomize(false));
    document.getElementById('btnConfirmRandomNew').addEventListener('click', () => runDiceRollAndRandomize(true));

    // 使用指引弹窗
    const btnShowGuide = document.getElementById('btnShowGuide');
    if (btnShowGuide) btnShowGuide.addEventListener('click', () => openGuideModal(true));
    const btnShowGuideMobile = document.getElementById('btnShowGuideMobile');
    if (btnShowGuideMobile) {
      btnShowGuideMobile.addEventListener('click', () => {
        openRoster(false);
        openGuideModal(true);
      });
    }
    document.getElementById('btnCloseGuideTop').addEventListener('click', () => openGuideModal(false));
    document.getElementById('btnStartCreating').addEventListener('click', () => openGuideModal(false));
    document.getElementById('guideModalBackdrop').addEventListener('click', e => {
      if (e.target.id === 'guideModalBackdrop') openGuideModal(false);
    });

    // 导出与导入
    document.getElementById('btnCopyText').addEventListener('click', () => {
      copyText(EXPORT.formatPlainText(activeChar()), '📋 已复制群聊纯文本档案');
    });
    document.getElementById('btnCopyMarkdown').addEventListener('click', () => {
      copyText(EXPORT.formatMarkdown(activeChar()), '📝 已复制 Markdown 设定格式');
    });
    document.getElementById('btnExportPng').addEventListener('click', handleExportPng);
    document.getElementById('btnClosePngModal').addEventListener('click', () => openPngModal(false));
    document.getElementById('btnClosePngModalBottom').addEventListener('click', () => openPngModal(false));
    document.getElementById('pngModalBackdrop').addEventListener('click', e => {
      if (e.target.id === 'pngModalBackdrop') openPngModal(false);
    });
    document.getElementById('btnDownloadPngDirect').addEventListener('click', () => {
      if (!lastPngExport) return;
      triggerBlobDownload(lastPngExport.blob, lastPngExport.filename, lastPngExport.dataUrl);
      showToast('已触发下载（若浏览器不支持请直接长按上方图片保存）');
    });
    document.getElementById('btnSharePngNative').addEventListener('click', async () => {
      if (!lastPngExport || !lastPngExport.blob) return;
      try {
        const file = new File([lastPngExport.blob], lastPngExport.filename, { type: 'image/png' });
        await navigator.share({ files: [file], title: activeChar().name || '异界人物档案卡' });
      } catch (e) {
        // 用户取消分享
      }
    });
    document.getElementById('btnExportJson').addEventListener('click', () => {
      const c = activeChar();
      const safeName = (c.name || 'character').replace(/[\\/:*?"<>|]/g, '_');
      downloadJson(c, `${safeName}-角色存档.json`);
      showToast('💾 已导出当前角色 JSON');
    });
    document.getElementById('btnExportAllJson').addEventListener('click', () => {
      downloadJson({ version: 1, exportedAt: new Date().toISOString(), roster: state.roster }, `异界人物工坊-全部角色备份.json`);
      showToast('📦 已打包导出全部角色档案');
    });
    const jsonInput = document.getElementById('jsonFileInput');
    document.getElementById('btnImportJson').addEventListener('click', () => jsonInput.click());
    jsonInput.addEventListener('change', e => {
      if (e.target.files[0]) handleImportJson(e.target.files[0]);
      jsonInput.value = '';
    });

    // 移动端底部视图切换栏
    document.querySelectorAll('.mobile-nav-btn[data-mobile-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.mobileView;
        document.body.classList.toggle('mobile-view-preview', view === 'preview');
        document.querySelectorAll('.mobile-nav-btn[data-mobile-view]').forEach(b => {
          b.classList.toggle('active', b.dataset.mobileView === view);
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    const btnMobileQuickPng = document.getElementById('btnMobileQuickPng');
    if (btnMobileQuickPng) {
      btnMobileQuickPng.addEventListener('click', handleExportPng);
    }
  }

  // ==================== 启动 ====================
  function init() {
    initTheme();
    loadRoster();
    bindEvents();
    syncFormFromActive();
    checkFirstVisitGuide();
  }

  document.addEventListener('DOMContentLoaded', init);
})();

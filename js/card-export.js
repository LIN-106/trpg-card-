// 异界人物工坊 · 文本格式化与纯 Canvas 高清人物卡导出
window.ATELIER_EXPORT = (function () {
  function getAlignmentName(id) {
    if (!id) return '';
    const item = window.ATELIER_DATA.alignments.find(a => a.id === id);
    return item ? `${item.name} (${item.short})` : id;
  }

  function joinTags(char, key) {
    const raw = char.tags && char.tags[key];
    const arr = Array.isArray(raw) ? raw : (raw ? [raw] : []);
    return arr.join('、');
  }

  function buildAppearanceSentence(char) {
    const parts = [];
    const figure = joinTags(char, 'figure');
    const skin = joinTags(char, 'skin');
    const hairColor = joinTags(char, 'hairColor');
    const hairStyle = joinTags(char, 'hairStyle');
    const eyes = joinTags(char, 'eyes');
    const features = joinTags(char, 'features');
    const outfit = joinTags(char, 'outfit');
    const vibe = joinTags(char, 'vibe');

    if (figure) parts.push(`体型为${figure}`);
    if (skin) parts.push(`${skin}肤色`);
    if (hairColor || hairStyle) {
      parts.push(`留着${[hairColor, hairStyle].filter(Boolean).join('·')}的头发`);
    }
    if (eyes) parts.push(`拥有${eyes}的眼眸`);
    if (features) parts.push(`显著特征包括${features}`);
    if (outfit) parts.push(`常着${outfit}`);
    if (vibe) parts.push(`整体给人${vibe}的印象`);

    let text = parts.join('，');
    if (text) text += '。';
    if (char.appearanceExtra && char.appearanceExtra.trim()) {
      text = text ? `${text}\n${char.appearanceExtra.trim()}` : char.appearanceExtra.trim();
    }
    return text || '尚未设定外貌描述。';
  }

  function formatPlainText(char) {
    const lines = [];
    const titleStr = char.title ? `「${char.title}」` : '';
    lines.push(`【异界人物档案】${char.name || '未命名角色'} ${titleStr}`.trim());
    lines.push('════════════════════════');

    const basic = [];
    if (char.gender) basic.push(`性别：${char.gender}`);
    if (char.age) basic.push(`年龄：${char.age}`);
    const race = joinTags(char, 'race');
    if (race) basic.push(`种族：${race}`);
    if (char.alignment) basic.push(`阵营：${getAlignmentName(char.alignment)}`);
    if (basic.length) lines.push(basic.join(' ｜ '));

    if (char.role) lines.push(`身份定位：${char.role}`);
    if (char.origin) lines.push(`出身/势力：${char.origin}`);
    if (char.motto) lines.push(`代表台词：${char.motto}`);

    lines.push('');
    lines.push('【外貌与形象】');
    lines.push(buildAppearanceSentence(char));

    const personality = joinTags(char, 'personality');
    const likes = joinTags(char, 'likes');
    const dislikes = joinTags(char, 'dislikes');
    if (personality || likes || dislikes || char.ideal || char.bond || char.secret) {
      lines.push('');
      lines.push('【性格与内核】');
      if (personality) lines.push(`性格特质：${personality}`);
      if (likes) lines.push(`喜好：${likes}`);
      if (dislikes) lines.push(`厌恶：${dislikes}`);
      if (char.ideal) lines.push(`核心信念：${char.ideal}`);
      if (char.bond) lines.push(`重要羁绊：${char.bond}`);
      if (char.secret) lines.push(`秘密/弱点：${char.secret}`);
    }

    if (char.backstory && char.backstory.trim()) {
      lines.push('');
      lines.push('【背景经历】');
      lines.push(char.backstory.trim());
    }

    const validItems = (char.items || []).filter(i => i.name && i.name.trim());
    if (validItems.length) {
      lines.push('');
      lines.push('【随身物品】');
      validItems.forEach(i => {
        lines.push(`• ${i.name.trim()}${i.desc ? '：' + i.desc.trim() : ''}`);
      });
    }

    const validRels = (char.relations || []).filter(r => r.name && r.name.trim());
    if (validRels.length) {
      lines.push('');
      lines.push('【人物关系】');
      validRels.forEach(r => {
        const relTag = r.relation ? `[${r.relation.trim()}] ` : '';
        lines.push(`• ${r.name.trim()} ${relTag}${r.desc ? '— ' + r.desc.trim() : ''}`.trim());
      });
    }

    if (char.notes && char.notes.trim()) {
      lines.push('');
      lines.push('【备注】');
      lines.push(char.notes.trim());
    }

    return lines.join('\n');
  }

  function formatMarkdown(char) {
    const lines = [];
    lines.push(`# ${char.name || '未命名角色'}${char.title ? ` — ${char.title}` : ''}`);
    if (char.motto) lines.push(`> ${char.motto}`);
    lines.push('');
    lines.push('## 基础信息');
    lines.push(`- **种族**：${joinTags(char, 'race') || '未设定'}`);
    lines.push(`- **性别 / 年龄**：${char.gender || '未知'} / ${char.age || '未知'}`);
    if (char.alignment) lines.push(`- **阵营**：${getAlignmentName(char.alignment)}`);
    if (char.role) lines.push(`- **身份定位**：${char.role}`);
    if (char.origin) lines.push(`- **出身 / 势力**：${char.origin}`);

    lines.push('');
    lines.push('## 形象与外貌');
    lines.push(buildAppearanceSentence(char));

    const appearanceKeys = ['figure', 'hairStyle', 'hairColor', 'eyes', 'skin', 'features', 'outfit', 'vibe'];
    const tagDetails = [];
    appearanceKeys.forEach(k => {
      const val = joinTags(char, k);
      if (val) tagDetails.push(`- **${window.ATELIER_DATA.tagGroups[k].label}**：${val}`);
    });
    if (tagDetails.length) {
      lines.push('');
      lines.push(...tagDetails);
    }

    lines.push('');
    lines.push('## 性格与内核');
    if (joinTags(char, 'personality')) lines.push(`- **性格特质**：${joinTags(char, 'personality')}`);
    if (joinTags(char, 'likes')) lines.push(`- **喜好**：${joinTags(char, 'likes')}`);
    if (joinTags(char, 'dislikes')) lines.push(`- **厌恶**：${joinTags(char, 'dislikes')}`);
    if (char.ideal) lines.push(`- **核心信念**：${char.ideal}`);
    if (char.bond) lines.push(`- **重要羁绊**：${char.bond}`);
    if (char.secret) lines.push(`- **秘密 / 弱点**：${char.secret}`);

    if (char.backstory && char.backstory.trim()) {
      lines.push('');
      lines.push('## 背景经历');
      lines.push(char.backstory.trim());
    }

    const validItems = (char.items || []).filter(i => i.name && i.name.trim());
    if (validItems.length) {
      lines.push('');
      lines.push('## 随身物品');
      validItems.forEach(i => lines.push(`- **${i.name.trim()}**：${i.desc ? i.desc.trim() : '无描述'}`));
    }

    const validRels = (char.relations || []).filter(r => r.name && r.name.trim());
    if (validRels.length) {
      lines.push('');
      lines.push('## 人物关系');
      validRels.forEach(r => lines.push(`- **${r.name.trim()}**（${r.relation || '相关人物'}）：${r.desc || ''}`));
    }

    if (char.notes && char.notes.trim()) {
      lines.push('');
      lines.push('## 备注');
      lines.push(char.notes.trim());
    }

    return lines.join('\n');
  }

  // ==================== 纯 Canvas 导出高清人物卡 PNG ====================
  function wrapText(ctx, text, maxWidth) {
    const paragraphs = String(text || '').split('\n');
    const lines = [];
    paragraphs.forEach(para => {
      if (!para) {
        lines.push('');
        return;
      }
      let current = '';
      for (const ch of para) {
        const test = current + ch;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = ch;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
    });
    return lines;
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function exportPngCard(char, isParchment) {
    const width = 920;
    const padX = 56;
    const contentW = width - padX * 2;
    const palette = isParchment
      ? {
          bg: '#f5eedf',
          panel: '#fbf7ee',
          border: '#b48a3e',
          borderSoft: 'rgba(138, 102, 46, 0.28)',
          gold: '#8e6118',
          text: '#2c2115',
          sub: '#65523b',
          muted: '#8c775c',
          chipBg: 'rgba(154, 109, 31, 0.12)'
        }
      : {
          bg: '#18130f',
          panel: '#231b15',
          border: '#c99f48',
          borderSoft: 'rgba(201, 159, 72, 0.28)',
          gold: '#e6c069',
          text: '#efe5d4',
          sub: '#c2b197',
          muted: '#8d7c63',
          chipBg: 'rgba(217, 176, 84, 0.14)'
        };

    const measureCanvas = document.createElement('canvas');
    const mctx = measureCanvas.getContext('2d');
    const serifFont = '"Songti SC", "STSong", "SimSun", Georgia, serif';
    const sansFont = '"PingFang SC", "Microsoft YaHei", sans-serif';

    // 收集段落内容用于计算动态高度
    const sections = [];
    sections.push({
      title: '外貌与形象',
      body: buildAppearanceSentence(char)
    });

    const personaLines = [];
    if (joinTags(char, 'personality')) personaLines.push(`性格特质：${joinTags(char, 'personality')}`);
    if (joinTags(char, 'likes')) personaLines.push(`喜好：${joinTags(char, 'likes')}`);
    if (joinTags(char, 'dislikes')) personaLines.push(`厌恶：${joinTags(char, 'dislikes')}`);
    if (char.ideal) personaLines.push(`核心信念：${char.ideal}`);
    if (char.bond) personaLines.push(`重要羁绊：${char.bond}`);
    if (char.secret) personaLines.push(`秘密 / 弱点：${char.secret}`);
    if (personaLines.length) {
      sections.push({ title: '性格与内核', body: personaLines.join('\n') });
    }

    if (char.backstory && char.backstory.trim()) {
      sections.push({ title: '背景经历', body: char.backstory.trim() });
    }

    const validItems = (char.items || []).filter(i => i.name && i.name.trim());
    if (validItems.length) {
      sections.push({
        title: '标志性随身物品',
        body: validItems.map(i => `• ${i.name.trim()}${i.desc ? '：' + i.desc.trim() : ''}`).join('\n')
      });
    }

    const validRels = (char.relations || []).filter(r => r.name && r.name.trim());
    if (validRels.length) {
      sections.push({
        title: '人物关系网',
        body: validRels.map(r => `• ${r.name.trim()}${r.relation ? ' [' + r.relation.trim() + ']' : ''}${r.desc ? ' — ' + r.desc.trim() : ''}`).join('\n')
      });
    }

    if (char.notes && char.notes.trim()) {
      sections.push({ title: 'DM / KP 备注', body: char.notes.trim() });
    }

    // 计算总高度
    const heroHeight = 310;
    let totalHeight = 44 + heroHeight + 28;
    mctx.font = `18px ${sansFont}`;
    const preparedSections = sections.map(sec => {
      const wrapped = wrapText(mctx, sec.body, contentW - 24);
      const secH = 42 + wrapped.length * 30 + 26;
      totalHeight += secH;
      return { title: sec.title, lines: wrapped, height: secH };
    });
    totalHeight += 60;

    // 开始高清 2x 渲染
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = totalHeight * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    // 背景
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, totalHeight);

    // 外双线框
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, width - 40, totalHeight - 40);
    ctx.strokeStyle = palette.borderSoft;
    ctx.lineWidth = 1;
    ctx.strokeRect(28, 28, width - 56, totalHeight - 56);

    // 顶部角饰
    ctx.fillStyle = palette.gold;
    ctx.font = `16px ${serifFont}`;
    ctx.fillText('✦', 36, 48);
    ctx.fillText('✦', width - 52, 48);

    // Hero 区域：立绘
    const avatarX = padX;
    const avatarY = 56;
    const avatarW = 190;
    const avatarH = 244;

    ctx.fillStyle = palette.panel;
    ctx.fillRect(avatarX, avatarY, avatarW, avatarH);

    const img = await loadImage(char.avatar);
    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(avatarX, avatarY, avatarW, avatarH);
      ctx.clip();
      const imgRatio = img.width / img.height;
      const boxRatio = avatarW / avatarH;
      let drawW, drawH, offsetX, offsetY;
      if (imgRatio > boxRatio) {
        drawH = avatarH;
        drawW = avatarH * imgRatio;
        offsetX = avatarX - (drawW - avatarW) / 2;
        offsetY = avatarY;
      } else {
        drawW = avatarW;
        drawH = avatarW / imgRatio;
        offsetX = avatarX;
        const pos = char.avatarPos || 'center top';
        if (pos.includes('top')) offsetY = avatarY;
        else if (pos.includes('22%')) offsetY = avatarY - (drawH - avatarH) * 0.22;
        else offsetY = avatarY - (drawH - avatarH) / 2;
      }
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      ctx.restore();
    } else {
      ctx.fillStyle = palette.muted;
      ctx.font = `44px ${serifFont}`;
      ctx.textAlign = 'center';
      ctx.fillText('✦', avatarX + avatarW / 2, avatarY + avatarH / 2 + 6);
      ctx.font = `14px ${sansFont}`;
      ctx.fillText('AETHER ARCHIVE', avatarX + avatarW / 2, avatarY + avatarH / 2 + 38);
      ctx.textAlign = 'left';
    }
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(avatarX, avatarY, avatarW, avatarH);

    // Hero 右侧信息
    const infoX = avatarX + avatarW + 30;
    const infoW = width - padX - infoX;
    let curY = avatarY + 26;

    ctx.fillStyle = palette.gold;
    ctx.font = `600 15px ${sansFont}`;
    ctx.fillText(char.title ? `✦ ${char.title}` : '✦ 异界人物档案', infoX, curY);
    curY += 44;

    ctx.fillStyle = palette.text;
    ctx.font = `700 36px ${serifFont}`;
    ctx.fillText(char.name || '未命名角色', infoX, curY);
    curY += 34;

    // 元信息胶囊
    const pills = [];
    if (joinTags(char, 'race')) pills.push(joinTags(char, 'race'));
    if (char.gender) pills.push(char.gender);
    if (char.age) pills.push(char.age);
    if (char.alignment) pills.push(getAlignmentName(char.alignment));
    if (char.role) pills.push(char.role);

    ctx.font = `14px ${sansFont}`;
    let px = infoX;
    let py = curY;
    pills.forEach(p => {
      const tw = ctx.measureText(p).width + 20;
      if (px + tw > infoX + infoW) {
        px = infoX;
        py += 34;
      }
      ctx.fillStyle = palette.chipBg;
      ctx.fillRect(px, py - 18, tw, 26);
      ctx.strokeStyle = palette.borderSoft;
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py - 18, tw, 26);
      ctx.fillStyle = palette.gold;
      ctx.fillText(p, px + 10, py);
      px += tw + 8;
    });
    curY = py + 30;

    if (char.origin) {
      ctx.fillStyle = palette.sub;
      ctx.font = `15px ${sansFont}`;
      ctx.fillText(`出身 / 势力：${char.origin}`, infoX, curY);
      curY += 28;
    }

    if (char.motto) {
      ctx.fillStyle = palette.sub;
      ctx.font = `italic 16px ${serifFont}`;
      const mottoLines = wrapText(ctx, char.motto, infoW - 14);
      mottoLines.slice(0, 2).forEach(ml => {
        ctx.fillText(ml, infoX + 10, curY);
        curY += 24;
      });
    }

    // 分隔线
    let y = avatarY + avatarH + 28;
    ctx.strokeStyle = palette.borderSoft;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(width - padX, y);
    ctx.stroke();
    y += 32;

    // 渲染各正文模块
    preparedSections.forEach(sec => {
      ctx.fillStyle = palette.gold;
      ctx.font = `700 18px ${serifFont}`;
      ctx.fillText(`✦ ${sec.title}`, padX, y);

      const titleW = ctx.measureText(`✦ ${sec.title}`).width;
      ctx.strokeStyle = palette.borderSoft;
      ctx.beginPath();
      ctx.moveTo(padX + titleW + 14, y - 6);
      ctx.lineTo(width - padX, y - 6);
      ctx.stroke();

      y += 30;
      ctx.fillStyle = palette.text;
      ctx.font = `18px ${sansFont}`;
      sec.lines.forEach(line => {
        ctx.fillText(line, padX + 12, y);
        y += 30;
      });
      y += 22;
    });

    // 页脚水印
    ctx.fillStyle = palette.muted;
    ctx.font = `13px ${sansFont}`;
    ctx.textAlign = 'center';
    ctx.fillText('✦ 异界人物工坊 · Aether Atelier ✦', width / 2, totalHeight - 34);

    // 生成 Blob 与预览地址（避免手机浏览器拦截超长 dataURL 导致黑屏）
    const safeName = (char.name || 'character').replace(/[\\/:*?"<>|]/g, '_');
    const filename = `${safeName}-人物档案卡.png`;
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const dataUrl = canvas.toDataURL('image/png');
    return { blob, dataUrl, filename };
  }

  return {
    getAlignmentName,
    buildAppearanceSentence,
    formatPlainText,
    formatMarkdown,
    exportPngCard
  };
})();

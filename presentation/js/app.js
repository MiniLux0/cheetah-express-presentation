/* ==========================================================================
   Cheetah Express — Interactive Presentation Controller (100% Offline)
   ========================================================================== */

/**
 * 快速配置区：修改这里即可一键更新封面姓名、课程名或切换 6/7 页模式
 */
const DECK_CONFIG = {
  includeClosingSlide: true,
  course: '《数据采集与存储》课程设计汇报',
  presenter: '待填写（汇报人姓名）',
  teammate: '待填写（另一位组员姓名）',
  school: '待填写（学校与专业）',
  date: '2026 年 12 月',
  closingTeam: '《数据采集与存储》课程设计汇报小组'
};

/**
 * 每页口语化演讲提词（按 N 键开关，正式投屏默认隐藏）
 */
const SPEAKER_NOTES = {
  1: '各位老师好！今天我们汇报的课程设计是「猎豹快递驿站取件数据采集系统（CheetahDesk）」。右侧播放的是我们正式版软件的实际启动登录界面，整套系统面向校园驿站柜台，主打扫码枪和教学卡两次采集，兼顾准确防错与可视化管理。',
  2: '先看项目背景。校园驿站最常见的三个痛点是：学生忘带取件码找件慢、同学互相代取难追溯、以及货架和高峰期管理缺少直观工具。我们的思路是以「脱敏学号」连接运单和教学卡，学生无需注册登录，同时严格遵守任务书隐私要求，不采集身份证、人脸或支付信息。',
  3: '这是系统的三层框架与技术栈，对应输入、处理与输出：前端采用 C++ 和 Qt 5.5 打造了 9 个业务模块，覆盖任务书全部 6 类界面并拓展了 3D 货架和员工管理；后端与硬件层独立接收扫码枪和读卡器输入；存储层采用 MySQL 8.0，并实现正式、演示、测试三库隔离。',
  4: '这一页展示核心业务逻辑。我们可以现场演示单号 9900000001 的出库过程：点击「刷卡 A」是本人取件，同事务改状态、释放码并写流水；点击「刷卡 B」是他人代取，同时记录原收件人和实际取件人；点击「刷卡 C」或「中途移库/重复出库」会被系统直接拦截回滚，杜绝错取重取。',
  5: '接下来看系统真实运行截图。这里分为 4 个标签页：入库回执带同收件人货位推荐；第二页可以直观对比我们的三维货架从 8 架扩容到 12 架、13 架和前排加高自动避让视角；第三页是扫码出库、流水追溯和滞留件校验；第四页是效率统计看板与教学卡/员工管理。（点击任意图片可放大）',
  6: '这一页总结我们的 4 个核心创新点：双硬件独立识别不串键、三维透视货架按需动态扩容、同收件人智能货位推荐，以及事务级防重与完整工程测试——共 66 项自动化功能与并发检查全部通过，扫码枪与 135K-UL 读卡器也完成了独立实测联调。',
  7: '针对后续还可以完善的方向，我们计划在「数据统计与分析」模块引入一个由大模型驱动的只读运维 Agent。它只拥有 MySQL 只读权限，通过热力图、累计取件率、高峰重叠、跨架分布、在库滞留和周期对比等 6 项工具获取原始数据，组织成结构化 Prompt 发给 DeepSeek、Qwen 或 GLM 等模型，再固定输出「数据概况、主要发现及判断依据、优化建议」，既能帮管理员排班和调货架，也解决了部分管理员看不懂复杂图表的问题。',
  8: '以上就是我们小组的全部汇报内容：采集稳、流程严、界面清，并且具备面向智能运维的演进空间。感谢各位老师的聆听，请老师批评指正！'
};

(() => {
  'use strict';

  // Apply editable cover metadata
  document.querySelectorAll('[data-config]').forEach((el) => {
    const key = el.getAttribute('data-config');
    if (key && Object.prototype.hasOwnProperty.call(DECK_CONFIG, key)) {
      el.textContent = DECK_CONFIG[key];
    }
  });

  // Optional closing slide toggle
  const closingSlide = document.querySelector('[data-slide="8"]');
  if (!DECK_CONFIG.includeClosingSlide && closingSlide) {
    closingSlide.remove();
  }

  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;
  let currentIndex = 0;

  const progressFill = document.getElementById('progressFill');
  const slideCounter = document.getElementById('slideCounter');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const overviewBtn = document.getElementById('overviewBtn');
  const notesBtn = document.getElementById('notesBtn');
  const restartDeckBtn = document.getElementById('restartDeckBtn');

  const notesDrawer = document.getElementById('notesDrawer');
  const notesBody = document.getElementById('notesBody');
  const closeNotesBtn = document.getElementById('closeNotesBtn');

  const lightboxDialog = document.getElementById('lightboxDialog');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const overviewDialog = document.getElementById('overviewDialog');
  const overviewGrid = document.getElementById('overviewGrid');
  const rulesDialog = document.getElementById('rulesDialog');
  const openRulesBtn = document.getElementById('openRulesBtn');

  const coverVideo = document.getElementById('coverVideo');
  const coverVideoToggle = document.getElementById('coverVideoToggle');

  // ---------- Respect prefers-reduced-motion for cover video ----------
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let videoUserPaused = prefersReducedMotion;

  function syncCoverVideo() {
    if (!coverVideo || !coverVideoToggle) return;
    const onCover = currentIndex === 0;
    if (onCover && !videoUserPaused) {
      coverVideo.play().catch(() => {});
      coverVideoToggle.textContent = '暂停动画';
    } else {
      coverVideo.pause();
      coverVideoToggle.textContent = '播放动画';
    }
  }

  if (coverVideoToggle && coverVideo) {
    coverVideoToggle.addEventListener('click', () => {
      videoUserPaused = !coverVideo.paused;
      syncCoverVideo();
    });
  }

  // ---------- Core Slide Navigation ----------
  function goToSlide(index) {
    const target = Math.max(0, Math.min(totalSlides - 1, index));
    currentIndex = target;

    slides.forEach((s, i) => {
      s.classList.toggle('is-active', i === currentIndex);
    });

    const slideNo = Number(slides[currentIndex].dataset.slide);
    slideCounter.textContent = `${currentIndex + 1} / ${totalSlides}`;
    progressFill.style.width = `${((currentIndex + 1) / totalSlides) * 100}%`;
    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex === totalSlides - 1;

    if (notesBody) {
      notesBody.textContent = SPEAKER_NOTES[slideNo] || '';
    }

    // Update URL hash cleanly without scrolling
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', `#slide-${currentIndex + 1}`);
    }

    syncCoverVideo();
  }

  prevBtn.addEventListener('click', () => goToSlide(currentIndex - 1));
  nextBtn.addEventListener('click', () => goToSlide(currentIndex + 1));
  if (restartDeckBtn) {
    restartDeckBtn.addEventListener('click', () => goToSlide(0));
  }

  // ---------- Dialog Light-Dismiss Fallback (Modern Web Guidance) ----------
  function setupDialog(dialog) {
    if (!dialog) return;
    dialog.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (!inside) dialog.close();
      });
    }
  }

  [lightboxDialog, overviewDialog, rulesDialog].forEach(setupDialog);

  function anyModalOpen() {
    return [lightboxDialog, overviewDialog, rulesDialog].some((d) => d && d.open);
  }

  // ---------- Overview Directory Dialog ----------
  function openOverview() {
    overviewGrid.innerHTML = '';
    slides.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'overview-card';
      if (idx === currentIndex) btn.setAttribute('aria-current', 'true');
      btn.innerHTML = `
        <div class="overview-card__n">第 ${idx + 1} 页</div>
        <div class="overview-card__t">${s.dataset.title || ''}</div>
      `;
      btn.addEventListener('click', () => {
        goToSlide(idx);
        overviewDialog.close();
      });
      overviewGrid.appendChild(btn);
    });
    overviewDialog.showModal();
  }

  overviewBtn.addEventListener('click', openOverview);

  // ---------- Speaker Notes Toggle (Silent Shortcut: N) ----------
  function toggleNotes() {
    if (!notesDrawer) return;
    const isHidden = notesDrawer.hasAttribute('hidden');
    notesDrawer.toggleAttribute('hidden', !isHidden);
    if (notesBtn) notesBtn.classList.toggle('nav-btn--active', isHidden);
  }

  if (notesBtn) notesBtn.addEventListener('click', toggleNotes);
  if (closeNotesBtn) closeNotesBtn.addEventListener('click', toggleNotes);

  // ---------- Defense Rules Dialog (Slide 6) ----------
  if (openRulesBtn && rulesDialog) {
    openRulesBtn.addEventListener('click', () => rulesDialog.showModal());
  }

  // ---------- Global Keyboard Shortcuts ----------
  document.addEventListener('keydown', (e) => {
    if (anyModalOpen()) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    // Don't hijack Left/Right when focus is inside the Slide 5 tablist
    if (e.target?.getAttribute?.('role') === 'tab' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      return;
    }

    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
      case ' ':
        e.preventDefault();
        goToSlide(currentIndex + 1);
        break;
      case 'ArrowLeft':
      case 'PageUp':
        e.preventDefault();
        goToSlide(currentIndex - 1);
        break;
      case 'Home':
        e.preventDefault();
        goToSlide(0);
        break;
      case 'End':
        e.preventDefault();
        goToSlide(totalSlides - 1);
        break;
      case 'g':
      case 'G':
        e.preventDefault();
        openOverview();
        break;
      case 'n':
      case 'N':
        e.preventDefault();
        toggleNotes();
        break;
      default:
        break;
    }
  });

  // ========================================================================
  // SLIDE 2: 3-IDENTITY INTERACTIVE DIAGRAM
  // ========================================================================
  const identityCopy = {
    recipient: '<strong>原收件人：</strong>入库扫码时根据预置运单自动匹配收件学号；即使后续由他人代取，包裹原归属人仍完整保留。',
    collector: '<strong>实际取件人：</strong>出库时由柜台现场刷教学卡识别；若与原收件人不同则自动登记为「他人代取」，同时留存当次卡 UID。',
    operator: '<strong>经办工作人员：</strong>记录当前登录账号与办理时的姓名；员工离职停用或改名后，历史取件流水仍真实可查。'
  };

  const roleBtns = Array.from(document.querySelectorAll('[data-id-role]'));
  const roleCards = Array.from(document.querySelectorAll('[data-role-card]'));
  const identityDetail = document.getElementById('identityDetail');

  roleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const role = btn.dataset.idRole;
      roleBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      roleCards.forEach((c) => c.classList.toggle('is-highlighted', c.dataset.roleCard === role));
      if (identityDetail && identityCopy[role]) {
        identityDetail.innerHTML = identityCopy[role];
      }
    });
  });

  // ========================================================================
  // SLIDE 3: CLICKABLE 3-TIER ARCHITECTURE INSPECTOR
  // ========================================================================
  const layerDetails = {
    frontend: {
      title: '前端界面核心职责（C++ / Qt Widgets 5.5）',
      items: [
        '<strong>看板直达：</strong>顶部实时展示今日入库、今日出库、当前在库与滞留件数，点击数字直接跳转对应页面。',
        '<strong>视觉直观：</strong>采用深钴蓝 + 猎豹金高对比度配色，入库回执自动生成取件码凭条与 Code 128 条码。',
        '<strong>表单防错：</strong>滞留件月历自动置灰早于开始日期的选项，输入倒置时禁用确定并即时提示。'
      ]
    },
    backend: {
      title: '后端处理与硬件采集核心职责（双设备分流 + 业务校验）',
      items: [
        '<strong>独立识别不串键：</strong>按设备句柄区分 USB 扫码枪与 135K-UL 读卡器，屏蔽普通键盘误触发，后台兼容 PC/SC（ACR122U）。',
        '<strong>严格权限校验：</strong>区分管理员（ADMIN）与普通员工（STAFF），停用或改密后旧会话 2 秒内自动退出。',
        '<strong>防重防错：</strong>扫单与刷卡分步确认，拒绝未绑定卡、挂失卡与过期货位快照，单调计时器记录办理毫秒耗时。'
      ]
    },
    storage: {
      title: '数据存储核心职责（MySQL 8.0 · 8 张规范表 · 三库隔离）',
      items: [
        '<strong>8 张核心表：</strong>users、students、revoked_cards、waybills、rack_slots、packages、pickup_records、operation_logs。',
        '<strong>强数据约束：</strong>有效取件码全局唯一且出库立即释放；挂失旧卡永久写入 revoked_cards 禁止复用。',
        '<strong>三库物理隔离：</strong>正式库（33871）、演示库（33872）与测试库（33873）独立运行，互不污染数据。'
      ]
    }
  };

  const layerBtns = Array.from(document.querySelectorAll('[data-layer]'));
  const inspectorTitle = document.getElementById('inspectorTitle');
  const inspectorList = document.getElementById('inspectorList');

  layerBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.layer;
      layerBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const info = layerDetails[key];
      if (info && inspectorTitle && inspectorList) {
        inspectorTitle.textContent = info.title;
        inspectorList.innerHTML = info.items.map((html) => `<li>${html}</li>`).join('');
      }
    });
  });

  // ========================================================================
  // SLIDE 4: LIVE 2-STEP SCAN + CARD SIMULATOR
  // ========================================================================
  const SIM_SCENARIOS = {
    self: {
      cardLabel: '校园教学卡 A · 已绑定有效卡',
      cardNo: '20260001',
      cardUid: 'UID ···· 2B16（与原收件人一致）',
      verdictClass: 'verdict-bar--self',
      verdictTitle: '事务提交成功 · 判定：本人取件（SELF）',
      verdictTime: '办理时长 4.433 秒',
      rows: [
        ['包裹状态（packages）', '在库（IN_STOCK）', '已出库（PICKED）', true],
        ['有效取件码', '8-2-1876', '已释放（NULL，可供新包裹复用）', true],
        ['取件流水（pickup_records）', '0 条', '新增 1 条 · 收件 20260001 / 取件 20260001', true],
        ['数据库事务结果', '等待刷卡核验', '原子提交（状态更新 + 流水 + 日志）', true]
      ],
      explain: '<strong>规则说明：</strong>扫码后不占用数据库行锁；刷卡瞬间在同一事务内复核包裹状态与版本，状态更新与写流水同成同败，杜绝二次有效取件。'
    },
    proxy: {
      cardLabel: '校园教学卡 B · 另一名同学的有效卡',
      cardNo: '20260002',
      cardUid: 'UID ···· 2915（触发代取记录）',
      verdictClass: 'verdict-bar--proxy',
      verdictTitle: '事务提交成功 · 判定：他人代取（PROXY）',
      verdictTime: '办理时长 3.310 秒',
      rows: [
        ['包裹状态（packages）', '在库（IN_STOCK）', '已出库（PICKED）', true],
        ['有效取件码', '8-2-1876', '已释放（NULL）', true],
        ['取件流水（pickup_records）', '0 条', '新增 1 条 · 原收件 20260001 / 实际取件 20260002', true],
        ['经办与卡片快照', '等待刷卡核验', '固化卡 B 的 UID 与当前经办员工（换卡不改历史）', true]
      ],
      explain: '<strong>规则说明：</strong>允许已绑定有效卡代取，系统自动将原收件人与实际刷卡人分开记录，完整回答「谁的件、谁来取、谁办理、何时取」。'
    },
    invalid: {
      cardLabel: '教学卡 C · 未绑定 / 已挂失卡片',
      cardNo: '未绑定学号',
      cardUid: 'UID ···· 9F04（无有效绑定关系）',
      verdictClass: 'verdict-bar--err',
      verdictTitle: '拦截拒绝 · 无效卡片禁止出库',
      verdictTime: '未写流水',
      rows: [
        ['包裹状态（packages）', '在库（IN_STOCK）', '在库（IN_STOCK，保持不变）', false],
        ['有效取件码', '8-2-1876', '8-2-1876（仍有效）', false],
        ['取件流水（pickup_records）', '0 条', '0 条（拒绝新增）', false],
        ['异常提示', '等待刷卡核验', '界面弹窗提示：未绑定或已挂失卡不可取件', true]
      ],
      explain: '<strong>规则说明：</strong>符合任务书「对无效码、重复操作和未匹配卡片应提示并拒绝提交」要求，挂失旧卡永久记录在 revoked_cards 中无法复用。'
    },
    conflict: {
      cardLabel: '扫码后中途被移库至 3-1 / 或已由他端出库',
      cardNo: 'version 已递增',
      cardUid: '快照版本不一致（并发保护触发）',
      verdictClass: 'verdict-bar--err',
      verdictTitle: '事务拦截回滚 · 拒绝过期快照 / 重复出库',
      verdictTime: '0 行生效',
      rows: [
        ['包裹状态（packages）', '已移库或已出库', '维持最新真实状态（不覆盖）', false],
        ['有效取件码', '旧快照 8-2-1876', '已失效（新码 3-1-5623 或已释放）', true],
        ['取件流水（pickup_records）', '原状态不变', '不新增重复流水（1 件最多 1 条有效流水）', false],
        ['数据库事务结果', '带版本条件更新', '受影响行数为 0 → 自动回滚并提示重新扫码', true]
      ],
      explain: '<strong>规则说明：</strong>每次移库都会递增包裹版本号（version）；两台终端同时领取同一包裹时，仅先提交的一笔生效，另一笔自动拒绝回滚。'
    }
  };

  const simBtns = Array.from(document.querySelectorAll('[data-sim]'));
  const simCardLabel = document.getElementById('simCardLabel');
  const simCardNo = document.getElementById('simCardNo');
  const simCardUid = document.getElementById('simCardUid');
  const simVerdict = document.getElementById('simVerdict');
  const simVerdictTitle = document.getElementById('simVerdictTitle');
  const simVerdictTime = document.getElementById('simVerdictTime');
  const simTableBody = document.getElementById('simTableBody');
  const simExplain = document.getElementById('simExplain');

  function renderSim(key) {
    const sc = SIM_SCENARIOS[key];
    if (!sc) return;
    simBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sim === key)));
    simCardLabel.textContent = sc.cardLabel;
    simCardNo.textContent = sc.cardNo;
    simCardUid.textContent = sc.cardUid;
    simVerdict.className = `verdict-bar ${sc.verdictClass}`;
    simVerdictTitle.textContent = sc.verdictTitle;
    simVerdictTime.textContent = sc.verdictTime;
    simTableBody.innerHTML = sc.rows.map(([label, before, after, changed]) => `
      <tr>
        <th scope="row">${label}</th>
        <td>${before}</td>
        <td${changed ? ' data-change="true"' : ''}>${after}</td>
      </tr>
    `).join('');
    simExplain.innerHTML = sc.explain;
  }

  simBtns.forEach((btn) => {
    btn.addEventListener('click', () => renderSim(btn.dataset.sim));
  });

  // ========================================================================
  // SLIDE 5: ACCESSIBLE TABS + RACK SWITCHER + ANALYTICS SUB-SWITCHER + LIGHTBOX
  // ========================================================================
  const tabButtons = Array.from(document.querySelectorAll('.demo-tab'));
  const tabPanels = Array.from(document.querySelectorAll('.demo-panel'));

  function selectTab(tab, moveFocus = false) {
    const targetId = tab.dataset.panel;
    tabButtons.forEach((t) => {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
    });
    tabPanels.forEach((p) => {
      p.hidden = p.id !== targetId;
    });
    if (moveFocus) {
      tab.focus();
      tab.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }

  tabButtons.forEach((tab, idx) => {
    tab.tabIndex = idx === 0 ? 0 : -1;
    tab.addEventListener('click', () => selectTab(tab, false));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        selectTab(tabButtons[(idx + 1) % tabButtons.length], true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        selectTab(tabButtons[(idx - 1 + tabButtons.length) % tabButtons.length], true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        selectTab(tabButtons[0], true);
      } else if (e.key === 'End') {
        e.preventDefault();
        selectTab(tabButtons[tabButtons.length - 1], true);
      }
    });
  });

  // Rack Evolution Switcher (Tab 2)
  const RACK_VIEWS = {
    r8: {
      src: 'assets/screenshots/02.png',
      cap: '三维透视货架分布 · 初始 8 架 × 3 层布局'
    },
    r12: {
      src: 'assets/screenshots/rack-twelve.png',
      cap: '动态扩容至 12 架 · 每排 4 架共三排齐整透视'
    },
    r13: {
      src: 'assets/screenshots/rack-thirteen.png',
      cap: '扩至 13 架并局部加高至 7 层 · 单架独立扩展不影响其他货架'
    },
    rfront: {
      src: 'assets/screenshots/rack-front-raised.png',
      cap: '前排 1 号架加高至 5 层 · 透视算法自动拉开排距保留后排视野'
    }
  };

  const rackBtns = Array.from(document.querySelectorAll('[data-rack]'));
  const rackPreviewBtn = document.getElementById('rackPreviewBtn');
  const rackPreviewImg = document.getElementById('rackPreviewImg');

  rackBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = RACK_VIEWS[btn.dataset.rack];
      if (!v) return;
      rackBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      rackPreviewImg.src = v.src;
      rackPreviewBtn.dataset.lightbox = v.src;
      rackPreviewBtn.dataset.caption = v.cap;
    });
  });

  // Analytics Sub-switcher (Tab 4)
  const statPills = Array.from(document.querySelectorAll('[data-stat-img]'));
  const statShotCard = document.getElementById('statShotCard');
  const statShotImg = document.getElementById('statShotImg');

  statPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const src = pill.dataset.statImg;
      const cap = pill.dataset.statCap;
      statPills.forEach((p) => p.setAttribute('aria-pressed', String(p === pill)));
      statShotImg.src = src;
      statShotCard.dataset.lightbox = src;
      statShotCard.dataset.caption = cap;
    });
  });

  // Lightbox click delegation
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-lightbox]');
    if (!trigger) return;
    const src = trigger.dataset.lightbox;
    const cap = trigger.dataset.caption || '界面高清预览';
    if (!src) return;
    lightboxImg.src = src;
    lightboxImg.alt = cap;
    lightboxTitle.textContent = cap;
    lightboxDialog.showModal();
  });

  // ========================================================================
  // SLIDE 7: INTERACTIVE LLM AGENT TOOL-CALLING & REPORT SIMULATOR
  // ========================================================================
  const AGENT_DEMOS = {
    shift: {
      title: 'Agent 结构化输出示例 · 排班分岗建议',
      tools: ['heat', 'flow'],
      s1: '近 7 天共监测到 3 个日内出入库双向重叠高峰时段，集中在工作日 12:00–13:00 及周五 18:00–20:00。',
      s2: '依据「取件时段热力图」与「出入库高峰重叠数据」，周五晚间出库量达日均峰值 1.8 倍，且同时伴随晚批次快递集中入库，单人柜台容易出现排队积压。',
      s3: '建议在午间 12:00 与周五 17:30 后增配 1 名专职入库人员，将「扫码入库」与「刷卡出库」分岗并行；平峰时段恢复单人值守，兼顾服务速度与人力成本。'
    },
    rack: {
      title: 'Agent 结构化输出示例 · 货架调整与滞留治理',
      tools: ['racks', 'overdue'],
      s1: '当前在库 23 件，其中超过 48 小时滞留件 13 件；多件收件人中存在跨架存放比例偏高的情况。',
      s2: '依据「在库与滞留统计」与「跨架分布数据」，部分超期包裹长期占用前排 1–4 号黄金货位，导致新到多件包裹被迫分散存放至后排不同货架，增加找件往返时间。',
      s3: '建议将超过 72 小时未取包裹集中移库至后排独立滞留层（自动更新取件码），释放前排空间；同时启用入库同收件人货位推荐，优先归集同一学生包裹。'
    },
    period: {
      title: 'Agent 结构化输出示例 · 跨周期取件效率对比',
      tools: ['rate', 'compare'],
      s1: '对比近 7 天与近 28 天统计周期：24 小时累计取件率由 43.6% 提升至 51.2%，48 小时累计取件率保持在 78% 以上。',
      s2: '依据「累计取件率统计」与「不同统计周期对比」，近一周前 24 小时履约速度明显加快，但 48–72 小时尾部长尾滞留仍占约两成，主要集中在周末批次。',
      s3: '建议每周一上午针对周末入库满 48 小时批次执行定向清点与提醒，保持货架周转率稳定；同时持续追踪下周期 24h 取件率变化验证效果。'
    }
  };

  const agentPromptBtns = Array.from(document.querySelectorAll('[data-agent-q]'));
  const agentToolChips = Array.from(document.querySelectorAll('[data-tool]'));
  const agentReportTitle = document.getElementById('agentReportTitle');
  const agentSec1 = document.getElementById('agentSec1');
  const agentSec2 = document.getElementById('agentSec2');
  const agentSec3 = document.getElementById('agentSec3');

  function renderAgentDemo(key) {
    const d = AGENT_DEMOS[key];
    if (!d) return;
    agentPromptBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.agentQ === key)));
    agentToolChips.forEach((c) => c.classList.toggle('is-called', d.tools.includes(c.dataset.tool)));
    if (agentReportTitle) agentReportTitle.textContent = d.title;
    if (agentSec1) agentSec1.textContent = d.s1;
    if (agentSec2) agentSec2.textContent = d.s2;
    if (agentSec3) agentSec3.textContent = d.s3;
  }

  agentPromptBtns.forEach((btn) => {
    btn.addEventListener('click', () => renderAgentDemo(btn.dataset.agentQ));
  });

  // ---------- Restore slide from URL hash on load ----------
  const hashMatch = window.location.hash.match(/^#slide-(\d+)$/);
  if (hashMatch) {
    goToSlide(Number(hashMatch[1]) - 1);
  } else {
    goToSlide(0);
  }
})();

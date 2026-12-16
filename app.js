(() => {
  const STORAGE_KEY = 'qshc_pco_workbook_v1';

  /** @type {Array<object>} */
  let masterItems = [];
  /** @type {Array<object>} */
  let usageRows = [];

  function getTemplateData() {
    return {
      masterItems: [
        {
          code: 'P-001',
          barcode: '471000100101',
          category: '環境用藥',
          name: '賽滅寧乳劑 (1L)',
          permit: '環署衛製字第XXXX號',
          batch: 'L2601A',
          expiry: '2028/05/01',
          unit: '瓶',
          opening: 20,
          purchased: 10,
          actual: 28
        },
        {
          code: 'P-002',
          barcode: '471000100102',
          category: '環境用藥',
          name: '芬普尼凝膠餌劑 (30g)',
          permit: '環署衛輸字第XXXX號',
          batch: 'B2512C',
          expiry: '2027/11/15',
          unit: '支',
          opening: 50,
          purchased: 0,
          actual: 45
        },
        {
          code: 'P-003',
          barcode: '471000100103',
          category: '環境用藥',
          name: '陶斯松微膠囊懸著劑 (1L)',
          permit: '環署衛製字第XXXX號',
          batch: 'T2603B',
          expiry: '2028/08/20',
          unit: '瓶',
          opening: 15,
          purchased: 5,
          actual: 20
        },
        {
          code: 'P-004',
          barcode: '471000100104',
          category: '環境用藥',
          name: '百利普芬粒劑 (1kg)',
          permit: '環署衛輸字第XXXX號',
          batch: 'P2602D',
          expiry: '2027/09/30',
          unit: '包',
          opening: 30,
          purchased: 0,
          actual: 30
        },
        {
          code: 'M-001',
          barcode: '471000200201',
          category: '一般耗材',
          name: '黏鼠板 (大片)',
          permit: '無',
          batch: '-',
          expiry: '-',
          unit: '片',
          opening: 200,
          purchased: 100,
          actual: 280
        },
        {
          code: 'M-002',
          barcode: '471000200202',
          category: '一般耗材',
          name: '蟑螂誘引屋',
          permit: '無',
          batch: '-',
          expiry: '-',
          unit: '個',
          opening: 150,
          purchased: 0,
          actual: 150
        },
        {
          code: 'E-001',
          barcode: '471000300301',
          category: '施作器材',
          name: '超低容量噴霧機 (ULV)',
          permit: '無',
          batch: 'SN-8821',
          expiry: '-',
          unit: '台',
          opening: 4,
          purchased: 0,
          actual: 4
        }
      ],
      usageRows: [
        {
          id: 'u-1',
          date: '2026/12/15',
          tech: '王小明',
          client: 'XX食品加工廠',
          itemCode: 'P-001',
          issued: 2.5,
          returned: 0.5,
          techConfirm: '王小明',
          warehouse: '陳小姐'
        },
        {
          id: 'u-2',
          date: '2026/12/15',
          tech: '李大華',
          client: 'OO社區大樓',
          itemCode: 'P-002',
          issued: 5,
          returned: 1,
          techConfirm: '李大華',
          warehouse: '陳小姐'
        },
        {
          id: 'u-3',
          date: '2026/12/15',
          tech: '王小明',
          client: 'XX食品加工廠',
          itemCode: 'M-001',
          issued: 25,
          returned: 5,
          techConfirm: '王小明',
          warehouse: '陳小姐'
        }
      ]
    };
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(val) {
    const n = Number(val) || 0;
    return n.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function fmtDiff(val) {
    const n = Number((Number(val) || 0).toFixed(4));
    if (n === 0) return '0';
    return `${n > 0 ? '+' : ''}${fmtNum(n)}`;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.masterItems) && Array.isArray(parsed.usageRows)) {
          masterItems = parsed.masterItems;
          usageRows = parsed.usageRows;
          return;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    const tpl = getTemplateData();
    masterItems = tpl.masterItems;
    usageRows = tpl.usageRows;
    saveState();
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ masterItems, usageRows }));
  }

  function findItemByCodeOrBarcode(input) {
    const q = String(input ?? '').trim();
    if (!q) return null;
    return (
      masterItems.find((i) => i.code === q) ||
      masterItems.find((i) => i.barcode && i.barcode === q) ||
      null
    );
  }

  /**
   * 相當於總表 K 欄公式：=SUMIFS(外勤每日領退料明細!$I$4:$I$200, 外勤每日領退料明細!$D$4:$D$200, A4)
   */
  function getNetUsageForCode(code) {
    return usageRows
      .filter((u) => u.itemCode === code)
      .reduce((sum, u) => sum + ((Number(u.issued) || 0) - (Number(u.returned) || 0)), 0);
  }

  function computeSummaryRow(item) {
    const opening = Number(item.opening) || 0;
    const purchased = Number(item.purchased) || 0;
    const netUsage = getNetUsageForCode(item.code);
    const bookBalance = opening + purchased - netUsage;
    const actual = Number(item.actual) || 0;
    const diff = actual - bookBalance;
    return { opening, purchased, netUsage, bookBalance, actual, diff };
  }

  function getCategoryBadgeClass(cat) {
    if (cat === '環境用藥') return 'badge-pesticide';
    if (cat === '一般耗材') return 'badge-consumable';
    return 'badge-equip';
  }

  function renderStats() {
    const pesticideCount = masterItems.filter((i) => i.category === '環境用藥').length;
    const discrepancyCount = masterItems.filter((i) => {
      const { diff } = computeSummaryRow(i);
      return Math.abs(diff) > 0.0001;
    }).length;

    document.getElementById('statTotalItems').textContent = masterItems.length;
    document.getElementById('statPesticides').textContent = pesticideCount;
    document.getElementById('statUsageRows').textContent = usageRows.length;
    document.getElementById('statDiscrepancy').textContent = discrepancyCount;
  }

  function renderSummaryTable() {
    const q = document.getElementById('summarySearch').value.trim().toLowerCase();
    const cat = document.getElementById('summaryCatFilter').value;
    const tbody = document.getElementById('summaryTbody');

    const filtered = masterItems.filter((item) => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (q) {
        const hay = [item.code, item.barcode, item.name, item.permit, item.batch]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="15" class="empty-cell">找不到符合條件的盤點品項。</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map((item) => {
        const calc = computeSummaryRow(item);
        const diffClass =
          calc.diff > 0.0001 ? 'diff-plus' : calc.diff < -0.0001 ? 'diff-minus' : 'diff-zero';

        return `
          <tr data-code="${escapeHtml(item.code)}">
            <td><strong>${escapeHtml(item.code)}</strong></td>
            <td>${escapeHtml(item.barcode || '-')}</td>
            <td><span class="badge ${getCategoryBadgeClass(item.category)}">${escapeHtml(item.category)}</span></td>
            <td>${escapeHtml(item.name)}</td>
            <td>${escapeHtml(item.permit || '無')}</td>
            <td>${escapeHtml(item.batch || '-')}</td>
            <td>${escapeHtml(item.expiry || '-')}</td>
            <td>${escapeHtml(item.unit)}</td>
            <td class="num">
              <input type="number" step="0.01" min="0" class="inline-num" data-field="opening" value="${item.opening}" />
            </td>
            <td class="num">
              <input type="number" step="0.01" min="0" class="inline-num" data-field="purchased" value="${item.purchased}" />
            </td>
            <td class="num calc-cell">${fmtNum(calc.netUsage)}</td>
            <td class="num calc-cell">${fmtNum(calc.bookBalance)}</td>
            <td class="num">
              <input type="number" step="0.01" min="0" class="inline-num" data-field="actual" value="${item.actual}" />
            </td>
            <td class="num calc-cell ${diffClass}">${fmtDiff(calc.diff)}</td>
            <td style="white-space:nowrap;">
              <button type="button" class="btn btn-outline btn-sm" data-action="edit-item">編輯</button>
              <button type="button" class="btn btn-danger-outline btn-sm" data-action="del-item">刪除</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderUsageTable() {
    const q = document.getElementById('usageSearch').value.trim().toLowerCase();
    const tbody = document.getElementById('usageTbody');

    const filtered = usageRows.filter((u) => {
      if (!q) return true;
      const item = findItemByCodeOrBarcode(u.itemCode);
      const hay = [u.date, u.tech, u.client, u.itemCode, item?.name || '', item?.batch || '']
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="12" class="empty-cell">尚無外勤每日領退料明細紀錄。</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map((u) => {
        const item = findItemByCodeOrBarcode(u.itemCode);
        const itemName = item ? item.name : '查無編號';
        const batch = item ? item.batch || '-' : '';
        const net = (Number(u.issued) || 0) - (Number(u.returned) || 0);

        return `
          <tr data-id="${escapeHtml(u.id)}">
            <td>${escapeHtml(u.date)}</td>
            <td>${escapeHtml(u.tech)}</td>
            <td>${escapeHtml(u.client)}</td>
            <td><strong>${escapeHtml(u.itemCode)}</strong></td>
            <td class="calc-cell">${escapeHtml(itemName)}</td>
            <td class="calc-cell">${escapeHtml(batch)}</td>
            <td class="num">${fmtNum(u.issued)}</td>
            <td class="num">${fmtNum(u.returned)}</td>
            <td class="num calc-cell">${fmtNum(net)}</td>
            <td>${escapeHtml(u.techConfirm || '')}</td>
            <td>${escapeHtml(u.warehouse || '')}</td>
            <td style="white-space:nowrap;">
              <button type="button" class="btn btn-outline btn-sm" data-action="edit-usage">編輯</button>
              <button type="button" class="btn btn-danger-outline btn-sm" data-action="del-usage">刪除</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderEpaTable() {
    const tbody = document.getElementById('epaTbody');
    const pesticides = masterItems.filter((i) => i.category === '環境用藥');

    if (pesticides.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9" class="empty-cell">總表中目前沒有「環境用藥」項目。</td></tr>';
      return;
    }

    tbody.innerHTML = pesticides
      .map((item) => {
        const opening = Number(item.opening) || 0;
        const purchased = Number(item.purchased) || 0;
        const actual = Number(item.actual) || 0;
        // 依範本公式：=I+J-M（上月結存量 + 本月購入量 - 實際盤點量）
        const actualUsed = opening + purchased - actual;

        return `
          <tr>
            <td class="calc-cell"><strong>${escapeHtml(item.code)}</strong></td>
            <td class="calc-cell">${escapeHtml(item.permit || '')}</td>
            <td class="calc-cell">${escapeHtml(item.name)}</td>
            <td class="calc-cell">${escapeHtml(item.batch || '-')}</td>
            <td class="calc-cell">${escapeHtml(item.expiry || '-')}</td>
            <td class="num calc-cell">${fmtNum(opening)}</td>
            <td class="num calc-cell">${fmtNum(purchased)}</td>
            <td class="num calc-cell">${fmtNum(actualUsed)}</td>
            <td class="num calc-cell">${fmtNum(actual)}</td>
          </tr>
        `;
      })
      .join('');
  }

  function renderDatalist() {
    const dl = document.getElementById('itemCodeOptions');
    dl.innerHTML = masterItems
      .map((i) => `<option value="${escapeHtml(i.code)}">${escapeHtml(i.name)} (${escapeHtml(i.barcode || '')})</option>`)
      .join('');
  }

  function renderAll() {
    renderStats();
    renderSummaryTable();
    renderUsageTable();
    renderEpaTable();
    renderDatalist();
  }

  function openModal(id) {
    document.getElementById(id).classList.add('open');
  }

  function closeModal(id) {
    document.getElementById(id).classList.remove('open');
  }

  function openItemModal(item = null) {
    document.getElementById('itemModalTitle').textContent = item ? `編輯品項：${item.code}` : '新增盤點品項';
    document.getElementById('editItemOrigCode').value = item ? item.code : '';
    document.getElementById('fCode').value = item ? item.code : '';
    document.getElementById('fBarcode').value = item ? item.barcode || '' : '';
    document.getElementById('fCategory').value = item ? item.category : '環境用藥';
    document.getElementById('fUnit').value = item ? item.unit : '瓶';
    document.getElementById('fName').value = item ? item.name : '';
    document.getElementById('fPermit').value = item ? item.permit || '' : '';
    document.getElementById('fBatch').value = item ? item.batch || '' : '';
    document.getElementById('fExpiry').value = item ? item.expiry || '' : '';
    document.getElementById('fOpening').value = item ? item.opening : 0;
    document.getElementById('fPurchased').value = item ? item.purchased : 0;
    document.getElementById('fActual').value = item ? item.actual : 0;
    openModal('itemModal');
  }

  function updateUsagePreview() {
    const val = document.getElementById('uItemCode').value;
    const item = findItemByCodeOrBarcode(val);
    document.getElementById('uAutoPreview').value = item
      ? `${item.name} ／ 批號：${item.batch || '-'}`
      : val.trim()
        ? '查無編號'
        : '';
  }

  function openUsageModal(row = null) {
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '/');
    document.getElementById('usageModalTitle').textContent = row ? '編輯領退料明細' : '登記外勤每日領退料明細';
    document.getElementById('editUsageId').value = row ? row.id : '';
    document.getElementById('uDate').value = row ? row.date : todayStr;
    document.getElementById('uTech').value = row ? row.tech : '';
    document.getElementById('uClient').value = row ? row.client : '';
    document.getElementById('uItemCode').value = row ? row.itemCode : '';
    document.getElementById('uIssued').value = row ? row.issued : 0;
    document.getElementById('uReturned').value = row ? row.returned : 0;
    document.getElementById('uTechConfirm').value = row ? row.techConfirm || '' : '';
    document.getElementById('uWarehouse').value = row ? row.warehouse || '' : '';
    updateUsagePreview();
    openModal('usageModal');
  }

  function downloadCsv(filename, headers, rows) {
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function bindEvents() {
    // 分頁切換
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        document.getElementById('tabSummary').classList.toggle('hidden', tab !== 'summary');
        document.getElementById('tabUsage').classList.toggle('hidden', tab !== 'usage');
        document.getElementById('tabEpa').classList.toggle('hidden', tab !== 'epa');
      });
    });

    // 篩選與搜尋
    document.getElementById('summarySearch').addEventListener('input', renderSummaryTable);
    document.getElementById('summaryCatFilter').addEventListener('change', renderSummaryTable);
    document.getElementById('usageSearch').addEventListener('input', renderUsageTable);

    // 總表欄位即時修改 (期初/本月進貨/實際盤點量)
    document.getElementById('summaryTbody').addEventListener('change', (e) => {
      const input = e.target.closest('input[data-field]');
      if (!input) return;
      const code = input.closest('tr')?.dataset.code;
      const item = masterItems.find((i) => i.code === code);
      if (!item) return;
      const val = Math.max(0, Number(input.value) || 0);
      item[input.dataset.field] = val;
      saveState();
      renderAll();
    });

    // 總表編輯/刪除按鈕
    document.getElementById('summaryTbody').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const code = btn.closest('tr')?.dataset.code;
      const item = masterItems.find((i) => i.code === code);
      if (!item) return;

      if (btn.dataset.action === 'edit-item') {
        openItemModal(item);
      } else if (btn.dataset.action === 'del-item') {
        if (!confirm(`確定要從總表刪除「${item.code} ${item.name}」嗎？`)) return;
        masterItems = masterItems.filter((i) => i.code !== code);
        saveState();
        renderAll();
      }
    });

    // 外勤明細編輯/刪除按鈕
    document.getElementById('usageTbody').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.closest('tr')?.dataset.id;
      const row = usageRows.find((u) => u.id === id);
      if (!row) return;

      if (btn.dataset.action === 'edit-usage') {
        openUsageModal(row);
      } else if (btn.dataset.action === 'del-usage') {
        if (!confirm('確定要刪除此筆領退料紀錄嗎？總表「外勤淨消耗」將同步重算。')) return;
        usageRows = usageRows.filter((u) => u.id !== id);
        saveState();
        renderAll();
      }
    });

    // Modal 開關
    document.getElementById('btnAddItem').addEventListener('click', () => openItemModal());
    document.getElementById('btnAddUsage').addEventListener('click', () => openUsageModal());
    document.getElementById('btnAddUsageInline').addEventListener('click', () => openUsageModal());
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('open');
      });
    });

    // 品項表單送出
    document.getElementById('itemForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const origCode = document.getElementById('editItemOrigCode').value;
      const newCode = document.getElementById('fCode').value.trim();

      if (!origCode && masterItems.some((i) => i.code === newCode)) {
        alert(`品項編號「${newCode}」已存在，請使用其他編號。`);
        return;
      }

      const payload = {
        code: newCode,
        barcode: document.getElementById('fBarcode').value.trim(),
        category: document.getElementById('fCategory').value,
        name: document.getElementById('fName').value.trim(),
        permit: document.getElementById('fPermit').value.trim() || '無',
        batch: document.getElementById('fBatch').value.trim() || '-',
        expiry: document.getElementById('fExpiry').value.trim() || '-',
        unit: document.getElementById('fUnit').value.trim(),
        opening: Number(document.getElementById('fOpening').value) || 0,
        purchased: Number(document.getElementById('fPurchased').value) || 0,
        actual: Number(document.getElementById('fActual').value) || 0
      };

      if (origCode) {
        const idx = masterItems.findIndex((i) => i.code === origCode);
        if (idx !== -1) masterItems[idx] = payload;
        if (origCode !== newCode) {
          usageRows.forEach((u) => {
            if (u.itemCode === origCode) u.itemCode = newCode;
          });
        }
      } else {
        masterItems.push(payload);
      }

      saveState();
      renderAll();
      closeModal('itemModal');
    });

    // 外勤領退料品項即時帶出預覽
    document.getElementById('uItemCode').addEventListener('input', updateUsagePreview);

    // 外勤領退料表單送出
    document.getElementById('usageForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('editUsageId').value;
      const rawCode = document.getElementById('uItemCode').value.trim();
      const matched = findItemByCodeOrBarcode(rawCode);
      const itemCode = matched ? matched.code : rawCode;

      const payload = {
        id: id || `u-${Date.now()}`,
        date: document.getElementById('uDate').value.trim(),
        tech: document.getElementById('uTech').value.trim(),
        client: document.getElementById('uClient').value.trim(),
        itemCode,
        issued: Number(document.getElementById('uIssued').value) || 0,
        returned: Number(document.getElementById('uReturned').value) || 0,
        techConfirm: document.getElementById('uTechConfirm').value.trim(),
        warehouse: document.getElementById('uWarehouse').value.trim()
      };

      if (id) {
        const idx = usageRows.findIndex((u) => u.id === id);
        if (idx !== -1) usageRows[idx] = payload;
      } else {
        usageRows.unshift(payload);
      }

      saveState();
      renderAll();
      closeModal('usageModal');
    });

    // 匯出 CSV
    document.getElementById('btnExportSummaryCsv').addEventListener('click', () => {
      const headers = ['品項編號', '條碼編號', '類別', '藥劑/耗材品名', '環境用藥許可證字號', '批號', '有效期限', '計量單位', '期初庫存 (A)', '本月進貨 (B)', '外勤淨消耗 (C)', '帳面結存 (A+B-C)', '實際盤點量 (D)', '盤盈虧 (D-帳面)'];
      const rows = masterItems.map((i) => {
        const c = computeSummaryRow(i);
        return [i.code, i.barcode, i.category, i.name, i.permit, i.batch, i.expiry, i.unit, c.opening, c.purchased, c.netUsage, c.bookBalance, c.actual, c.diff];
      });
      downloadCsv(`藥劑與耗材月底盤點總表_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    });

    document.getElementById('btnExportUsageCsv').addEventListener('click', () => {
      const headers = ['日期', '技術員姓名', '客戶/案場名稱', '品項編號', '藥劑/耗材品名', '批號', '領出數量', '餘藥退回量', '實際淨消耗量', '技術員確認', '倉管覆核'];
      const rows = usageRows.map((u) => {
        const item = findItemByCodeOrBarcode(u.itemCode);
        const net = (Number(u.issued) || 0) - (Number(u.returned) || 0);
        return [u.date, u.tech, u.client, u.itemCode, item?.name || '查無編號', item?.batch || '', u.issued, u.returned, net, u.techConfirm, u.warehouse];
      });
      downloadCsv(`外勤每日領退料明細_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    });

    document.getElementById('btnExportEpaCsv').addEventListener('click', () => {
      const headers = ['品項編號', '環境用藥許可證字號', '環境用藥名稱', '批號', '有效期限', '上月結存量', '本月購入量', '本月使用量 (依實際盤點核算)', '本月結存量 (實際盤點)'];
      const rows = masterItems
        .filter((i) => i.category === '環境用藥')
        .map((i) => {
          const op = Number(i.opening) || 0;
          const pu = Number(i.purchased) || 0;
          const ac = Number(i.actual) || 0;
          return [i.code, i.permit, i.name, i.batch, i.expiry, op, pu, op + pu - ac, ac];
        });
      downloadCsv(`環境部申報彙整檢核_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    });

    // JSON 備份與還原
    document.getElementById('btnBackupJson').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), masterItems, usageRows }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `泉旭病媒盤點系統備份_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('inputImportJson').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!Array.isArray(parsed.masterItems) || !Array.isArray(parsed.usageRows)) {
            alert('JSON 格式不正確。');
            return;
          }
          masterItems = parsed.masterItems;
          usageRows = parsed.usageRows;
          saveState();
          renderAll();
          alert('備份還原完成！');
        } catch {
          alert('讀取 JSON 失敗。');
        }
      };
      reader.readAsText(file, 'utf-8');
      e.target.value = '';
    });

    document.getElementById('btnResetSample').addEventListener('click', () => {
      if (!confirm('確定要重設為 Excel 範本預設資料嗎？')) return;
      const tpl = getTemplateData();
      masterItems = tpl.masterItems;
      usageRows = tpl.usageRows;
      saveState();
      renderAll();
    });
  }

  loadState();
  bindEvents();
  renderAll();
})();

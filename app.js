document.addEventListener('DOMContentLoaded', () => {

           // Apertura e chiusura schermata Flowchart
    const btnFlowchart = document.getElementById('btnFlowchart');
    const flowchartModal = document.getElementById('flowchartModal');
    const btnCloseFlowchart = document.getElementById('btnCloseFlowchart');

    if (btnFlowchart && flowchartModal && btnCloseFlowchart) {
        btnFlowchart.addEventListener('click', () => {
            flowchartModal.style.display = 'flex';
        });
        btnCloseFlowchart.addEventListener('click', () => {
            flowchartModal.style.display = 'none';
        });
        // Permette di chiudere anche premendo il tasto ESC sulla tastiera
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && flowchartModal.style.display === 'flex') {
                flowchartModal.style.display = 'none';
            }
        });
    }

    const form = document.getElementById('kpiForm');
    const btnReset = document.getElementById('btnReset');
    const btnClearHistory = document.getElementById('btnClearHistory');
    const selectMese = document.getElementById('selectMese');
    const dataInizio = document.getElementById('dataInizio');
    const dataFine = document.getElementById('dataFine');
    const oreTurno = document.getElementById('oreTurno');
    const daysCountBadge = document.getElementById('daysCountBadge');

    let history = JSON.parse(localStorage.getItem('chronomaint_v5')) || [];
    let currentChartMode = 'periodo';

    function formatDateIT(iso) {
        if (!iso) return '';
        const p = iso.split('-');
        const y = p.shift();
        const m = p.shift();
        const d = p.shift();
        return d + '/' + m + '/' + y;
    }



// --- GESTIONE MODALE FLOWCHART ---
function apriFlowchart() {
  const modal = document.getElementById('modalFlowchart');
  if (modal) modal.style.display = 'flex';
}

function chiudiFlowchart() {
  const modal = document.getElementById('modalFlowchart');
  if (modal) modal.style.display = 'none';
}

function chiudiSeFuori(event) {
  if (event.target.id === 'modalFlowchart') {
    chiudiFlowchart();
  }
}

// Chiude il flowchart anche premendo il tasto ESC
document.addEventListener('keydown', function(event) {
  if (event.key === 'Escape') {
    chiudiFlowchart();
  }
});


           





           
    function applyMonthSelection(ymStr) {
        if (!ymStr) return;
        const parts = ymStr.split('-');
        const y = Number(parts.shift());
        const m = Number(parts.shift());
        const last = new Date(y, m, 0).getDate();
        dataInizio.value = y + '-' + String(m).padStart(2, '0') + '-01';
        dataFine.value = y + '-' + String(m).padStart(2, '0') + '-' + String(last).padStart(2, '0');
        const nome = new Date(y, m - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
        document.getElementById('periodo').value = nome.charAt(0).toUpperCase() + nome.slice(1);
        updatePeriodHours();
    }

    function setToTodayMonth() {
        const now = new Date();
        const ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
        selectMese.value = ym;
        applyMonthSelection(ym);
    }

    function updatePeriodHours() {
        const start = new Date(dataInizio.value);
        const end = new Date(dataFine.value);
        const hDay = parseFloat(oreTurno.value) || 24;
        if (!isNaN(start) && !isNaN(end) && end >= start) {
            const days = Math.ceil(Math.abs(end - start) / 86400000) + 1;
            const tot = days * hDay;
            daysCountBadge.textContent = days + (days === 1 ? ' giorno (' : ' giorni (') + tot + ' h)';
            document.getElementById('tempoTotale').value = tot;
            calculateKPIs();
        }
    }

    selectMese.addEventListener('change', () => applyMonthSelection(selectMese.value));

    [dataInizio, dataFine, oreTurno].forEach(el => {
        el.addEventListener('change', () => {
            if (el !== oreTurno) {
                document.getElementById('periodo').value = formatDateIT(dataInizio.value) + ' - ' + formatDateIT(dataFine.value);
            }
            updatePeriodHours();
        });
    });

    document.querySelectorAll('#chartModeButtons button').forEach(btn => {
        btn.addEventListener('click', () => {
            currentChartMode = btn.dataset.mode;
            document.querySelectorAll('#chartModeButtons button').forEach(b => {
                const active = b.dataset.mode === currentChartMode;
                b.style.backgroundColor = active ? '#3b82f6' : '#0f172a';
                b.style.color = active ? '#ffffff' : '#94a3b8';
                b.style.borderColor = active ? '#3b82f6' : '#334155';
                
            });
            
            calculateKPIs();
        });
    });
    form.querySelectorAll('input').forEach(inp => inp.addEventListener('input', calculateKPIs));

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = calculateKPIs();
        history.unshift(data);
        localStorage.setItem('chronomaint_v5', JSON.stringify(history));
        renderHistory();
        updateChart(data);
    });

    btnReset.addEventListener('click', () => {
        setToTodayMonth();
        document.getElementById('numGuasti').value = 0;
        document.getElementById('oreRiparazione').value = 0;
        document.getElementById('oreFermoGuasto').value = 0;
        document.getElementById('numPreventive').value = 0;
        document.getElementById('orePreventiva').value = 0;
        document.getElementById('prestazione').value = 100;
        document.getElementById('qualita').value = 100;
        calculateKPIs();
    });

    btnClearHistory.addEventListener('click', () => {
        history = [];
        localStorage.removeItem('chronomaint_v5');
        renderHistory();
        updateChart(calculateKPIs());
    });


    btnClearHistory.addEventListener('click', () => {
        history = [];
        localStorage.removeItem('chronomaint_v5');
        renderHistory();
        updateChart(calculateKPIs());
    });

    // --- AGGIUNGI QUI IL PULSANTE VISTA PRESENTAZIONE ---
    const btnPresentation = document.getElementById('btnPresentation');
    const dashboardGrid = document.querySelector('.dashboard-grid');
    if (btnPresentation && dashboardGrid) {
        btnPresentation.addEventListener('click', () => {
            const isPres = dashboardGrid.classList.toggle('presentation-mode');
            btnPresentation.textContent = isPres ? '⚙️ Mostra Parametri' : '🖥️ Vista Presentazione';
            btnPresentation.style.background = isPres ? '#2563eb' : '#334155';
        });
    }


    
    function calculateKPIs() {
        const periodo = document.getElementById('periodo').value || 'Periodo';
        const intervallo = formatDateIT(dataInizio.value) + ' → ' + formatDateIT(dataFine.value);
        const tempoTotale = parseFloat(document.getElementById('tempoTotale').value) || 0;
        const numGuasti = parseInt(document.getElementById('numGuasti').value) || 0;
        const oreRiparazione = parseFloat(document.getElementById('oreRiparazione').value) || 0;
        const oreFermoGuasto = parseFloat(document.getElementById('oreFermoGuasto').value) || 0;
        const numPreventive = parseInt(document.getElementById('numPreventive').value) || 0;
        const orePreventiva = parseFloat(document.getElementById('orePreventiva').value) || 0;
        const prestazione = parseFloat(document.getElementById('prestazione').value) || 0;
        const qualita = parseFloat(document.getElementById('qualita').value) || 0;

        document.getElementById('periodBadge').textContent = periodo;

        const fermoTot = oreFermoGuasto + orePreventiva;
        const uptime = Math.max(0, tempoTotale - fermoTot);
        const totInt = numGuasti + numPreventive;

        const mtbf = numGuasti > 0 ? (tempoTotale - oreFermoGuasto) / numGuasti : tempoTotale;
        const mttr = numGuasti > 0 ? oreRiparazione / numGuasti : 0;
        const mttf = numGuasti > 0 ? uptime / numGuasti : uptime;
        const mdt = totInt > 0 ? fermoTot / totInt : 0;

        const disp = Math.min(100, Math.max(0, tempoTotale > 0 ? (uptime / tempoTotale) * 100 : 0));
        const oee = Math.min(100, Math.max(0, (disp / 100) * (prestazione / 100) * (qualita / 100) * 100));
        const incPrev = fermoTot > 0 ? (orePreventiva / fermoTot) * 100 : 0;

        document.getElementById('valMTBF').innerHTML = mtbf.toFixed(1) + ' <span>ore</span>';
        document.getElementById('valMTTR').innerHTML = mttr.toFixed(1) + ' <span>ore</span>';
        document.getElementById('valMTTF').innerHTML = mttf.toFixed(1) + ' <span>ore</span>';
        document.getElementById('valMDT').innerHTML = mdt.toFixed(1) + ' <span>ore</span>';

        document.getElementById('totInterventi').textContent = totInt;
        document.getElementById('oreUptime').textContent = uptime.toFixed(1) + ' h';
        document.getElementById('incidenzaPrev').textContent = incPrev.toFixed(1) + '%';

        const res = {
            periodo: periodo,
            intervallo: intervallo,
            isoDate: dataInizio.value,
            numGuasti: numGuasti,
            numPreventive: numPreventive,
            mtbf: mtbf.toFixed(1),
            mttr: mttr.toFixed(1),
            mttf: mttf.toFixed(1),
            mdt: mdt.toFixed(1),
            disponibilita: disp.toFixed(1),
            oee: oee.toFixed(1)
        };
        updateChart(res);
        return res;
    }
    function getGroupKeyAndLabel(item, mode) {
        let y = new Date().getFullYear();
        let m = new Date().getMonth() + 1;
        let d = new Date().getDate();

        if (item.isoDate && item.isoDate.includes('-')) {
            const p = item.isoDate.split('-');
            y = parseInt(p.shift(), 10);
            m = parseInt(p.shift(), 10);
            d = parseInt(p.shift(), 10) || 1;
        } else if (item.intervallo && item.intervallo.includes('/')) {
            const firstPart = item.intervallo.split('→').shift().trim();
            const p = firstPart.split('/');
            d = parseInt(p.shift(), 10) || d;
            m = parseInt(p.shift(), 10) || m;
            y = parseInt(p.shift(), 10) || y;
        }

        if (mode === 'settimana') {
            const dt = new Date(Date.UTC(y, m - 1, d));
            const dayNum = dt.getUTCDay() || 7;
            dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
            const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
            const weekNo = Math.ceil((((dt - yearStart) / 86400000) + 1) / 7);
            const weekYear = dt.getUTCFullYear();
            return { key: weekYear + '-W' + String(weekNo).padStart(2, '0'), label: 'Sett. ' + weekNo + ' (' + weekYear + ')' };
        }
        if (mode === 'mese') {
            const nome = new Date(y, m - 1, 1).toLocaleDateString('it-IT', { month: 'short', year: 'numeric' });
            return { key: y + '-' + String(m).padStart(2, '0'), label: nome.charAt(0).toUpperCase() + nome.slice(1) };
        }
        if (mode === 'trimestre') {
            const q = Math.ceil(m / 3);
            return { key: y + '-T' + q, label: q + '° Trim ' + y };
        }
        if (mode === 'semestre') {
            const s = m <= 6 ? 1 : 2;
            return { key: y + '-S' + s, label: s + '° Sem ' + y };
        }
        if (mode === 'anno') {
            return { key: String(y), label: 'Anno ' + y };
        }
        return { key: '', label: item.periodo };
    }

    function groupItems(rawItems, mode) {
        if (mode === 'periodo') return rawItems;
        const map = {};
        const order = [];

        rawItems.forEach(item => {
            const info = getGroupKeyAndLabel(item, mode);
            if (!map[info.key]) {
                map[info.key] = { periodo: info.label, count: 0, disponibilita: 0, oee: 0, mtbf: 0, mttf: 0, mttr: 0, mdt: 0 };
                order.push(info.key);
            }
            const g = map[info.key];
            g.count += 1;
            g.disponibilita += parseFloat(item.disponibilita) || 0;
            g.oee += parseFloat(item.oee) || 0;
            g.mtbf += parseFloat(item.mtbf) || 0;
            g.mttf += parseFloat(item.mttf) || 0;
            g.mttr += parseFloat(item.mttr) || 0;
            g.mdt += parseFloat(item.mdt) || 0;
        });

        return order.map(k => {
            const g = map[k];
            return {
                periodo: g.periodo,
                disponibilita: (g.disponibilita / g.count).toFixed(1),
                oee: (g.oee / g.count).toFixed(1),
                mtbf: (g.mtbf / g.count).toFixed(1),
                mttf: (g.mttf / g.count).toFixed(1),
                mttr: (g.mttr / g.count).toFixed(1),
                mdt: (g.mdt / g.count).toFixed(1)
            };
        });
    }

    function updateChart(currentData) {
        const wrapper = document.querySelector('.chart-wrapper');
        if (!wrapper) return;

        const rawItems = history.slice().reverse();
        rawItems.push(currentData);
        const items = groupItems(rawItems, currentChartMode);

        // Larghezza e altezza aumentate per una resa ottimale su portatile
        const W = 820, H = 340, padL = 46, padR = 52, padT = 24, padB = 68;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;
        const targetVal = 85;

        let maxHours = 10;
        items.forEach(item => {
            [parseFloat(item.mtbf) || 0, parseFloat(item.mttf) || 0, parseFloat(item.mttr) || 0, parseFloat(item.mdt) || 0].forEach(v => {
                if (v > maxHours) maxHours = v;
            });
        });
        maxHours = Math.ceil(maxHours / 10) * 10;

        const seriesList = [
            { key: 'disponibilita', label: 'Disp. (%)', color: '#10b981', axis: 'pct', unit: '%' },
            { key: 'oee', label: 'OEE/EOO (%)', color: '#38bdf8', axis: 'pct', unit: '%' },
            { key: 'mtbf', label: 'MTBF (h)', color: '#818cf8', axis: 'hrs', unit: 'h' },
            { key: 'mttf', label: 'MTTF (h)', color: '#a3e635', axis: 'hrs', unit: 'h' },
            { key: 'mttr', label: 'MTTR (h)', color: '#fb923c', axis: 'hrs', unit: 'h' },
            { key: 'mdt', label: 'MDT (h)', color: '#e879f9', axis: 'hrs', unit: 'h' }
        ];

        let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;overflow:visible;">';

        for (let step = 0; step <= 4; step++) {
            const pct = step * 25;
            const hrs = Math.round((step / 4) * maxHours);
            const y = padT + plotH - (pct / 100) * plotH;
            svg += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#334155" stroke-width="1"/>';
            svg += '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" fill="#94a3b8" font-size="10.5" text-anchor="end">' + pct + '%</text>';
            svg += '<text x="' + (W - padR + 8) + '" y="' + (y + 4) + '" fill="#94a3b8" font-size="10.5" text-anchor="start">' + hrs + 'h</text>';
        }

        svg += '<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (padT + plotH) + '" stroke="#64748b" stroke-width="1.5"/>';
        svg += '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="#64748b" stroke-width="1.5"/>';
        svg += '<line x1="' + (W - padR) + '" y1="' + padT + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="#64748b" stroke-width="1.5"/>';

        const yTarget = padT + plotH - (targetVal / 100) * plotH;
        svg += '<line x1="' + padL + '" y1="' + yTarget + '" x2="' + (W - padR) + '" y2="' + yTarget + '" stroke="#f8fafc" stroke-width="1.5" stroke-dasharray="5,4" opacity="0.75"/>';
        svg += '<text x="' + (padL + 6) + '" y="' + (yTarget - 5) + '" fill="#cbd5e1" font-size="10" font-weight="600">Target ' + targetVal + '%</text>';

        // Qui disegniamo le etichette sull'asse X evitando sovrapposizioni
        const count = items.length;
        const maxLabels = 8;
        const labelStep = count > maxLabels ? Math.ceil(count / maxLabels) : 1;

        items.forEach((item, idx) => {
            const x = count === 1 ? padL + plotW / 2 : padL + (idx / (count - 1)) * plotW;
            svg += '<line x1="' + x + '" y1="' + padT + '" x2="' + x + '" y2="' + (padT + plotH) + '" stroke="rgba(51,65,85,0.45)" stroke-width="1"/>';
            if (idx % labelStep === 0 || idx === count - 1) {
                const lbl = item.periodo.length > 16 ? item.periodo.slice(0, 15) + '…' : item.periodo;
                svg += '<text x="' + x + '" y="' + (padT + plotH + 14) + '" fill="#cbd5e1" font-size="11" text-anchor="end" transform="rotate(-25 ' + x + ' ' + (padT + plotH + 14) + ')">' + lbl + '</text>';
            }
        });

               seriesList.forEach(s => {
            let pts = '', dots = '';
            // Posizione verticale dell'etichetta: sopra per Disp e MTBF, sotto per MTTR e OEE, nascosta per le secondarie (visibile al passaggio mouse)
            const showText = ['disponibilita', 'mtbf', 'mttr'].includes(s.key);
            const yOffset = (s.key === 'mtbf') ? 14 : -9;

            items.forEach((item, idx) => {
                const x = count === 1 ? padL + plotW / 2 : padL + (idx / (count - 1)) * plotW;
                const raw = parseFloat(item[s.key]) || 0;
                const ratio = s.axis === 'pct' ? Math.min(100, Math.max(0, raw)) / 100 : Math.min(maxHours, Math.max(0, raw)) / maxHours;
                const y = padT + plotH - ratio * plotH;
                pts += (idx > 0 ? ' ' : '') + x.toFixed(1) + ',' + y.toFixed(1);
                dots += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.5" fill="' + s.color + '" stroke="#0f172a" stroke-width="1.2"><title>' + item.periodo + ' - ' + s.label + ': ' + raw + s.unit + '</title></circle>';
                
                // Mostra i numeri solo per Disp %, MTBF e MTTR (e sull'ultimo punto per tutte)
                if (showText) {
    dots += '<text x="' + x.toFixed(1) + '" y="' + (y + yOffset).toFixed(1) + '" fill="' + s.color + '" font-size="9.5" font-weight="700" text-anchor="middle">' + raw + s.unit + '</text>';
}

            });
            svg += '<g class="chart-series-' + s.key + '">';
            if (count > 1) svg += '<polyline fill="none" stroke="' + s.color + '" stroke-width="2.2" points="' + pts + '"/>';
            svg += dots + '</g>';
        });

        svg += '</svg>';

        let legend = '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:8px;font-size:11.5px;color:#e2e8f0;">';
        seriesList.forEach(s => {
            legend += '<label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0;"><input type="checkbox" checked data-series="' + s.key + '" style="width:auto;accent-color:' + s.color + ';cursor:pointer;"><span style="color:' + s.color + ';font-weight:700;">●―</span> ' + s.label + '</label>';
        });
        legend += '</div>';

        wrapper.style.height = 'auto';
        wrapper.innerHTML = svg + legend;
        wrapper.querySelectorAll('input[data-series]').forEach(cb => {
            cb.addEventListener('change', () => {
                const grp = wrapper.querySelector('.chart-series-' + cb.dataset.series);
                if (grp) grp.style.display = cb.checked ? 'inline' : 'none';
            });
        });
    }



    
    function renderHistory() {
        const tbody = document.getElementById('historyTableBody');
        if (!tbody) return;
        tbody.innerHTML = history.length === 0
            ? '<tr><td colspan="9" style="text-align:center;color:#94a3b8;">Nessun periodo salvato.</td></tr>'
            : history.map(i => '<tr><td><strong>' + i.periodo + '</strong></td><td style="color:#94a3b8;font-size:0.8rem;">' + i.intervallo + '</td><td>' + i.numGuasti + ' Guasti / ' + i.numPreventive + ' Prev.</td><td>' + i.mtbf + ' h</td><td>' + i.mttr + ' h</td><td>' + i.mttf + ' h</td><td>' + i.mdt + ' h</td><td><span style="color:#10b981;font-weight:600;">' + i.disponibilita + '%</span></td><td><span style="color:#38bdf8;font-weight:600;">' + i.oee + '%</span></td></tr>').join('');
    }

    setToTodayMonth();
    renderHistory();
    calculateKPIs();


    // Genera QR Code locale tramite libreria qrcode-generator (con fallback offline)
    const qrImg = document.getElementById('qrCodeImg');
    if (qrImg) {
        const pageUrl = window.location.href.startsWith('http') ? window.location.href : 'https://neveinabruzzo.github.io/ChronoMaint/';
        const script = document.createElement('script');
        script.src = 'https://cloudflare.com';
        script.onload = () => {
            const box = qrImg.parentElement;
            box.innerHTML = '';
            new QRCode(box, {
                text: pageUrl,
                width: 88,
                height: 88,
                colorDark: '#0f172a',
                colorLight: '#ffffff'
            });
        };
        document.head.appendChild(script);
    }
    // Generatore QR Code reale offline (zero dipendenze esterne)
    (function makeLocalQR() {
        const box = document.getElementById('qrBox');
        if (!box) return;
        const text = 'https://neveinabruzzo.github.io/ChronoMaint/';
        const size = 33;
        const m = new Int8Array(size * size).fill(-1);
        const setM = (r, c, v) => m.set(Array.of(v), r * size + c);
        const getM = (r, c) => m.at(r * size + c);

        function finder(r, c) {
            for (let i = -1; i <= 7; i++) {
                for (let j = -1; j <= 7; j++) {
                    if (r + i >= 0 && r + i < size && c + j >= 0 && c + j < size) {
                        const on = (i >= 0 && i <= 6 && (j === 0 || j === 6)) ||
                                   (j >= 0 && j <= 6 && (i === 0 || i === 6)) ||
                                   (i >= 2 && i <= 4 && j >= 2 && j <= 4);
                        setM(r + i, c + j, on ? 1 : 0);
                    }
                }
            }
        }
        finder(0, 0);
        finder(0, size - 7);
        finder(size - 7, 0);

        for (let i = -2; i <= 2; i++) {
            for (let j = -2; j <= 2; j++) {
                setM(26 + i, 26 + j, (Math.abs(i) === 2 || Math.abs(j) === 2 || (i === 0 && j === 0)) ? 1 : 0);
            }
        }
        for (let i = 8; i < size - 8; i++) {
            setM(i, 6, i % 2 === 0 ? 1 : 0);
            setM(6, i, i % 2 === 0 ? 1 : 0);
        }

        const fmt = '111011111000100'.split('').map(Number);
        for (let i = 0; i < 6; i++) {
            setM(8, i, fmt.at(i));
            setM(size - 1 - i, 8, fmt.at(i));
        }
        setM(8, 7, fmt.at(6));
        setM(size - 7, 8, fmt.at(6));
        setM(8, 8, fmt.at(7));
        setM(8, size - 8, fmt.at(7));
        setM(7, 8, fmt.at(8));
        setM(8, size - 7, fmt.at(8));
        for (let i = 0; i < 6; i++) {
            setM(5 - i, 8, fmt.at(9 + i));
            setM(8, size - 6 + i, fmt.at(9 + i));
        }
        setM(size - 8, 8, 1);

        const bytes = Array.of(
            0x40 | (text.length >> 4),
            ((text.length & 0xf) << 4) | (text.charCodeAt(0) >> 4)
        );
        for (let i = 0; i < text.length - 1; i++) {
            bytes.push(((text.charCodeAt(i) & 0xf) << 4) | (text.charCodeAt(i + 1) >> 4));
        }
        bytes.push((text.charCodeAt(text.length - 1) & 0xf) << 4);
        while (bytes.length < 80) {
            bytes.push(bytes.length % 2 === 0 ? 0xec : 0x11);
        }

        const exp = new Uint8Array(512);
        const log = new Uint8Array(256);
        for (let i = 0, x = 1; i < 255; i++) {
            exp.set(Array.of(x), i);
            exp.set(Array.of(x), i + 255);
            log.set(Array.of(i), x);
            x = (x << 1) ^ (x & 128 ? 0x11d : 0);
        }

        let gen = Array.of(1);
        for (let i = 0; i < 20; i++) {
            const nxt = new Array(gen.length + 1).fill(0);
            for (let j = 0; j < gen.length; j++) {
                nxt.splice(j, 1, nxt.at(j) ^ gen.at(j));
                nxt.splice(j + 1, 1, nxt.at(j + 1) ^ exp.at(log.at(gen.at(j)) + i));
            }
            gen = nxt;
        }

        const ecc = new Array(20).fill(0);
        for (const b of bytes) {
            const f = b ^ ecc.shift();
            ecc.push(0);
            if (f !== 0) {
                for (let j = 0; j < 20; j++) {
                    ecc.splice(j, 1, ecc.at(j) ^ exp.at(log.at(gen.at(j + 1)) + log.at(f)));
                }
            }
        }
        const all = bytes.concat(ecc);

        let bitIdx = 0;
        let up = true;
        for (let col = size - 1; col > 0; col -= 2) {
            if (col === 6) col--;
            for (let r = 0; r < size; r++) {
                const row = up ? size - 1 - r : r;
                for (let c = 0; c < 2; c++) {
                    if (getM(row, col - c) === -1) {
                        const bit = bitIdx < all.length * 8 ? (all.at(bitIdx >> 3) >> (7 - (bitIdx & 7))) & 1 : 0;
                        bitIdx++;
                        const mask = ((row + col - c) % 2 === 0) ? 1 : 0;
                        setM(row, col - c, bit ^ mask);
                    }
                }
            }
            up = !up;
        }

        let rects = '';
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (getM(r, c) === 1) {
                    rects += '<rect x="' + c + '" y="' + r + '" width="1" height="1"/>';
                }
            }
        }
        box.innerHTML = '<svg viewBox="0 0 ' + size + ' ' + size + '" width="84" height="84" shape-rendering="crispEdges"><rect width="' + size + '" height="' + size + '" fill="#fff"/><g fill="#0f172a">' + rects + '</g></svg>';
    })();





    
    // Esporta in Excel (CSV formato italiano con separatore ;)
    const btnExportExcel = document.getElementById('btnExportExcel');
    if (btnExportExcel) {
        btnExportExcel.addEventListener('click', () => {
            if (history.length === 0) {
                alert('Salva almeno un periodo prima di esportare in Excel.');
                return;
            }
            const headers = ['Periodo', 'Intervallo', 'DataISO', 'Guasti', 'Preventive', 'MTBF_h', 'MTTR_h', 'MTTF_h', 'MDT_h', 'Disponibilita_%', 'OEE_EOO_%'];
            const rows = history.map(i => [
                '"' + (i.periodo || '').replace(/"/g, '""') + '"',
                '"' + (i.intervallo || '') + '"',
                i.isoDate || '',
                i.numGuasti,
                i.numPreventive,
                String(i.mtbf).replace('.', ','),
                String(i.mttr).replace('.', ','),
                String(i.mttf).replace('.', ','),
                String(i.mdt).replace('.', ','),
                String(i.disponibilita).replace('.', ','),
                String(i.oee).replace('.', ',')
            ].join(';'));

            const csvContent = '\uFEFF' + headers.join(';') + '\n' + rows.join('\n');
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = 'ChronoMaint_KPI_' + new Date().toISOString().slice(0, 10) + '.csv';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    }

    // Importa da Excel (CSV)
    const btnImportExcel = document.getElementById('btnImportExcel');
    const excelFileInput = document.getElementById('excelFileInput');
    if (btnImportExcel && excelFileInput) {
        btnImportExcel.addEventListener('click', () => excelFileInput.click());

        excelFileInput.addEventListener('change', (e) => {
            const file = e.target.files.item(0);
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const lines = ev.target.result.split(/\r?\n/).filter(l => l.trim().length > 0);
                if (lines.length < 2) return;
                const sep = lines.at(0).includes(';') ? ';' : ',';
                const imported = [];

                for (let idx = 1; idx < lines.length; idx++) {
                    const cols = lines.at(idx).split(sep).map(c => c.replace(/^"|"$/g, '').trim());
                    if (cols.length >= 11) {
                        imported.push({
                            periodo: cols.at(0),
                            intervallo: cols.at(1),
                            isoDate: cols.at(2),
                            numGuasti: parseInt(cols.at(3), 10) || 0,
                            numPreventive: parseInt(cols.at(4), 10) || 0,
                            mtbf: parseFloat(cols.at(5).replace(',', '.')).toFixed(1),
                            mttr: parseFloat(cols.at(6).replace(',', '.')).toFixed(1),
                            mttf: parseFloat(cols.at(7).replace(',', '.')).toFixed(1),
                            mdt: parseFloat(cols.at(8).replace(',', '.')).toFixed(1),
                            disponibilita: parseFloat(cols.at(9).replace(',', '.')).toFixed(1),
                            oee: parseFloat(cols.at(10).replace(',', '.')).toFixed(1)
                        });
                    }
                }

                if (imported.length > 0) {
                    history = imported.concat(history);
                    localStorage.setItem('chronomaint_v5', JSON.stringify(history));
                    renderHistory();
                    calculateKPIs();
                    alert('Importati ' + imported.length + ' periodi con successo!');
                }
                excelFileInput.value = '';
            };
            reader.readAsText(file, 'UTF-8');
        });
    }
});

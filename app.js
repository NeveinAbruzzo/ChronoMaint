document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('kpiForm');
    const btnReset = document.getElementById('btnReset');
    const btnClearHistory = document.getElementById('btnClearHistory');
    const selectMese = document.getElementById('selectMese');
    const dataInizio = document.getElementById('dataInizio');
    const dataFine = document.getElementById('dataFine');
    const oreTurno = document.getElementById('oreTurno');
    const daysCountBadge = document.getElementById('daysCountBadge');

    let history = JSON.parse(localStorage.getItem('chronomaint_v5')) || [];

    function formatDateIT(iso) {
        if (!iso) return '';
        const p = iso.split('-');
        const y = p.shift();
        const m = p.shift();
        const d = p.shift();
        return d + '/' + m + '/' + y;
    }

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

    selectMese.addEventListener('change', () => {
        applyMonthSelection(selectMese.value);
    });

    [dataInizio, dataFine, oreTurno].forEach(el => {
        el.addEventListener('change', () => {
            if (el !== oreTurno) {
                document.getElementById('periodo').value = formatDateIT(dataInizio.value) + ' - ' + formatDateIT(dataFine.value);
            }
            updatePeriodHours();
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

        document.getElementById('valDisponibilita').textContent = disp.toFixed(1) + '%';
        document.getElementById('availBar').style.width = disp.toFixed(1) + '%';
        document.getElementById('valOEE').textContent = oee.toFixed(1) + '%';
        document.getElementById('oeeBar').style.width = oee.toFixed(1) + '%';

        document.getElementById('totInterventi').textContent = totInt;
        document.getElementById('oreUptime').textContent = uptime.toFixed(1) + ' h';
        document.getElementById('incidenzaPrev').textContent = incPrev.toFixed(1) + '%';

        const res = {
            periodo: periodo,
            intervallo: intervallo,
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
    function updateChart(currentData) {
        const wrapper = document.querySelector('.chart-wrapper');
        if (!wrapper) return;

        const items = history.slice().reverse();
        items.push({
            periodo: currentData.periodo + ' (Attuale)',
            disponibilita: currentData.disponibilita,
            oee: currentData.oee
        });

        const rowH = 54;
        const topPad = 26;
        const botPad = 24;
        const leftPad = 140;
        const rightPad = 45;
        const plotW = 470;
        const svgW = leftPad + plotW + rightPad;
        const svgH = topPad + items.length * rowH + botPad;

        let svg = '<svg viewBox="0 0 ' + svgW + ' ' + svgH + '" style="width:100%;height:auto;display:block;overflow:visible;">';

        for (let val = 0; val <= 100; val += 25) {
            const x = leftPad + (val / 100) * plotW;
            svg += '<line x1="' + x + '" y1="' + (topPad - 8) + '" x2="' + x + '" y2="' + (svgH - botPad) + '" stroke="#334155" stroke-dasharray="' + (val === 0 || val === 100 ? '0' : '3,3') + '" stroke-width="1"/>';
            svg += '<text x="' + x + '" y="' + (topPad - 13) + '" fill="#94a3b8" font-size="11" text-anchor="middle">' + val + '%</text>';
            svg += '<text x="' + x + '" y="' + (svgH - 6) + '" fill="#94a3b8" font-size="11" text-anchor="middle">' + val + '%</text>';
        }

        let ptsDisp = '';
        let ptsOee = '';

        items.forEach((item, idx) => {
            const y = topPad + idx * rowH + rowH / 2;
            const d = Math.min(100, Math.max(0, parseFloat(item.disponibilita) || 0));
            const o = Math.min(100, Math.max(0, parseFloat(item.oee) || 0));
            const xd = leftPad + (d / 100) * plotW;
            const xo = leftPad + (o / 100) * plotW;

            ptsDisp += (idx > 0 ? ' ' : '') + xd.toFixed(1) + ',' + y.toFixed(1);
            ptsOee += (idx > 0 ? ' ' : '') + xo.toFixed(1) + ',' + y.toFixed(1);

            svg += '<line x1="' + leftPad + '" y1="' + y + '" x2="' + (leftPad + plotW) + '" y2="' + y + '" stroke="rgba(51,65,85,0.4)" stroke-width="1"/>';
            const label = item.periodo.length > 20 ? item.periodo.slice(0, 19) + '…' : item.periodo;
            svg += '<text x="' + (leftPad - 10) + '" y="' + (y + 4) + '" fill="#e2e8f0" font-size="11.5" font-weight="500" text-anchor="end">' + label + '</text>';
        });

        if (items.length > 1) {
            svg += '<polyline fill="none" stroke="#10b981" stroke-width="2.5" points="' + ptsDisp + '"/>';
            svg += '<polyline fill="none" stroke="#38bdf8" stroke-width="2.5" points="' + ptsOee + '"/>';
        }

        items.forEach((item, idx) => {
            const y = topPad + idx * rowH + rowH / 2;
            const d = Math.min(100, Math.max(0, parseFloat(item.disponibilita) || 0));
            const o = Math.min(100, Math.max(0, parseFloat(item.oee) || 0));
            const xd = leftPad + (d / 100) * plotW;
            const xo = leftPad + (o / 100) * plotW;

            svg += '<circle cx="' + xd + '" cy="' + y + '" r="5" fill="#10b981" stroke="#0f172a" stroke-width="1.5"/>';
            svg += '<text x="' + (xd + 8) + '" y="' + (y - 6) + '" fill="#34d399" font-size="11" font-weight="700">' + d + '%</text>';

            svg += '<circle cx="' + xo + '" cy="' + y + '" r="5" fill="#38bdf8" stroke="#0f172a" stroke-width="1.5"/>';
            svg += '<text x="' + (xo + 8) + '" y="' + (y + 14) + '" fill="#38bdf8" font-size="11" font-weight="700">' + o + '%</text>';
        });

        svg += '</svg>';
        svg += '<div style="display:flex;justify-content:center;gap:20px;margin-top:10px;font-size:12px;color:#cbd5e1;"><span><b style="color:#10b981;">●―</b> Disponibilità (%)</span><span><b style="color:#38bdf8;">●―</b> OEE / EOO (%)</span></div>';

        wrapper.style.height = 'auto';
        wrapper.innerHTML = svg;
    }

    function renderHistory() {
        const tbody = document.getElementById('historyTableBody');
        if (!tbody) return;
        if (history.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:#94a3b8;">Nessun periodo salvato.</td></tr>';
            return;
        }
        tbody.innerHTML = history.map(i =>
            '<tr><td><strong>' + i.periodo + '</strong></td>' +
            '<td style="color:#94a3b8;font-size:0.8rem;">' + i.intervallo + '</td>' +
            '<td>' + i.numGuasti + ' Guasti / ' + i.numPreventive + ' Prev.</td>' +
            '<td>' + i.mtbf + ' h</td><td>' + i.mttr + ' h</td><td>' + i.mttf + ' h</td><td>' + i.mdt + ' h</td>' +
            '<td><span style="color:#10b981;font-weight:600;">' + i.disponibilita + '%</span></td>' +
            '<td><span style="color:#38bdf8;font-weight:600;">' + i.oee + '%</span></td></tr>'
        ).join('');
    }

    setToTodayMonth();
    renderHistory();
    calculateKPIs();
});

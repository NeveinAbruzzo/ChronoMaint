document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('kpiForm');
    const btnReset = document.getElementById('btnReset');
    const btnClearHistory = document.getElementById('btnClearHistory');
    const selectMese = document.getElementById('selectMese');
    const dataInizio = document.getElementById('dataInizio');
    const dataFine = document.getElementById('dataFine');
    const oreTurno = document.getElementById('oreTurno');
    const daysCountBadge = document.getElementById('daysCountBadge');

    let history = JSON.parse(localStorage.getItem('chronomaint_v4')) || [];

    function formatDateIT(iso) {
        if (!iso) return '';
        const p = iso.split('-');
        const y = p.shift();
        const m = p.shift();
        const d = p.shift();
        return d + '/' + m + '/' + y;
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
        if (!selectMese.value) return;
        const parts = selectMese.value.split('-');
        const y = Number(parts.shift());
        const m = Number(parts.shift());
        const last = new Date(y, m, 0).getDate();
        dataInizio.value = y + '-' + String(m).padStart(2, '0') + '-01';
        dataFine.value = y + '-' + String(m).padStart(2, '0') + '-' + String(last).padStart(2, '0');
        const nome = new Date(y, m - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
        document.getElementById('periodo').value = nome.charAt(0).toUpperCase() + nome.slice(1);
        updatePeriodHours();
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
        localStorage.setItem('chronomaint_v4', JSON.stringify(history));
        renderHistory();
        updateChart(data);
    });

    btnReset.addEventListener('click', () => {
        form.reset();
        selectMese.value = '2026-11';
        dataInizio.value = '2026-11-01';
        dataFine.value = '2026-11-30';
        updatePeriodHours();
    });

    btnClearHistory.addEventListener('click', () => {
        history = [];
        localStorage.removeItem('chronomaint_v4');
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

        let html = '<div style="display:flex;align-items:flex-end;gap:16px;height:185px;padding:24px 8px 4px;overflow-x:auto;border-bottom:1px solid #334155;">';
        items.forEach(item => {
            const d = Math.min(100, Math.max(0, parseFloat(item.disponibilita) || 0));
            const o = Math.min(100, Math.max(0, parseFloat(item.oee) || 0));
            html += '<div style="flex:1;min-width:95px;display:flex;flex-direction:column;align-items:center;height:100%;">' +
                '<div style="flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center;gap:8px;">' +
                    '<div style="width:24px;height:' + d + '%;background:#10b981;border-radius:5px 5px 0 0;position:relative;">' +
                        '<span style="position:absolute;top:-18px;left:50%;transform:translateX(-50%);font-size:10px;color:#34d399;font-weight:700;">' + d + '%</span>' +
                    '</div>' +
                    '<div style="width:24px;height:' + o + '%;background:#38bdf8;border-radius:5px 5px 0 0;position:relative;">' +
                        '<span style="position:absolute;top:-18px;left:50%;transform:translateX(-50%);font-size:10px;color:#38bdf8;font-weight:700;">' + o + '%</span>' +
                    '</div>' +
                '</div>' +
                '<div style="font-size:11px;color:#cbd5e1;margin-top:6px;white-space:nowrap;">' + item.periodo + '</div>' +
            '</div>';
        });
        html += '</div><div style="display:flex;justify-content:center;gap:18px;margin-top:8px;font-size:12px;color:#cbd5e1;"><span><b style="color:#10b981;">■</b> Disponibilità</span><span><b style="color:#38bdf8;">■</b> OEE / EOO</span></div>';
        wrapper.style.height = 'auto';
        wrapper.innerHTML = html;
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

    renderHistory();
    calculateKPIs();
});

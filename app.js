document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('kpiForm');
    const inputs = form.querySelectorAll('input');
    const btnReset = document.getElementById('btnReset');
    const btnClearHistory = document.getElementById('btnClearHistory');

    const selectMese = document.getElementById('selectMese');
    const dataInizio = document.getElementById('dataInizio');
    const dataFine = document.getElementById('dataFine');
    const oreTurno = document.getElementById('oreTurno');
    const daysCountBadge = document.getElementById('daysCountBadge');

    let history = JSON.parse(localStorage.getItem('chronomaint_history_v2')) || [];
    let kpiChart = null;

    selectMese.addEventListener('change', () => {
        if (!selectMese.value) return;
        const [year, month] = selectMese.value.split('-').map(Number);
        const firstDay = `${year}-${String(month).padStart(2, '0')}-01`;
        const lastDayNum = new Date(year, month, 0).getDate();
        const lastDay = `${year}-${String(month).padStart(2, '0')}-${String(lastDayNum).padStart(2, '0')}`;

        dataInizio.value = firstDay;
        dataFine.value = lastDay;

        const dateObj = new Date(year, month - 1, 1);
        const nomeMese = dateObj.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
        const nomeFormattato = nomeMese.charAt(0).toUpperCase() + nomeMese.slice(1);
        document.getElementById('periodo').value = nomeFormattato;

        updatePeriodHours();
    });

    [dataInizio, dataFine, oreTurno].forEach(el => {
        el.addEventListener('change', () => {
            if (el === dataInizio || el === dataFine) {
                const startStr = formatDateIT(dataInizio.value);
                const endStr = formatDateIT(dataFine.value);
                if (startStr && endStr) {
                    document.getElementById('periodo').value = `${startStr} - ${endStr}`;
                }
            }
            updatePeriodHours();
        });
    });

    function formatDateIT(isoDate) {
        if (!isoDate) return '';
        const [y, m, d] = isoDate.split('-');
        return `${d}/${m}/${y}`;
    }

    function updatePeriodHours() {
        const start = new Date(dataInizio.value);
        const end = new Date(dataFine.value);
        const hoursPerDay = parseFloat(oreTurno.value) || 24;

        if (!isNaN(start) && !isNaN(end) && end >= start) {
            const diffTime = Math.abs(end - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
            const totalHours = diffDays * hoursPerDay;

            daysCountBadge.textContent = `${diffDays} ${diffDays === 1 ? 'giorno' : 'giorni'} (${totalHours} h)`;
            document.getElementById('tempoTotale').value = totalHours;
            calculateKPIs();
        }
    }
    inputs.forEach(input => {
        input.addEventListener('input', calculateKPIs);
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = calculateKPIs();
        history.unshift(data);
        localStorage.setItem('chronomaint_history_v2', JSON.stringify(history));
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
        localStorage.removeItem('chronomaint_history_v2');
        renderHistory();
        const current = calculateKPIs();
        updateChart(current);
    });

    function calculateKPIs() {
        const periodo = document.getElementById('periodo').value || 'Periodo';
        const intervallo = `${formatDateIT(dataInizio.value)} → ${formatDateIT(dataFine.value)}`;
        const tempoTotale = parseFloat(document.getElementById('tempoTotale').value) || 0;
        const numGuasti = parseInt(document.getElementById('numGuasti').value) || 0;
        const oreRiparazione = parseFloat(document.getElementById('oreRiparazione').value) || 0;
        const oreFermoGuasto = parseFloat(document.getElementById('oreFermoGuasto').value) || 0;
        const numPreventive = parseInt(document.getElementById('numPreventive').value) || 0;
        const orePreventiva = parseFloat(document.getElementById('orePreventiva').value) || 0;
        const prestazione = parseFloat(document.getElementById('prestazione').value) || 0;
        const qualita = parseFloat(document.getElementById('qualita').value) || 0;

        document.getElementById('periodBadge').textContent = periodo;

        const oreFermoComplessivo = oreFermoGuasto + orePreventiva;
        const oreUptime = Math.max(0, tempoTotale - oreFermoComplessivo);
        const totInterventi = numGuasti + numPreventive;

        const mtbf = numGuasti > 0 ? (tempoTotale - oreFermoGuasto) / numGuasti : tempoTotale;
        const mttr = numGuasti > 0 ? oreRiparazione / numGuasti : 0;
        const mttf = numGuasti > 0 ? oreUptime / numGuasti : oreUptime;
        const mdt = totInterventi > 0 ? oreFermoComplessivo / totInterventi : 0;

        const disponibilita = tempoTotale > 0 ? (oreUptime / tempoTotale) * 100 : 0;
        const dispClamped = Math.min(100, Math.max(0, disponibilita));

        const oee = (dispClamped / 100) * (prestazione / 100) * (qualita / 100) * 100;
        const oeeClamped = Math.min(100, Math.max(0, oee));

        const incidenzaPrev = oreFermoComplessivo > 0 ? (orePreventiva / oreFermoComplessivo) * 100 : 0;

        document.getElementById('valMTBF').innerHTML = `${mtbf.toFixed(1)} <span>ore</span>`;
        document.getElementById('valMTTR').innerHTML = `${mttr.toFixed(1)} <span>ore</span>`;
        document.getElementById('valMTTF').innerHTML = `${mttf.toFixed(1)} <span>ore</span>`;
        document.getElementById('valMDT').innerHTML = `${mdt.toFixed(1)} <span>ore</span>`;

        document.getElementById('valDisponibilita').textContent = `${dispClamped.toFixed(1)}%`;
        document.getElementById('availBar').style.width = `${dispClamped.toFixed(1)}%`;

        document.getElementById('valOEE').textContent = `${oeeClamped.toFixed(1)}%`;
        document.getElementById('oeeBar').style.width = `${oeeClamped.toFixed(1)}%`;

        document.getElementById('totInterventi').textContent = totInterventi;
        document.getElementById('oreUptime').textContent = `${oreUptime.toFixed(1)} h`;
        document.getElementById('incidenzaPrev').textContent = `${incidenzaPrev.toFixed(1)}%`;

        const currentData = {
            periodo,
            intervallo,
            numGuasti,
            numPreventive,
            mtbf: mtbf.toFixed(1),
            mttr: mttr.toFixed(1),
            mttf: mttf.toFixed(1),
            mdt: mdt.toFixed(1),
            disponibilita: dispClamped.toFixed(1),
            oee: oeeClamped.toFixed(1)
        };

        updateChart(currentData);
        return currentData;
    }


    function updateChart(currentData) {
        const wrapper = document.querySelector('.chart-wrapper');
        if (!wrapper) return;

        const savedReversed = [...history].reverse();
        const items = [
            ...savedReversed,
            { ...currentData, periodo: currentData.periodo + ' (Attuale)' }
        ];

        let html = '<div style="display:flex; align-items:flex-end; gap:16px; height:100%; padding:24px 10px 6px 10px; overflow-x:auto; border-bottom:1px solid #334155;">';

        items.forEach(item => {
            const disp = Math.min(100, Math.max(0, parseFloat(item.disponibilita) || 0));
            const oee = Math.min(100, Math.max(0, parseFloat(item.oee) || 0));

            html += `
                <div style="flex:1; min-width:95px; display:flex; flex-direction:column; align-items:center; height:100%;">
                    <div style="flex:1; width:100%; display:flex; align-items:flex-end; justify-content:center; gap:8px;">
                        <div style="width:24px; height:${disp}%; background:linear-gradient(180deg, #10b981, #059669); border-radius:6px 6px 0 0; position:relative; transition:height 0.3s;">
                            <span style="position:absolute; top:-20px; left:50%; transform:translateX(-50%); font-size:11px; color:#34d399; font-weight:700;">${disp}%</span>
                        </div>
                        <div style="width:24px; height:${oee}%; background:linear-gradient(180deg, #38bdf8, #0284c7); border-radius:6px 6px 0 0; position:relative; transition:height 0.3s;">
                            <span style="position:absolute; top:-20px; left:50%; transform:translateX(-50%); font-size:11px; color:#38bdf8; font-weight:700;">${oee}%</span>
                        </div>
                    </div>
                    <div style="font-size:11px; color:#cbd5e1; margin-top:8px; text-align:center; white-space:nowrap;">${item.periodo}</div>
                </div>
            `;
        });

        html += '</div>';
        html += '<div style="display:flex; justify-content:center; gap:20px; margin-top:10px; font-size:12px; color:#cbd5e1;">';
        html += '<span><strong style="color:#10b981;">■</strong> Disponibilità (%)</span>';
        html += '<span><strong style="color:#38bdf8;">■</strong> OEE / EOO (%)</span>';
        html += '</div>';

        wrapper.style.height = '235px';
        wrapper.innerHTML = html;
    }







    
        const tbody = document.getElementById('historyTableBody');
        tbody.innerHTML = '';

        if (history.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:#94a3b8;">Nessun periodo salvato. Salva i dati per confrontare i mesi nel grafico.</td></tr>`;
            return;
        }

        history.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${item.periodo}</strong></td>
                <td style="color:#94a3b8; font-size:0.8rem;">${item.intervallo || '-'}</td>
                <td>${item.numGuasti} Guasti / ${item.numPreventive} Prev.</td>
                <td>${item.mtbf} h</td>
                <td>${item.mttr} h</td>
                <td>${item.mttf} h</td>
                <td>${item.mdt} h</td>
                <td><span style="color:#10b981; font-weight:600;">${item.disponibilita}%</span></td>
                <td><span style="color:#38bdf8; font-weight:600;">${item.oee}%</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    renderHistory();
    calculateKPIs();
});

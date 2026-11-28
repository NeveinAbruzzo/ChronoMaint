document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('kpiForm');
    const inputs = form.querySelectorAll('input');
    const btnReset = document.getElementById('btnReset');
    const btnClearHistory = document.getElementById('btnClearHistory');

    // Carica storico salvato
    let history = JSON.parse(localStorage.getItem('chronomaint_history')) || [];
    renderHistory();

    // Calcola in tempo reale ad ogni modifica
    inputs.forEach(input => {
        input.addEventListener('input', calculateKPIs);
    });

    // Salva nello storico al submit
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = calculateKPIs();
        history.unshift(data);
        localStorage.setItem('chronomaint_history', JSON.stringify(history));
        renderHistory();
    });

    // Reset campi
    btnReset.addEventListener('click', () => {
        form.reset();
        calculateKPIs();
    });

    // Svuota storico
    btnClearHistory.addEventListener('click', () => {
        history = [];
        localStorage.removeItem('chronomaint_history');
        renderHistory();
    });

    function calculateKPIs() {
        const periodo = document.getElementById('periodo').value || 'Periodo senza nome';
        const tempoTotale = parseFloat(document.getElementById('tempoTotale').value) || 0;
        const numGuasti = parseInt(document.getElementById('numGuasti').value) || 0;
        const oreRiparazione = parseFloat(document.getElementById('oreRiparazione').value) || 0;
        const oreFermoGuasto = parseFloat(document.getElementById('oreFermoGuasto').value) || 0;
        const numPreventive = parseInt(document.getElementById('numPreventive').value) || 0;
        const orePreventiva = parseFloat(document.getElementById('orePreventiva').value) || 0;
        const prestazione = parseFloat(document.getElementById('prestazione').value) || 0;
        const qualita = parseFloat(document.getElementById('qualita').value) || 0;

        document.getElementById('periodBadge').textContent = periodo;

        // Calcoli tempi
        const oreFermoComplessivo = oreFermoGuasto + orePreventiva;
        const oreUptime = Math.max(0, tempoTotale - oreFermoComplessivo);
        const totInterventi = numGuasti + numPreventive;

        // 1. MTBF (Mean Time Between Failures)
        const mtbf = numGuasti > 0 ? (tempoTotale - oreFermoGuasto) / numGuasti : tempoTotale;

        // 2. MTTR (Mean Time To Repair)
        const mttr = numGuasti > 0 ? oreRiparazione / numGuasti : 0;

        // 3. MTTF (Mean Time To Failure)
        const mttf = numGuasti > 0 ? oreUptime / numGuasti : oreUptime;

        // 4. MDT (Mean Down Time)
        const mdt = totInterventi > 0 ? oreFermoComplessivo / totInterventi : 0;

        // Disponibilità Operativa (%)
        const disponibilita = tempoTotale > 0 ? (oreUptime / tempoTotale) * 100 : 0;
        const dispClamped = Math.min(100, Math.max(0, disponibilita));

        // 5. OEE / EOO (Disponibilità * Prestazione * Qualità)
        const oee = (dispClamped / 100) * (prestazione / 100) * (qualita / 100) * 100;
        const oeeClamped = Math.min(100, Math.max(0, oee));

        // Incidenza Preventiva sul totale ore manutenzione
        const incidenzaPrev = oreFermoComplessivo > 0 ? (orePreventiva / oreFermoComplessivo) * 100 : 0;

        // Aggiorna UI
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

        return {
            periodo,
            numGuasti,
            numPreventive,
            mtbf: mtbf.toFixed(1),
            mttr: mttr.toFixed(1),
            mttf: mttf.toFixed(1),
            mdt: mdt.toFixed(1),
            disponibilita: dispClamped.toFixed(1),
            oee: oeeClamped.toFixed(1)
        };
    }

    function renderHistory() {
        const tbody = document.getElementById('historyTableBody');
        tbody.innerHTML = '';

        if (history.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:#94a3b8;">Nessun periodo salvato. Compila i dati e clicca su "Aggiorna e Salva".</td></tr>`;
            return;
        }

        history.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${item.periodo}</strong></td>
                <td>${item.numGuasti} Guasti / ${item.numPreventive} Prev.</td>
                <td>${item.mtbf} h</td>
                <td>${item.mttr} h</td>
                <td>${item.mttf} h</td>
                <td>${item.mdt} h</td>
                <td><span style="color:#10b981; font-weight:600;">${item.disponibilita}%</span></td>
                <td><span style="color:#38bdf8; font-weight:600;">${item.oee || '-'}%</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Calcolo iniziale all'avvio
    calculateKPIs();
});

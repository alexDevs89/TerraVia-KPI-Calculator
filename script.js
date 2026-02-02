let chart = null;
let currentLang = 'pt'; 

const texts = {
    de: {
        title: "TerraVia KPI Rechner", subtitle: "B2B · Preis · Steuern · Break-even",
        inputs: "Eingaben", results: "Ergebnisse", calculate: "Berechnen", save: "Speichern",
        cogs: "Einkaufspreis pro Einheit (R$)", fixedCosts: "Fixkosten pro Monat (R$)",
        targetMargin: "Zielmarge (%)", priceFrom: "Preis von – netto (R$)",
        priceTo: "Preis bis – netto (R$)", priceStep: "Preisschritt (R$)",
        icms: "ICMS-Satz", savedProducts: "Gespeicherte Produkte", 
        load: "Laden", delete: "Löschen", pdfExport: "📄 PDF Export",
        headers: ["Netto", "Brutto", "ICMS", "PIS", "COFINS", "Erlös", "Marge R$", "Marge %", "BE"],
        axisX: "Preis (R$)", axisY: "Einheiten (Break-even)",
        tooltips: {
            cogs: "Netto-Einkaufspreis ohne Steuern.", fixedCosts: "Summe aller monatlichen Fixkosten.",
            targetMargin: "Gewünschte Rentabilität.", priceFrom: "Untere Preisgrenze netto.",
            priceTo: "Obere Preisgrenze netto.", priceStep: "Intervall der Preisschritte.",
            icms: "Satz der Umsatzsteuer (ICMS).", netto: "Basispreis ohne Steuer.",
            brutto: "Preis inkl. ICMS.", icmsVal: "Steuerbetrag ICMS.", pis: "Beitrag PIS.",
            cofins: "Beitrag COFINS.", revenue: "Erlös nach allen Steuern.",
            mVal: "Gewinn pro Stück.", mPct: "Prozentuale Marge.", be: "Break-even Menge."
        }
    },
    pt: {
        title: "Calculadora de KPI TerraVia", subtitle: "B2B · Preço · Impostos · Break-even",
        inputs: "Entradas", results: "Resultados", calculate: "Calcular", save: "Salvar",
        cogs: "Preço de Custo (R$)", fixedCosts: "Custos Fixos Mensais (R$)",
        targetMargin: "Margem Alvo (%)", priceFrom: "Preço De – Líquido (R$)",
        priceTo: "Preço Até – Líquido (R$)", priceStep: "Incremento (R$)",
        icms: "Alíquota ICMS", savedProducts: "Produtos Salvos", 
        load: "Carregar", delete: "Excluir", pdfExport: "📄 Exportar PDF",
        headers: ["Líquido", "Bruto", "ICMS", "PIS", "COFINS", "Receita", "Margem R$", "Margem %", "PE"],
        axisX: "Preço (R$)", axisY: "Unidades (Ponto de Equilíbrio)",
        tooltips: {
            cogs: "Preço de compra líquido.", fixedCosts: "Custos fixos totais.",
            targetMargin: "Rentabilidade desejada.", priceFrom: "Preço inicial líquido.",
            priceTo: "Preço final líquido.", priceStep: "Passo de aumento.",
            icms: "Taxa de ICMS aplicada.", netto: "Preço base sem impostos.",
            brutto: "Preço com ICMS.", icmsVal: "Valor do ICMS.", pis: "Valor PIS.",
            cofins: "Valor COFINS.", revenue: "Receita após impostos.",
            mVal: "Lucro por unidade.", mPct: "Margem percentual.", be: "Ponto de equilíbrio."
        }
    }
};

function setLang(lang) {
    currentLang = lang;
    document.querySelectorAll("[data-i18n]").forEach(el => {
        const key = el.dataset.i18n;
        if(texts[lang][key]) el.textContent = texts[lang][key];
    });
    
    document.getElementById('lang-de').classList.toggle('active', lang === 'de');
    document.getElementById('lang-pt').classList.toggle('active', lang === 'pt');
    
    calculate();
    renderSaved();
}

function calculate() {
    const cogs = Number(document.getElementById("cogs").value);
    const fixed = Number(document.getElementById("fixedCosts").value);
    const target = Number(document.getElementById("targetMargin").value) / 100;
    const from = Number(document.getElementById("priceFrom").value);
    const to = Number(document.getElementById("priceTo").value);
    const step = Number(document.getElementById("priceStep").value);
    const icmsRate = Number(document.getElementById("icms").value);

    const rows = [];
    const labels = [];
    const dataBE = [];
    const tKeys = ["netto", "brutto", "icmsVal", "pis", "cofins", "revenue", "mVal", "mPct", "be"];

    for (let p = from; p <= to; p += step) {
        const icmsVal = p * icmsRate;
        const brutto = p + icmsVal;
        const pisVal = p * 0.0165;
        const cofinsVal = p * 0.076;
        const revenue = p - icmsVal - pisVal - cofinsVal;
        const marginVal = revenue - cogs;
        
        if (marginVal > 0) {
            const mPct = (marginVal / p) * 100;
            const be = Math.ceil(fixed / marginVal);
            labels.push(p.toFixed(0));
            dataBE.push(be);

            rows.push(`<tr class="${mPct >= (target*100) ? 'row-good' : 'row-bad'}">
                <td>${p.toFixed(2)}</td><td>${brutto.toFixed(2)}</td><td>${icmsVal.toFixed(2)}</td>
                <td>${pisVal.toFixed(2)}</td><td>${cofinsVal.toFixed(2)}</td><td>${revenue.toFixed(2)}</td>
                <td>${marginVal.toFixed(2)}</td><td>${mPct.toFixed(1)}%</td><td>${be}</td>
            </tr>`);
        }
    }

    // Hier werden die Header-Übersetzungen dynamisch generiert
    document.getElementById("results").innerHTML = `
        <div class="table-wrapper">
            <table>
                <thead><tr>${texts[currentLang].headers.map((h, i) => 
                    `<th>${h}<span class="info-icon" data-tooltip-key="${tKeys[i]}">i</span></th>`).join("")}</tr>
                </thead>
                <tbody>${rows.join("")}</tbody>
            </table>
        </div>`;

    updateChart(labels, dataBE);
    initTooltips();
}

function updateChart(labels, data) {
    const ctx = document.getElementById("chart").getContext("2d");
    if (chart) chart.destroy();
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: texts[currentLang].axisY, // Chart Legende Übersetzung
                data: data,
                borderColor: '#556b2f',
                backgroundColor: 'rgba(85, 107, 47, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: { 
            responsive: true, maintainAspectRatio: false,
            scales: {
                x: { title: { display: true, text: texts[currentLang].axisX } }, // Achse X Übersetzung
                y: { title: { display: true, text: texts[currentLang].axisY }, beginAtZero: true } // Achse Y Übersetzung
            }
        }
    });
}

function initTooltips() {
    const box = document.getElementById("global-tooltip");
    document.querySelectorAll(".info-icon").forEach(icon => {
        icon.onmouseenter = (e) => {
            const key = icon.dataset.tooltipKey;
            box.textContent = texts[currentLang].tooltips[key] || "";
            box.style.display = "block";
            const r = icon.getBoundingClientRect();
            box.style.left = (r.left - 90) + "px";
            box.style.top = (r.top - 45) + "px";
        };
        icon.onmouseleave = () => box.style.display = "none";
    });
}

function saveProduct() {
    const name = prompt(currentLang === 'de' ? "Produktname?" : "Nome do produto?");
    if(!name) return;
    const data = {
        cogs: document.getElementById("cogs").value,
        fixed: document.getElementById("fixedCosts").value,
        target: document.getElementById("targetMargin").value,
        from: document.getElementById("priceFrom").value,
        to: document.getElementById("priceTo").value,
        step: document.getElementById("priceStep").value,
        icms: document.getElementById("icms").value
    };
    const saved = JSON.parse(localStorage.getItem("terraVia") || "{}");
    saved[name] = data;
    localStorage.setItem("terraVia", JSON.stringify(saved));
    renderSaved();
}

function renderSaved() {
    const saved = JSON.parse(localStorage.getItem("terraVia") || "{}");
    const loadText = texts[currentLang].load;
    const deleteText = texts[currentLang].delete;
    
    document.getElementById("savedList").innerHTML = Object.keys(saved).map(name => `
        <div class="saved-item">
            <strong>${name}</strong>
            <div class="item-actions">
                <button class="btn-load" onclick="loadItem('${name}')">${loadText}</button>
                <button class="btn-delete" onclick="deleteItem('${name}')">${deleteText}</button>
            </div>
        </div>`).join("");
}

function loadItem(name) {
    const s = JSON.parse(localStorage.getItem("terraVia"))[name];
    document.getElementById("cogs").value = s.cogs;
    document.getElementById("fixedCosts").value = s.fixed;
    document.getElementById("targetMargin").value = s.target;
    document.getElementById("priceFrom").value = s.from;
    document.getElementById("priceTo").value = s.to;
    document.getElementById("priceStep").value = s.step;
    document.getElementById("icms").value = s.icms;
    calculate();
}

function deleteItem(name) {
    const saved = JSON.parse(localStorage.getItem("terraVia"));
    delete saved[name];
    localStorage.setItem("terraVia", JSON.stringify(saved));
    renderSaved();
}

// WICHTIG: renderSaved() wird hier beim Laden aufgerufen
document.addEventListener("DOMContentLoaded", () => {
    setLang('pt');
    renderSaved(); 
});
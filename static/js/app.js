document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const tickerSelect = document.getElementById('tickerSelect');
    const portfolioRange = document.getElementById('portfolioRange');
    const portfolioInput = document.getElementById('portfolioInput');
    const portfolioFormattedHint = document.getElementById('portfolioFormattedHint');
    const confidenceSelect = document.getElementById('confidenceSelect');
    const btnScan = document.getElementById('btnScan');
    const btnExportPdf = document.getElementById('btnExportPdf');
    const loaderOverlay = document.getElementById('loaderOverlay');

    // Navigation Pills
    const navRiskAnalytics = document.getElementById('navRiskAnalytics');
    const navCompliance = document.getElementById('navCompliance');
    const navModelSpec = document.getElementById('navModelSpec');
    const navGuide = document.getElementById('navGuide');

    // View Panels
    const viewRiskAnalytics = document.getElementById('viewRiskAnalytics');
    const viewCompliance = document.getElementById('viewCompliance');
    const viewModelSpec = document.getElementById('viewModelSpec');
    const viewGuide = document.getElementById('viewGuide');

    // KPI Elements
    const kpiVol = document.getElementById('kpiVol');
    const kpiVolDaily = document.getElementById('kpiVolDaily');
    const kpiEvtCap = document.getElementById('kpiEvtCap');
    const kpiVar = document.getElementById('kpiVar');
    const kpiVarPct = document.getElementById('kpiVarPct');
    const kpiVarConfTag = document.getElementById('kpiVarConfTag');
    const kpiEs = document.getElementById('kpiEs');
    const kpiEsPct = document.getElementById('kpiEsPct');
    const kpiKupiec = document.getElementById('kpiKupiec');
    const kpiBreaches = document.getElementById('kpiBreaches');
    const kpiBaselStatusTag = document.getElementById('kpiBaselStatusTag');
    const baselBadge = document.getElementById('baselBadge');
    const baselBadgeText = document.getElementById('baselBadgeText');

    // Interpreter Elements
    const interpVolText = document.getElementById('interpVolText');
    const interpVarText = document.getElementById('interpVarText');
    const interpBaselText = document.getElementById('interpBaselText');

    // Audit & Compliance Elements
    const tblViolations = document.getElementById('tblViolations');
    const tblViolationTag = document.getElementById('tblViolationTag');
    const tblLrPof = document.getElementById('tblLrPof');
    const tblEvtCap = document.getElementById('tblEvtCap');
    const tblEvtCapMobile = document.getElementById('tblEvtCapMobile');
    const specEvtCap = document.getElementById('specEvtCap');
    const newsCountBadge = document.getElementById('newsCountBadge');

    const compViolations95 = document.getElementById('compViolations95');
    const compRate95 = document.getElementById('compRate95');
    const compLr95 = document.getElementById('compLr95');
    const compPval95 = document.getElementById('compPval95');
    const compZoneTag95 = document.getElementById('compZoneTag95');

    // Stress Testing Elements
    const stressVolLehman = document.getElementById('stressVolLehman');
    const stressLossLehman = document.getElementById('stressLossLehman');
    const stressVolCovid = document.getElementById('stressVolCovid');
    const stressLossCovid = document.getElementById('stressLossCovid');
    const stressVolCrypto = document.getElementById('stressVolCrypto');
    const stressLossCrypto = document.getElementById('stressLossCrypto');

    // Segmented Buttons
    const segBtns = document.querySelectorAll('.seg-btn');

    // Tab Elements & Titles
    const tabForecast = document.getElementById('tabForecast');
    const tabVaR = document.getElementById('tabVaR');
    const tabReturns = document.getElementById('tabReturns');
    const chartMainTitle = document.getElementById('chartMainTitle');
    const newsGrid = document.getElementById('newsGrid');

    let activeTab = 'forecast';
    let currentChart = null;
    let importanceChart = null;
    let cachedRiskData = null;

    const VIEW_PATHS = {
        analytics: '/',
        compliance: '/compliance',
        modelspec: '/model-specs',
        guide: '/guide'
    };

    function getViewFromLocation() {
        const path = window.location.pathname.replace(/\/+$/, '') || '/';
        const byPath = Object.keys(VIEW_PATHS).find(k => VIEW_PATHS[k] === path);
        if (byPath) return byPath;
        const hashView = window.location.hash.replace('#', '');
        if (VIEW_PATHS[hashView]) return hashView;
        return 'analytics';
    }

    // View Navigation Switcher for both Desktop Nav Pills & Mobile Bottom Nav Items
    document.querySelectorAll('[data-view]').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetView = btn.getAttribute('data-view');
            if (targetView) switchView(targetView);
        });
    });

    function switchView(viewName, updateUrl = true) {
        const validViews = ['analytics', 'compliance', 'modelspec', 'guide'];
        const target = validViews.includes(viewName) ? viewName : 'analytics';

        document.querySelectorAll('[data-view]').forEach(el => {
            el.classList.toggle('active', el.getAttribute('data-view') === target);
        });

        if (viewRiskAnalytics) viewRiskAnalytics.classList.toggle('active', target === 'analytics');
        if (viewCompliance) viewCompliance.classList.toggle('active', target === 'compliance');
        if (viewModelSpec) viewModelSpec.classList.toggle('active', target === 'modelspec');
        if (viewGuide) viewGuide.classList.toggle('active', target === 'guide');

        const targetPath = VIEW_PATHS[target] || '/';
        if (updateUrl && (window.location.pathname !== targetPath || window.location.hash)) {
            history.pushState({ view: target }, '', targetPath);
        }

        if (target === 'modelspec' && !importanceChart) {
            renderImportanceChart();
        }
    }

    window.addEventListener('popstate', () => {
        switchView(getViewFromLocation(), false);
    });

    window.addEventListener('hashchange', () => {
        const hashView = window.location.hash.replace('#', '');
        if (VIEW_PATHS[hashView]) {
            history.replaceState({ view: hashView }, '', VIEW_PATHS[hashView]);
            switchView(hashView, false);
        }
    });

    // Segmented Control click handler
    segBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            segBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const val = btn.getAttribute('data-value');
            if (confidenceSelect) confidenceSelect.value = val;
        });
    });

    // Sync Portfolio Range and Input
    if (portfolioRange && portfolioInput) {
        portfolioRange.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            portfolioInput.value = val.toLocaleString('en-US');
            if (portfolioFormattedHint) portfolioFormattedHint.textContent = '$' + val.toLocaleString('en-US');
        });

        portfolioInput.addEventListener('change', (e) => {
            let val = parseFloat(e.target.value.replace(/,/g, ''));
            if (isNaN(val) || val < 1) val = 1000;
            portfolioRange.value = val;
            portfolioInput.value = val.toLocaleString('en-US');
            if (portfolioFormattedHint) portfolioFormattedHint.textContent = '$' + val.toLocaleString('en-US');
        });
    }

    // Tab Switchers
    if (tabForecast) tabForecast.addEventListener('click', () => switchTab('forecast'));
    if (tabVaR) tabVaR.addEventListener('click', () => switchTab('var'));
    if (tabReturns) tabReturns.addEventListener('click', () => switchTab('returns'));

    // Decoupled Hosting Support (Vercel Frontend + Railway Backend)
    const API_BASE_URL = window.location.hostname.includes('vercel.app') 
        ? 'https://web-production-c4c2db31.up.railway.app' 
        : '';

    // API Call Trigger
    window.runRiskScan = runRiskScan;
    async function runRiskScan() {
        const refreshIcon = document.querySelector('.icon-btn i.fa-rotate');
        if (refreshIcon) refreshIcon.classList.add('fa-spin');
        const errorBanner = document.getElementById('apiErrorBanner');
        const errorText = document.getElementById('apiErrorText');
        if (errorBanner) errorBanner.style.display = 'none';
        
        const ticker = tickerSelect ? tickerSelect.value : 'AAPL';
        showLoader(true, `Menganalisis Risiko Pasar untuk ${ticker}...`, 'Menjalankan Model Volatility LightGBM & Scoring Sentimen');

        let portfolioValue = 1000000;
        if (portfolioInput && portfolioInput.value) {
            const rawVal = parseFloat(portfolioInput.value.replace(/,/g, ''));
            if (!isNaN(rawVal) && rawVal > 0) {
                portfolioValue = rawVal;
            }
        } else if (portfolioRange) {
            portfolioValue = parseFloat(portfolioRange.value);
        }

        const confidenceLevel = confidenceSelect ? parseFloat(confidenceSelect.value) : 0.95;

        try {
            const response = await fetch(`${API_BASE_URL}/api/v1/risk/analyze`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ticker: ticker,
                    portfolio_value: portfolioValue,
                    confidence_level: confidenceLevel
                })
            });

            if (!response.ok) {
                throw new Error(`API returned error HTTP ${response.status}`);
            }

            const data = await response.json();
            cachedRiskData = data;

            updateKPIs(data);
            updateExecutiveInterpreter(data);
            updateComplianceView(data);
            renderChart(data, activeTab);
            renderNews(data.recent_news);
            if (viewModelSpec && viewModelSpec.classList.contains('active')) {
                renderImportanceChart();
            }

            if (data.data_source === 'synthetic_fallback' && errorBanner) {
                if (errorText) {
                    errorText.textContent = 'Peringatan: Data pasar live dan cache tidak tersedia; menampilkan simulasi synthetic fallback.';
                }
                errorBanner.style.display = 'flex';
            }

            // Preserve clean route on initial load / reload
            const currentView = getViewFromLocation();
            switchView(currentView, Boolean(window.location.hash));

        } catch (err) {
            console.error("Risk scan failed:", err);
            if (errorBanner) {
                if (errorText) {
                    errorText.textContent = `Gagal memuat analisis risiko untuk ${ticker} (${err.message}). Pastikan server backend aktif.`;
                }
                errorBanner.style.display = 'flex';
            }
        } finally {
            showLoader(false);
            const refreshIcon = document.querySelector('.icon-btn i.fa-rotate');
            if (refreshIcon) refreshIcon.classList.remove('fa-spin');
        }
    }

    if (btnScan) btnScan.addEventListener('click', runRiskScan);
    if (btnExportPdf) btnExportPdf.addEventListener('click', exportPdfReport);
    const btnGoCompliance = document.getElementById('btnGoCompliance');
    if (btnGoCompliance) btnGoCompliance.addEventListener('click', () => switchView('compliance'));
    const btnGoModelSpec = document.getElementById('btnGoModelSpec');
    if (btnGoModelSpec) btnGoModelSpec.addEventListener('click', () => switchView('modelspec'));
    const btnGoGuide = document.getElementById('btnGoGuide');
    if (btnGoGuide) btnGoGuide.addEventListener('click', () => switchView('guide'));

    // Initial Load (immediately activate requested clean route)
    const initialView = getViewFromLocation();
    if (window.location.hash && VIEW_PATHS[initialView]) {
        history.replaceState({ view: initialView }, '', VIEW_PATHS[initialView]);
    }
    switchView(initialView, false);
    runRiskScan();

    function updateExecutiveInterpreter(data) {
        if (!data) return;
        const volPct = (data.predicted_volatility_annualized * 100).toFixed(2);
        const varUsd = '$' + (data.daily_var_usd || 0).toLocaleString('en-US');
        const esUsd = '$' + (data.daily_es_usd || 0).toLocaleString('en-US');
        const confPct = ((data.confidence_level || 0.95) * 100).toFixed(0);
        const tailPct = (100 - parseInt(confPct, 10)).toString();

        if (interpVolText) {
            interpVolText.textContent = `Aset ${data.ticker} diproyeksikan mengalami volatility harga tahunan sebesar ${volPct}%. Ini mengindikasikan ${volPct > 35 ? 'volatility pasar yang tinggi' : 'pergerakan harga yang moderat/stabil'}.`;
        }
        if (interpVarText) {
            interpVarText.textContent = `Dengan modal $${(data.portfolio_value || 1000000).toLocaleString('en-US')}, terdapat keyakinan ${confPct}% bahwa kerugian 1 hari Anda tidak akan melebihi ${varUsd}. Pada kondisi krisis ekstrem (${tailPct}% terburuk), rata-rata tail loss mencapai ${esUsd}.`;
        }
        if (interpBaselText) {
            const pVal = data.kupiec_p_value !== undefined ? data.kupiec_p_value : 0.85;
            const zone = data.basel_zone || 'GREEN';
            const cmp = pVal > 0.05 ? '> 0.05' : '<= 0.05';
            interpBaselText.textContent = `Model forecast berada pada Basel III ${zone} ZONE (p = ${pVal.toFixed(4)} ${cmp}). ${zone === 'GREEN' ? 'Ini mengonfirmasi keandalan prediksi yang tinggi sesuai standar perbankan global.' : 'Diperlukan peninjauan atau kalibrasi ulang parameter model.'}`;
        }
    }

    async function exportPdfReport() {
        showLoader(true, 'Menyusun Laporan Audit PDF...', 'Memformat Ringkasan Eksekutif & Data Kepatuhan Institusional');
        const ticker = tickerSelect ? tickerSelect.value : 'AAPL';
        const portfolioValue = portfolioRange ? parseFloat(portfolioRange.value) : 1000000.0;
        const confidenceLevel = confidenceSelect ? parseFloat(confidenceSelect.value) : 0.95;

        try {
            const response = await fetch(`${API_BASE_URL}/api/v1/risk/export-pdf`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ticker: ticker,
                    portfolio_value: portfolioValue,
                    confidence_level: confidenceLevel
                })
            });

            if (!response.ok) {
                throw new Error(`Failed to generate PDF: HTTP ${response.status}`);
            }

            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = `Risk_Intelligence_Report_${ticker}_${new Date().toISOString().split('T')[0]}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);

        } catch (err) {
            console.error("PDF Export failed:", err);
            alert("Gagal mengekspor laporan audit PDF: " + err.message);
        } finally {
            showLoader(false);
        }
    }

    function updateKPIs(data) {
        if (!data) return;
        if (kpiVol) kpiVol.textContent = (data.predicted_volatility_annualized * 100).toFixed(2) + '%';
        if (kpiVolDaily) kpiVolDaily.textContent = `Harian: ${(data.predicted_volatility_daily * 100).toFixed(2)}%`;
        const capPct = (data.evt_cap_threshold * 100).toFixed(2) + '%';
        if (kpiEvtCap) kpiEvtCap.textContent = `Cap: ${capPct}`;
        if (specEvtCap) specEvtCap.textContent = capPct;
        if (tblEvtCap) tblEvtCap.textContent = capPct;
        if (tblEvtCapMobile) tblEvtCapMobile.textContent = capPct;

        if (kpiVar) kpiVar.textContent = '$' + (data.daily_var_usd || 0).toLocaleString('en-US');
        if (kpiVarPct) kpiVarPct.textContent = `${data.daily_var_pct}% dari Portfolio`;
        if (kpiVarConfTag) kpiVarConfTag.textContent = `Conf ${(data.confidence_level * 100).toFixed(0)}%`;

        if (kpiEs) kpiEs.textContent = '$' + (data.daily_es_usd || 0).toLocaleString('en-US');
        if (kpiEsPct) kpiEsPct.textContent = `${data.daily_es_pct}% Tail Loss`;

        if (kpiKupiec) kpiKupiec.textContent = `p = ${(data.kupiec_p_value || 0.85).toFixed(4)}`;
        if (kpiBreaches) kpiBreaches.textContent = `${data.var_violations} / ${data.total_observations} Pelanggaran (${data.observed_violation_rate}%)`;

        const obsText = `${data.var_violations} / ${data.total_observations}`;
        if (tblViolations) tblViolations.textContent = obsText;
        const tblViolationsMobile = document.getElementById('tblViolationsMobile');
        if (tblViolationsMobile) tblViolationsMobile.textContent = obsText;

        const lrStatText = (data.kupiec_pof_stat || 0).toFixed(4);
        if (tblLrPof) tblLrPof.textContent = lrStatText;
        const tblLrPofMobile = document.getElementById('tblLrPofMobile');
        if (tblLrPofMobile) tblLrPofMobile.textContent = lrStatText;

        // Basel Zone Badge
        const zone = data.basel_zone || 'GREEN';
        const zoneLabel = `BASEL III ${zone} ZONE`;
        
        if (baselBadgeText) baselBadgeText.textContent = zoneLabel;
        if (baselBadge) baselBadge.className = 'status-badge ' + (zone === 'GREEN' ? 'green' : (zone === 'YELLOW' ? 'amber' : 'red'));
        if (kpiBaselStatusTag) {
            kpiBaselStatusTag.textContent = `${zone === 'GREEN' ? 'Green' : zone} Zone`;
            kpiBaselStatusTag.className = 'metric-tag ' + (zone === 'GREEN' ? 'success' : (zone === 'YELLOW' ? 'info' : 'danger'));
        }

        const tblViolationTagMobile = document.getElementById('tblViolationTagMobile');
        const applyAuditTag = (el, text, cls) => {
            if (!el) return;
            el.textContent = text;
            el.className = `table-tag ${cls}`;
        };

        const violStatus = zone === 'GREEN'
            ? { text: 'LULUS', cls: 'pass' }
            : (zone === 'YELLOW' ? { text: 'PERINGATAN', cls: 'info' } : { text: 'GAGAL', cls: 'danger' });
        applyAuditTag(tblViolationTag, violStatus.text, violStatus.cls);
        applyAuditTag(tblViolationTagMobile, violStatus.text, violStatus.cls);

        const lrVal = data.kupiec_pof_stat || 0;
        const lrStatus = lrVal < 3.841
            ? { text: 'LULUS', cls: 'pass' }
            : (lrVal < 6.635 ? { text: 'PERINGATAN', cls: 'info' } : { text: 'GAGAL', cls: 'danger' });
        applyAuditTag(document.getElementById('tblLrPofTag'), lrStatus.text, lrStatus.cls);
        applyAuditTag(document.getElementById('tblLrPofTagMobile'), lrStatus.text, lrStatus.cls);
    }

    function updateComplianceView(data) {
        if (!data) return;

        // Dynamic Multi-Quantile Compliance Matrix (Desktop & Mobile)
        const matrixBody = document.getElementById('complianceMatrixBody');
        const mobileCompCards = document.getElementById('mobileComplianceCards');

        if (data.compliance_matrix && data.compliance_matrix.length > 0) {
            if (matrixBody) {
                matrixBody.innerHTML = data.compliance_matrix.map(row => {
                    const z = row.basel_zone || 'GREEN';
                    const tagClass = z === 'GREEN' ? 'pass' : (z === 'YELLOW' ? 'info' : 'danger');
                    const zLabel = `${z} ZONE`;
                    return `
                        <tr>
                            <td class="mono">${row.confidence_level_label}</td>
                            <td class="mono">${row.expected_violation_rate_pct.toFixed(2)}%</td>
                            <td class="mono">${row.observed_violations}</td>
                            <td class="mono">${row.observed_violation_rate_pct.toFixed(2)}%</td>
                            <td class="mono">${row.kupiec_lr_stat.toFixed(4)}</td>
                            <td class="mono">${row.p_value.toFixed(4)}</td>
                            <td><span class="table-tag ${tagClass}">${zLabel}</span></td>
                        </tr>
                    `;
                }).join('');
            }

            if (mobileCompCards) {
                mobileCompCards.innerHTML = data.compliance_matrix.map(row => {
                    const z = row.basel_zone || 'GREEN';
                    const tagClass = z === 'GREEN' ? 'pass' : (z === 'YELLOW' ? 'info' : 'danger');
                    const zLabel = `${z} ZONE`;
                    return `
                        <div class="mobile-data-card">
                            <div class="card-main-info">
                                <div class="card-header-row">
                                    <span class="card-item-title">${row.confidence_level_label}</span>
                                    <div class="card-header-badges">
                                        <span class="badge-sub">${row.observed_violation_rate_pct.toFixed(2)}% OBS</span>
                                        <span class="table-tag ${tagClass}">${zLabel}</span>
                                    </div>
                                </div>
                                <div class="card-sub-info">
                                    <span>EKSPEKTASI: ${row.expected_violation_rate_pct.toFixed(2)}%</span>
                                    <span class="info-sep">|</span>
                                    <span>PELANGGARAN: ${row.observed_violations}</span>
                                    <span class="info-sep">|</span>
                                    <span>LR: ${row.kupiec_lr_stat.toFixed(4)}</span>
                                </div>
                            </div>
                            <button class="expand-rincian-btn" onclick="toggleCardDetail(this)">
                                <span class="rincian-label">Lihat Rincian</span>
                                <i class="fa-solid fa-chevron-down rincian-chevron"></i>
                            </button>
                            <div class="card-detail-box">
                                <div class="detail-grid-2col">
                                    <div class="detail-pair">
                                        <span class="dp-label">Confidence Level:</span>
                                        <span class="dp-value mono">${row.confidence_level_label}</span>
                                    </div>
                                    <div class="detail-pair">
                                        <span class="dp-label">Ekspektasi Pelanggaran:</span>
                                        <span class="dp-value mono">${row.expected_violation_rate_pct.toFixed(2)}%</span>
                                    </div>
                                    <div class="detail-pair">
                                        <span class="dp-label">Pelanggaran Teramati:</span>
                                        <span class="dp-value mono">${row.observed_violations} (${row.observed_violation_rate_pct.toFixed(2)}%)</span>
                                    </div>
                                    <div class="detail-pair">
                                        <span class="dp-label">Statistik Kupiec LR:</span>
                                        <span class="dp-value mono">${row.kupiec_lr_stat.toFixed(4)} (p=${row.p_value.toFixed(4)})</span>
                                    </div>
                                    <div class="detail-pair" style="grid-column: 1 / -1;">
                                        <span class="dp-label">Zona Traffic Basel:</span>
                                        <span class="dp-value"><span class="table-tag ${tagClass}">${zLabel}</span></span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }

        // Dynamic Model-Based Stress Scenarios (Desktop & Mobile)
        const stressBody = document.getElementById('stressScenariosBody');
        const mobileStressCards = document.getElementById('mobileStressCards');

        if (data.stress_scenarios && data.stress_scenarios.length > 0) {
            if (stressBody) {
                stressBody.innerHTML = data.stress_scenarios.map(sc => {
                    const lossFormatted = '-$' + Math.round(sc.stressed_loss_usd).toLocaleString('en-US');
                    return `
                        <tr>
                            <td><strong>${sc.scenario_name}</strong></td>
                            <td class="mono text-danger">${sc.simulated_return_shock_pct.toFixed(2)}%</td>
                            <td class="mono">${sc.stressed_volatility_pct.toFixed(2)}%</td>
                            <td class="mono text-danger">${lossFormatted}</td>
                            <td><span class="table-tag danger">${sc.capital_impact}</span></td>
                        </tr>
                    `;
                }).join('');
            }

            if (mobileStressCards) {
                mobileStressCards.innerHTML = data.stress_scenarios.map(sc => {
                    const lossFormatted = '-$' + Math.round(sc.stressed_loss_usd).toLocaleString('en-US');
                    return `
                        <div class="mobile-data-card">
                            <div class="card-main-info">
                                <div class="card-header-row">
                                    <span class="card-item-title">${sc.scenario_name}</span>
                                    <div class="card-header-badges">
                                        <span class="badge-sub">${sc.simulated_return_shock_pct.toFixed(2)}% SHOCK</span>
                                        <span class="table-tag danger">${sc.capital_impact}</span>
                                    </div>
                                </div>
                                <div class="card-sub-info">
                                    <span>STRESSED VOL: ${sc.stressed_volatility_pct.toFixed(2)}%</span>
                                    <span class="info-sep">|</span>
                                    <span>EST. KERUGIAN: <strong class="text-danger">${lossFormatted}</strong></span>
                                </div>
                            </div>
                            <button class="expand-rincian-btn" onclick="toggleCardDetail(this)">
                                <span class="rincian-label">Lihat Rincian</span>
                                <i class="fa-solid fa-chevron-down rincian-chevron"></i>
                            </button>
                            <div class="card-detail-box">
                                <div class="detail-grid-2col">
                                    <div class="detail-pair">
                                        <span class="dp-label">Nama Skenario:</span>
                                        <span class="dp-value">${sc.scenario_name}</span>
                                    </div>
                                    <div class="detail-pair">
                                        <span class="dp-label">Return Shock:</span>
                                        <span class="dp-value mono text-danger">${sc.simulated_return_shock_pct.toFixed(2)}%</span>
                                    </div>
                                    <div class="detail-pair">
                                        <span class="dp-label">Stressed Volatility:</span>
                                        <span class="dp-value mono">${sc.stressed_volatility_pct.toFixed(2)}%</span>
                                    </div>
                                    <div class="detail-pair">
                                        <span class="dp-label">Estimasi Kerugian ($):</span>
                                        <span class="dp-value mono text-danger">${lossFormatted}</span>
                                    </div>
                                    <div class="detail-pair" style="grid-column: 1 / -1;">
                                        <span class="dp-label">Dampak Cadangan Modal:</span>
                                        <span class="dp-value"><span class="table-tag danger">${sc.capital_impact}</span></span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }
    }

    window.toggleCardDetail = function(btn) {
        const card = btn.closest('.mobile-data-card');
        if (!card) return;
        card.classList.toggle('expanded');
        const label = btn.querySelector('.rincian-label');
        if (label) {
            label.textContent = card.classList.contains('expanded') ? 'Tutup Rincian' : 'Lihat Rincian';
        }
    };

    function switchTab(tabName) {
        activeTab = tabName;
        if (tabForecast) tabForecast.classList.toggle('active', tabName === 'forecast');
        if (tabVaR) tabVaR.classList.toggle('active', tabName === 'var');
        if (tabReturns) tabReturns.classList.toggle('active', tabName === 'returns');



        const ticker = tickerSelect ? tickerSelect.value : 'AAPL';
        if (chartMainTitle) {
            if (tabName === 'forecast') {
                chartMainTitle.textContent = "Pelacakan Forecast Volatility";
            } else if (tabName === 'var') {
                chartMainTitle.textContent = "Backtest Regulasi VaR Filtered Historical Simulation (FHS)";
            } else {
                chartMainTitle.textContent = `Sebaran Daily Log-Return ${ticker}`;
            }
        }

        if (cachedRiskData) {
            updateChartSubtitle(cachedRiskData, tabName);
            renderChart(cachedRiskData, tabName);
        }
    }

    function formatIndoDate(isoDate) {
        if (!isoDate) return '--';
        const parts = isoDate.split('-');
        if (parts.length !== 3) return isoDate;
        const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
        const mIdx = parseInt(parts[1], 10) - 1;
        return `${parseInt(parts[2], 10)} ${months[mIdx] || parts[1]} ${parts[0]}`;
    }

    function updateChartSubtitle(data, tabName) {
        const subEl = document.getElementById('chartSubTitle');
        if (!subEl || !data || !data.time_series || !data.time_series.dates.length) return;
        const lastDate = data.time_series.dates[data.time_series.dates.length - 1];
        const formattedLast = formatIndoDate(lastDate);
        const marketTz = String(data.ticker || '').endsWith('-USD') ? 'UTC' : 'UTC/US Market';

        if (tabName === 'forecast') {
            subEl.textContent = `Data pasar per ${formattedLast} (${marketTz}) • Titik terakhir memproyeksikan 5 hari ke depan (T+1..T+5).`;
        } else if (tabName === 'var') {
            subEl.textContent = `Data pasar per ${formattedLast} (${marketTz}) • Backtest FHS VaR out-of-sample terhadap return aktual.`;
        } else {
            subEl.textContent = `Data pasar per ${formattedLast} (${marketTz}) • Sebaran log-return harian aset ${data.ticker}.`;
        }
    }

    function renderChart(data, tab) {
        const canvasEl = document.getElementById('mainChart');
        if (!canvasEl) return;
        const ctx = canvasEl.getContext('2d');
        if (currentChart) {
            currentChart.destroy();
        }

        updateChartSubtitle(data, tab);
        const dates = data.time_series.dates;

        if (tab === 'forecast') {
            const forecastLabels = [...dates, 'T+1..T+5'];
            const lastPred = data.time_series.predicted_volatility[dates.length - 1];
            const forwardBridge = [
                ...Array(Math.max(0, dates.length - 1)).fill(null),
                lastPred,
                lastPred
            ];

            currentChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: forecastLabels,
                    datasets: [
                        {
                            label: 'Realized Volatility (5 Hari)',
                            data: [...data.time_series.realized_volatility, null],
                            borderColor: '#8B5CF6',
                            backgroundColor: '#8B5CF6',
                            borderWidth: 2,
                            pointRadius: 0,
                            pointHoverRadius: 6,
                            pointHoverBackgroundColor: '#8B5CF6',
                            pointHoverBorderColor: '#FFFFFF',
                            pointHoverBorderWidth: 2.5,
                            fill: false,
                            tension: 0.1
                        },
                        {
                            label: 'Prediksi Volatility LightGBM',
                            data: [...data.time_series.predicted_volatility, null],
                            borderColor: '#C4B5FD',
                            backgroundColor: '#C4B5FD',
                            borderWidth: 2,
                            pointRadius: 0,
                            pointHoverRadius: 6,
                            pointHoverBackgroundColor: '#C4B5FD',
                            pointHoverBorderColor: '#FFFFFF',
                            pointHoverBorderWidth: 2.5,
                            fill: false,
                            tension: 0.1
                        },
                        {
                            label: 'T+1..T+5 (Forecast 5 Hari)',
                            data: forwardBridge,
                            borderColor: '#059669',
                            backgroundColor: '#059669',
                            borderWidth: 2.5,
                            borderDash: [5, 5],
                            pointRadius: (ctx) => (ctx.dataIndex === dates.length ? 6 : 0),
                            pointHoverRadius: 8,
                            pointBackgroundColor: '#059669',
                            pointBorderColor: '#FFFFFF',
                            pointBorderWidth: 2,
                            fill: false
                        },
                        {
                            label: `Batas EVT Cap (${(data.evt_cap_threshold * 100).toFixed(2)}%)`,
                            data: Array(forecastLabels.length).fill(data.evt_cap_threshold),
                            borderColor: '#F59E0B',
                            backgroundColor: '#F59E0B',
                            borderWidth: 1.5,
                            borderDash: [4, 4],
                            pointRadius: 0,
                            pointHoverRadius: 5,
                            pointHoverBackgroundColor: '#F59E0B',
                            pointHoverBorderColor: '#FFFFFF',
                            pointHoverBorderWidth: 2,
                            fill: false
                        }
                    ]
                },
                options: getCommonChartOptions()
            });
            renderCustomLegend(currentChart.data.datasets);
        } else if (tab === 'var') {
            const breachData = data.time_series.returns.map((ret, idx) => {
                return data.time_series.breaches[idx] ? ret : null;
            });

            currentChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: dates,
                    datasets: [
                        {
                            label: 'Daily Log Return (r_t)',
                            data: data.time_series.returns,
                            borderColor: '#6366F1',
                            backgroundColor: '#6366F1',
                            borderWidth: 1,
                            pointRadius: 0,
                            pointHoverRadius: 6,
                            pointHoverBackgroundColor: '#6366F1',
                            pointHoverBorderColor: '#FFFFFF',
                            pointHoverBorderWidth: 2.5,
                            fill: false
                        },
                        {
                            label: `Batas VaR FHS ${(data.confidence_level * 100).toFixed(0)}%`,
                            data: data.time_series.var_limits,
                            borderColor: '#EF4444',
                            backgroundColor: '#EF4444',
                            borderWidth: 1.5,
                            pointRadius: 0,
                            pointHoverRadius: 5,
                            pointHoverBackgroundColor: '#EF4444',
                            pointHoverBorderColor: '#FFFFFF',
                            pointHoverBorderWidth: 2,
                            fill: false
                        },
                        {
                            label: 'Pelanggaran VaR (Breach)',
                            data: breachData,
                            backgroundColor: '#F87171',
                            borderColor: '#EF4444',
                            pointRadius: 5,
                            pointHoverRadius: 8,
                            pointHoverBackgroundColor: '#EF4444',
                            pointHoverBorderColor: '#FFFFFF',
                            pointHoverBorderWidth: 3,
                            showLine: false
                        }
                    ]
                },
                options: getCommonChartOptions()
            });
            renderCustomLegend(currentChart.data.datasets);
        } else if (tab === 'returns') {
            currentChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: dates,
                    datasets: [
                        {
                            label: `Daily Return ${data.ticker}`,
                            data: data.time_series.returns,
                            borderColor: '#8B5CF6',
                            backgroundColor: '#8B5CF6',
                            borderWidth: 1.2,
                            pointRadius: 0,
                            pointHoverRadius: 6,
                            pointHoverBackgroundColor: '#8B5CF6',
                            pointHoverBorderColor: '#FFFFFF',
                            pointHoverBorderWidth: 2.5,
                            fill: {
                                target: 'origin',
                                above: 'rgba(139, 92, 246, 0.15)',
                                below: 'rgba(239, 68, 68, 0.15)'
                            }
                        }
                    ]
                },
                options: getCommonChartOptions()
            });
            renderCustomLegend(currentChart.data.datasets);
        }
    }

    function renderCustomLegend(datasets) {
        const legendEl = document.getElementById('chartLegend');
        if (!legendEl) return;
        
        let html = '';
        datasets.forEach(ds => {
            if (ds.label) {
                const color = ds.borderColor || ds.backgroundColor;
                const isPointOnly = ds.showLine === false || (ds.pointRadius && ds.pointRadius > 0 && ds.borderWidth === undefined);
                const isDash = ds.borderDash && ds.borderDash.length > 0;
                
                let iconHtml = '';
                if (isPointOnly) {
                    // Titik / Point Icon
                    iconHtml = `<span class="legend-icon point-icon" style="background-color: ${color};"></span>`;
                } else if (isDash) {
                    // Garis Putus-putus / Dashed Line Icon
                    iconHtml = `<span class="legend-icon dashed-line-icon" style="border-top-color: ${color};"></span>`;
                } else {
                    // Garis Solid / Solid Line Icon
                    iconHtml = `<span class="legend-icon solid-line-icon" style="background-color: ${color};"></span>`;
                }
                
                html += `
                    <div class="legend-item">
                        ${iconHtml}
                        <span class="legend-label">${ds.label}</span>
                    </div>
                `;
            }
        });
        legendEl.innerHTML = html;
    }

    function renderImportanceChart() {
        const canvasEl = document.getElementById('importanceChart');
        if (!canvasEl) return;
        const ctx = canvasEl.getContext('2d');
        
        let features = ['vol_30d', 'vol_14d', 'vol_7d', 'macd', 'rsi_14', 'return_lag1', 'real_sent_vol_inter', 'real_sent_compound', 'real_neg_ratio'];
        let gains = [4850.2, 3420.5, 2150.8, 1280.4, 940.1, 620.5, 450.2, 310.8, 180.5];

        if (cachedRiskData && cachedRiskData.feature_importance) {
            features = cachedRiskData.feature_importance.features || features;
            gains = cachedRiskData.feature_importance.gains || gains;
        }

        if (importanceChart) {
            importanceChart.destroy();
        }

        const isDesktop = window.innerWidth >= 1025;
        const fontSizeXs = isDesktop ? 10 : 9.5;
        const fontSizeSm = isDesktop ? 11 : 10.5;

        importanceChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: features,
                datasets: [{
                    label: 'Skor Gain Importance',
                    data: gains,
                    backgroundColor: '#5347B9',
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        grid: { color: '#F1F5F9' },
                        ticks: { color: '#64748B', font: { family: 'JetBrains Mono', size: fontSizeXs } }
                    },
                    y: {
                        grid: { display: false },
                        ticks: { color: '#0F172A', font: { family: 'JetBrains Mono', size: fontSizeSm, weight: '600' } }
                    }
                }
            }
        });
    }

    function getCommonChartOptions() {
        const isDesktop = window.innerWidth >= 1025;
        const fontSizeXs = isDesktop ? 10 : 9.5;
        const fontSizeSm = isDesktop ? 11 : 10.5;
        const fontSizeBase = isDesktop ? 12 : 11.5;
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(15, 23, 42, 0.92)',
                    backdropFilter: 'blur(12px)',
                    titleColor: '#F8FAFC',
                    bodyColor: '#E2E8F0',
                    borderColor: 'rgba(255, 255, 255, 0.15)',
                    borderWidth: 1,
                    cornerRadius: 10,
                    padding: 14,
                    displayColors: true,
                    boxWidth: 8,
                    boxHeight: 8,
                    boxPadding: 6,
                    usePointStyle: true,
                    titleFont: { family: 'Plus Jakarta Sans', size: fontSizeBase, weight: '700' },
                    bodyFont: { family: 'JetBrains Mono', size: fontSizeSm, weight: '500' },
                    callbacks: {
                        title: function(tooltipItems) {
                            if (!tooltipItems || !tooltipItems.length) return '';
                            const rawLabel = tooltipItems[0].label;
                            if (!rawLabel) return '';
                            if (rawLabel === 'T+1..T+5') {
                                return 'Horizon: T+1..T+5 (Forecast 5 Hari)';
                            }
                            const parts = rawLabel.split('-');
                            if (parts.length === 3) {
                                const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
                                const mIdx = parseInt(parts[1], 10) - 1;
                                return `Tanggal: ${parts[2]} ${months[mIdx] || parts[1]} ${parts[0]}`;
                            }
                            return rawLabel;
                        },
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) label += ': ';
                            if (context.parsed.y !== null && context.parsed.y !== undefined) {
                                const val = context.parsed.y;
                                if (Math.abs(val) < 1) {
                                    label += (val * 100).toFixed(2) + '%';
                                } else {
                                    label += val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                                }
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: '#F1F5F9' },
                    ticks: {
                        color: '#64748B',
                        font: { family: 'Inter', size: fontSizeSm, weight: '500' },
                        maxTicksLimit: 10,
                        maxRotation: 0,
                        minRotation: 0,
                        callback: function(val, index, ticks) {
                            const rawLabel = this.getLabelForValue(val);
                            if (!rawLabel) return '';
                            const parts = rawLabel.split('-');
                            if (parts.length === 3) {
                                const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
                                const mIdx = parseInt(parts[1], 10) - 1;
                                return `${months[mIdx] || parts[1]} ${parts[2]}`;
                            }
                            return rawLabel;
                        }
                    }
                },
                y: {
                    grid: { color: '#F1F5F9' },
                    ticks: {
                        color: '#64748B',
                        font: { family: 'JetBrains Mono', size: fontSizeXs },
                        callback: function(val) {
                            if (activeTab === 'forecast') {
                                return (val * 100).toFixed(0) + '%';
                            } else if (activeTab === 'var' || activeTab === 'returns') {
                                return (val * 100).toFixed(1) + '%';
                            }
                            return val;
                        }
                    }
                }
            }
        };
    }

    function renderNews(newsList) {
        if (!newsGrid) return;
        newsGrid.innerHTML = '';
        if (!newsList || newsList.length === 0) {
            newsGrid.innerHTML = `<div class="news-item"><div class="news-item-title">Tidak ditemukan berita untuk aset ini.</div></div>`;
            if (newsCountBadge) newsCountBadge.textContent = '0 Berita';
            return;
        }

        if (newsCountBadge) newsCountBadge.textContent = `${newsList.length} Berita`;

        newsList.forEach(item => {
            const card = document.createElement('div');
            card.className = 'news-item';

            let sentClass = 'neutral';
            let sentLabel = 'NETRAL';
            if (item.compound > 0.05) {
                sentClass = 'positive';
                sentLabel = `POSITIF (+${item.compound.toFixed(2)})`;
            } else if (item.compound < -0.05) {
                sentClass = 'negative';
                sentLabel = `NEGATIF (${item.compound.toFixed(2)})`;
            }

            card.innerHTML = `
                <div class="news-item-title">${escapeHtml(item.title)}</div>
                <div class="news-item-footer">
                    <span>${item.ticker}</span>
                    <span class="sent-tag ${sentClass}">${sentLabel}</span>
                </div>
            `;
            newsGrid.appendChild(card);
        });
    }

    function escapeHtml(text) {
        return text.replace(/[&<>"']/g, function(m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
        });
    }

    function showLoader(show, text, subtext) {
        if (!loaderOverlay) return;
        const loaderText = document.getElementById('loaderText');
        const loaderSubtext = document.getElementById('loaderSubtext');
        
        if (text && loaderText) loaderText.textContent = text;
        if (subtext && loaderSubtext) loaderSubtext.textContent = subtext;
        
        if (show) {
            loaderOverlay.classList.add('active');
        } else {
            loaderOverlay.classList.remove('active');
        }
    }

    // PWA Service Worker Registration & Installation Handler
    let deferredPwaPrompt = null;
    const pwaInstallBanner = document.getElementById('pwaInstallBanner');
    const pwaInstallBtn = document.getElementById('pwaInstallBtn');
    const pwaDismissBtn = document.getElementById('pwaDismissBtn');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');
    const sidebarElement = document.getElementById('appSidebar') || document.querySelector('.sidebar');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/sw.js')
                .then(reg => {
                    console.log('[ServiceWorker] Registered with scope:', reg.scope);
                    
                    // Periodically check for Service Worker updates every 60 minutes
                    setInterval(() => {
                        reg.update();
                    }, 60 * 60 * 1000);

                    // Detect if a new Service Worker is waiting and activate it immediately
                    reg.addEventListener('updatefound', () => {
                        const newWorker = reg.installing;
                        if (newWorker) {
                            newWorker.addEventListener('statechange', () => {
                                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                    console.log('[ServiceWorker] New update available, applying...');
                                }
                            });
                        }
                    });
                })
                .catch(err => console.warn('[ServiceWorker] Registration failed:', err));

            // Auto-reload page smoothly when Service Worker takes control after a Vercel deployment
            let refreshing = false;
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                if (!refreshing) {
                    refreshing = true;
                    window.location.reload();
                }
            });
        });
    }

    function showInstallBanner() {
        if (pwaInstallBanner && !localStorage.getItem('pwa_install_dismissed')) {
            setTimeout(() => {
                pwaInstallBanner.classList.add('visible');
            }, 3000);
        }
    }

    function hideInstallBanner() {
        if (pwaInstallBanner) {
            pwaInstallBanner.classList.remove('visible');
        }
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPwaPrompt = e;
        showInstallBanner();
    });

    if (pwaInstallBtn) {
        pwaInstallBtn.addEventListener('click', async () => {
            if (!deferredPwaPrompt) return;
            deferredPwaPrompt.prompt();
            const { outcome } = await deferredPwaPrompt.userChoice;
            console.log('[PWA] User choice outcome:', outcome);
            deferredPwaPrompt = null;
            hideInstallBanner();
            if (outcome === 'dismissed') {
                localStorage.setItem('pwa_install_dismissed', 'true');
            }
        });
    }

    if (pwaDismissBtn) {
        pwaDismissBtn.addEventListener('click', () => {
            hideInstallBanner();
            localStorage.setItem('pwa_install_dismissed', 'true');
        });
    }

    window.addEventListener('appinstalled', () => {
        console.log('[PWA] Application successfully installed as standalone PWA');
        hideInstallBanner();
        localStorage.setItem('pwa_install_dismissed', 'true');
    });

    // Mobile Android Drawer Navigation Handlers

    function toggleDrawer(open) {
        if (!sidebarElement) return;
        const isOpen = open !== undefined ? open : !sidebarElement.classList.contains('mobile-open');
        sidebarElement.classList.toggle('mobile-open', isOpen);
        if (sidebarBackdrop) sidebarBackdrop.classList.toggle('active', isOpen);
    }

    if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', () => toggleDrawer(true));
    if (sidebarCloseBtn) sidebarCloseBtn.addEventListener('click', () => toggleDrawer(false));
    if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', () => toggleDrawer(false));

    // Automatically close drawer when clicking primary action button
    if (btnScan) {
        btnScan.addEventListener('click', () => {
            if (window.innerWidth <= 1024) toggleDrawer(false);
        });
    }

    // Touch swipe to close drawer
    let touchStartX = 0;
    if (sidebarElement) {
        sidebarElement.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
        }, { passive: true });
        sidebarElement.addEventListener('touchend', (e) => {
            const touchEndX = e.changedTouches[0].clientX;
            if (touchStartX - touchEndX > 80) {
                toggleDrawer(false);
            }
        }, { passive: true });
    }

    // Material Design 3 Info Modal Dialog logic
    const infoModal = document.getElementById('infoModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalBodyText = document.getElementById('modalBodyText');
    const modalDynamicInsight = document.getElementById('modalDynamicInsight');
    const modalIcon = document.getElementById('modalIcon');
    const modalCloseBtn = document.getElementById('modalCloseBtn');
    const modalOkBtn = document.getElementById('modalOkBtn');

    // Tooltip click handlers
    document.querySelectorAll('.info-tooltip').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const metric = btn.getAttribute('data-metric');
            if (metric) openMetricModal(metric);
        });
    });

    const chartHelpBtn = document.getElementById('chartHelpBtn');
    if (chartHelpBtn) {
        chartHelpBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openChartHelpModal(activeTab);
        });
    }

    function openChartHelpModal(tabName) {
        const ticker = cachedRiskData ? cachedRiskData.ticker : (tickerSelect ? tickerSelect.value : 'AAPL');
        const capPct = cachedRiskData ? (cachedRiskData.evt_cap_threshold * 100).toFixed(2) : '74.97';
        const confPct = cachedRiskData ? ((cachedRiskData.confidence_level || 0.95) * 100).toFixed(0) : '95';
        const tailPct = (100 - parseInt(confPct, 10)).toString();

        let title = '';
        let bodyText = '';
        let insight = '';
        let iconClass = 'fa-chart-line';
        let borderClass = '';
        let iconColorClass = 'text-accent';

        if (tabName === 'forecast') {
            title = 'Grafik Forecast Volatility';
            bodyText = `Garis ungu tua menunjukkan Realized Volatility (5 Hari) yang benar-benar terjadi di pasar, garis ungu muda adalah prediksi model AI LightGBM, titik hijau T+1..T+5 adalah arah proyeksi 5 hari ke depan, dan garis putus-putus oranye adalah batas pengaman EVT Cap (${capPct}%).`;
            insight = `Semakin rapat garis ungu muda mengikuti garis ungu tua, semakin akurat prediksi model untuk ${ticker}. Selama kurva berada di bawah garis oranye, risiko masih dalam batas historis normal.`;
            iconClass = 'fa-wave-square';
        } else if (tabName === 'var') {
            title = 'Grafik Backtest VaR (FHS)';
            bodyText = `Garis biru adalah return harian aktual ${ticker}, garis merah adalah batas kerugian maksimum harian (VaR ${confPct}%), dan titik merah adalah pelanggaran (breach) saat kerugian hari itu menembus batas merah.`;
            insight = `Pada confidence level ${confPct}%, titik merah wajar muncul sekitar ${tailPct}% dari total hari pengamatan. Jika titik merah terlalu sering muncul, model dianggap kurang akurat.`;
            iconClass = 'fa-shield-halved';
            borderClass = 'alert-border';
            iconColorClass = 'text-danger';
        } else {
            title = 'Grafik Sebaran Daily Return';
            bodyText = `Grafik ini menampilkan persentase kenaikan atau penurunan harga harian (daily log-return) untuk ${ticker}. Area ungu di atas garis 0% menandakan hari untung, sedangkan area merah di bawah 0% menandakan hari rugi.`;
            insight = `Gelombang tinggi yang berkumpul di satu periode menunjukkan efek volatility clustering (gejolak pasar cenderung datang beruntun).`;
            iconClass = 'fa-chart-simple';
        }

        if (modalTitle) modalTitle.textContent = title;
        if (modalBodyText) modalBodyText.textContent = bodyText;
        if (modalDynamicInsight) modalDynamicInsight.textContent = insight;
        if (modalIcon) modalIcon.className = `fa-solid ${iconClass} modal-title-icon ${iconColorClass}`;
        const insightBox = document.querySelector('.modal-insight-box');
        if (insightBox) insightBox.className = `modal-insight-box ${borderClass}`;

        if (infoModal) {
            infoModal.style.display = 'flex';
            infoModal.offsetHeight;
            infoModal.classList.add('active');
        }
    }

    function openMetricModal(metric) {
        if (!cachedRiskData) return;
        const data = cachedRiskData;
        const volPct = (data.predicted_volatility_annualized * 100).toFixed(2);
        const varUsd = '$' + (data.daily_var_usd || 0).toLocaleString('en-US');
        const esUsd = '$' + (data.daily_es_usd || 0).toLocaleString('en-US');
        const confPct = ((data.confidence_level || 0.95) * 100).toFixed(0);
        const tailPct = (100 - parseInt(confPct, 10)).toString();

        let title = '';
        let bodyText = '';
        let insight = '';
        let iconClass = 'fa-circle-info';
        let borderClass = '';
        let iconColorClass = '';

        if (metric === 'volatility') {
            title = 'Prediksi Volatility (5 Hari)';
            bodyText = 'Prediksi volatility harga oleh model machine learning untuk horizon 5 hari ke depan. Persentase yang lebih tinggi mencerminkan fluktuasi harga yang lebih lebar dan ketidakpastian pasar yang lebih besar.';
            insight = `Aset ${data.ticker} diproyeksikan mengalami volatility harga tahunan sebesar ${volPct}%. Ini mengindikasikan ${volPct > 35 ? 'volatility pasar yang tinggi' : 'pergerakan harga yang moderat/stabil'}.`;
            iconClass = 'fa-arrow-trend-up';
            borderClass = '';
            iconColorClass = 'text-accent';
        } else if (metric === 'var') {
            title = 'Value-at-Risk (VaR 1 Hari)';
            bodyText = `Estimasi kerugian harian maksimum dalam kondisi pasar normal pada confidence level ${confPct}%. Nilai ini mendefinisikan batas kerugian yang diperkirakan tidak akan terlampaui.`;
            insight = `Dengan modal $${(data.portfolio_value || 1000000).toLocaleString('en-US')}, terdapat keyakinan ${confPct}% bahwa kerugian 1 hari Anda tidak akan melebihi ${varUsd}. Pada kondisi krisis ekstrem (${tailPct}% terburuk), rata-rata tail loss mencapai ${esUsd}.`;
            iconClass = 'fa-shield-halved';
            borderClass = 'alert-border';
            iconColorClass = 'text-danger';
        } else if (metric === 'es') {
            title = 'Expected Shortfall (ES / CVaR)';
            bodyText = `Rata-rata kerugian yang diperkirakan pada skenario krisis ekor distribusi ekstrem (tail crisis) yang melampaui batas VaR ${confPct}% (rata-rata dari ${tailPct}% return terburuk). Berbeda dengan VaR, ES adalah ukuran risiko koheren yang memperhitungkan tingkat keparahan tail loss.`;
            insight = `Jika guncangan pasar melampaui batas VaR Anda (${varUsd}), estimasi rata-rata kerugian Anda pada kondisi ekstrem tersebut adalah ${esUsd} (${data.daily_es_pct}% dari portfolio Anda).`;
            iconClass = 'fa-triangle-exclamation';
            borderClass = 'alert-border';
            iconColorClass = 'text-danger';
        } else if (metric === 'basel') {
            title = 'Keandalan Model (Basel III)';
            bodyText = 'Uji backtest regulasi perbankan internasional untuk memverifikasi akurasi model VaR. Nilai p-value lebih besar dari 0.05 menandakan model valid sesuai standar Basel III.';
            const zone = data.basel_zone || 'GREEN';
            const pVal = data.kupiec_p_value !== undefined ? data.kupiec_p_value : 0.85;
            const cmp = pVal > 0.05 ? '> 0.05' : '<= 0.05';
            insight = `Model forecast berada pada Basel III ${zone} ZONE (p = ${pVal.toFixed(4)} ${cmp}). ${zone === 'GREEN' ? 'Ini mengonfirmasi keandalan prediksi yang tinggi sesuai standar perbankan global.' : 'Diperlukan peninjauan atau kalibrasi ulang parameter model.'}`;
            iconClass = 'fa-building-columns';
            borderClass = zone === 'GREEN' ? 'success-border' : (zone === 'YELLOW' ? 'warning-border' : 'alert-border');
            iconColorClass = zone === 'GREEN' ? 'text-success' : (zone === 'YELLOW' ? 'text-warn' : 'text-danger');
        }

        if (modalTitle) modalTitle.textContent = title;
        if (modalBodyText) modalBodyText.textContent = bodyText;
        if (modalDynamicInsight) modalDynamicInsight.textContent = insight;
        
        if (modalIcon) {
            modalIcon.className = `fa-solid ${iconClass} modal-title-icon ${iconColorClass}`;
        }
        
        const insightBox = document.querySelector('.modal-insight-box');
        if (insightBox) {
            insightBox.className = `modal-insight-box ${borderClass}`;
        }

        if (infoModal) {
            infoModal.style.display = 'flex';
            infoModal.offsetHeight; // force reflow
            infoModal.classList.add('active');
        }
    }

    function closeMetricModal() {
        if (infoModal) {
            infoModal.classList.remove('active');
            setTimeout(() => {
                infoModal.style.display = 'none';
            }, 250);
        }
    }

    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeMetricModal);
    if (modalOkBtn) modalOkBtn.addEventListener('click', closeMetricModal);
    
    if (infoModal) {
        infoModal.addEventListener('click', (e) => {
            if (e.target === infoModal) closeMetricModal();
        });
    }
});

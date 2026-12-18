import io
import os
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, Image as RLImage
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from app.core.config import settings

class PDFReportGenerator:
    """Generates institutional Basel III Market Risk Audit PDF Reports."""

    @staticmethod
    def generate_risk_report(risk_data: dict) -> bytes:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )

        styles = getSampleStyleSheet()
        
        # Custom Executive Typography Styles
        title_style = ParagraphStyle(
            'DocTitle',
            parent=styles['Heading1'],
            fontName='Helvetica-Bold',
            fontSize=18,
            leading=22,
            textColor=colors.HexColor('#0F172A'),
            spaceAfter=2
        )
        
        subtitle_style = ParagraphStyle(
            'DocSubTitle',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=9,
            leading=11,
            textColor=colors.HexColor('#64748B'),
            spaceAfter=0
        )

        section_heading = ParagraphStyle(
            'SectionHeading',
            parent=styles['Heading2'],
            fontName='Helvetica-Bold',
            fontSize=12,
            leading=14,
            textColor=colors.HexColor('#1E40AF'),
            spaceBefore=12,
            spaceAfter=6
        )

        body_style = ParagraphStyle(
            'BodyDark',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=9,
            leading=12,
            textColor=colors.HexColor('#334155')
        )

        mono_style = ParagraphStyle(
            'MonoText',
            parent=styles['Normal'],
            fontName='Courier',
            fontSize=9,
            leading=11,
            textColor=colors.HexColor('#0F172A')
        )

        elements = []

        # Document Header Banner with Brand Shield Logo
        header_text = [
            Paragraph("AUDIT KEPATUHAN RISIKO PASAR INSTITUSIONAL", title_style),
            Paragraph(f"Backtesting Regulasi Basel III & Audit Value-at-Risk • Dibuat: {datetime.now().strftime('%Y-%m-%d %H:%M:%S UTC')}", subtitle_style)
        ]

        logo_path = os.path.join(settings.BASE_DIR, "static", "icons", "icon-192.png")
        if os.path.exists(logo_path):
            logo_img = RLImage(logo_path, width=44, height=44)
            header_table = Table([[logo_img, header_text]], colWidths=[52, 488])
            header_table.setStyle(TableStyle([
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('LEFTPADDING', (0, 0), (-1, -1), 0),
                ('RIGHTPADDING', (0, 0), (-1, -1), 0),
                ('TOPPADDING', (0, 0), (-1, -1), 0),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
            ]))
            elements.append(header_table)
        else:
            elements.extend(header_text)

        elements.append(Spacer(1, 6))
        elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#2563EB'), spaceAfter=14))

        # Executive Summary Table
        elements.append(Paragraph("1. PARAMETER EKSEKUTIF & TARGET PORTFOLIO", section_heading))
        
        summary_data = [
            [Paragraph("Simbol Aset Target", body_style), Paragraph(str(risk_data.get('ticker')), mono_style), Paragraph("Zona Traffic Basel III", body_style), Paragraph(f"<b>{risk_data.get('basel_zone')} ZONE</b>", mono_style)],
            [Paragraph("Nilai Modal Portfolio", body_style), Paragraph(f"${risk_data.get('portfolio_value'):,.2f}", mono_style), Paragraph("p-Value Kupiec POF", body_style), Paragraph(f"{risk_data.get('kupiec_p_value'):.4f}", mono_style)],
            [Paragraph("Confidence Level VaR", body_style), Paragraph(f"{risk_data.get('confidence_level') * 100:.1f}%", mono_style), Paragraph("Batas EVT Volatility Cap", body_style), Paragraph(f"{risk_data.get('evt_cap_threshold') * 100:.2f}%", mono_style)]
        ]

        t_summary = Table(summary_data, colWidths=[130, 140, 130, 140])
        t_summary.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F8FAFC')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#E2E8F0')),
            ('PADDING', (0, 0), (-1, -1), 6),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elements.append(t_summary)
        elements.append(Spacer(1, 10))

        # Key Risk Metrics Table
        elements.append(Paragraph("2. METRIK RISIKO KUANTITATIF (HORIZON 1 HARI)", section_heading))

        metrics_data = [
            ["Nama Metrik", "Spesifikasi Matematis", "Nilai (%)", "Nilai Modal ($)"],
            ["Prediksi Volatility (5D)", "LightGBM + EVT Capping", f"{risk_data.get('predicted_volatility_annualized') * 100:.2f}%", "-"],
            ["Value-at-Risk (VaR 1D)", "Filtered Historical Sim (FHS)", f"{risk_data.get('daily_var_pct'):.2f}%", f"${risk_data.get('daily_var_usd'):,.2f}"],
            ["Expected Shortfall (ES 1D)", "Artzner Coherent Tail Loss", f"{risk_data.get('daily_es_pct'):.2f}%", f"${risk_data.get('daily_es_usd'):,.2f}"]
        ]

        t_metrics = Table(metrics_data, colWidths=[140, 160, 100, 140])
        t_metrics.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1E40AF')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CBD5E1')),
            ('PADDING', (0, 0), (-1, -1), 6),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F1F5F9')])
        ]))
        elements.append(t_metrics)
        elements.append(Spacer(1, 10))

        # Regulatory Compliance & Backtesting Table
        elements.append(Paragraph("3. MATRIKS BACKTESTING KUPIEC POF BASEL III", section_heading))

        conf_level = float(risk_data.get('confidence_level', 0.95))
        expected_rate_pct = (1.0 - conf_level) * 100.0
        total_obs = int(risk_data.get('total_observations', 0))
        violations = int(risk_data.get('var_violations', 0))
        obs_rate = float(risk_data.get('observed_violation_rate', 0.0))
        lr_stat = float(risk_data.get('kupiec_pof_stat', 0.0))
        p_val = float(risk_data.get('kupiec_p_value', 0.0))
        basel_zone = str(risk_data.get('basel_zone', 'RED')).upper()
        data_source = str(risk_data.get('data_source', 'live_market'))

        obs_status = "LULUS" if total_obs >= 250 else "PERINGATAN (<250)"
        rate_status = "LULUS" if p_val > 0.05 else ("PERINGATAN" if p_val > 0.01 else "GAGAL")
        lr_status = "LULUS" if lr_stat < 3.841 else ("PERINGATAN" if lr_stat < 6.635 else "GAGAL")
        zone_label_title = basel_zone.title()
        p_status = f"{rate_status} ({zone_label_title} Zone)"

        backtest_data = [
            ["Parameter Backtest", "Hasil Empiris", "Ambang Batas Regulasi", "Status Kepatuhan"],
            ["Total Sampel Historis", f"{total_obs} Hari Perdagangan", ">= 250 Hari (Basel III)", obs_status],
            ["Pelanggaran Out-of-Sample", f"{violations} Pelanggaran ({obs_rate:.2f}%)", f"Ekspektasi {expected_rate_pct:.2f}%", rate_status],
            ["Statistik Kupiec LR POF", f"{lr_stat:.4f}", "< 3.841 (Chi-Square df=1)", lr_status],
            ["p-Value Uji Kupiec", f"{p_val:.4f}", "> 0.05 (Non-Rejection)", p_status]
        ]

        t_backtest = Table(backtest_data, colWidths=[150, 130, 140, 120])
        t_backtest.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0F172A')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CBD5E1')),
            ('PADDING', (0, 0), (-1, -1), 6),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8FAFC')])
        ]))
        elements.append(t_backtest)
        elements.append(Spacer(1, 14))

        if data_source == "synthetic_fallback":
            warn_text = Paragraph(
                "<b>PERINGATAN SUMBER DATA:</b> Data pasar langsung dan cache tidak tersedia saat laporan dibuat; angka di atas menggunakan <i>synthetic fallback</i> dan tidak boleh dipakai untuk keputusan modal aktual.",
                body_style
            )
            elements.append(warn_text)
            elements.append(Spacer(1, 8))

        # Formal Institutional Certificate & Sign-off Stamp
        if basel_zone == "GREEN":
            cert_body = (
                "<b>SERTIFIKASI KEPATUHAN REGULASI RESMI:</b><br/>"
                f"Dokumen ini menyatakan bahwa model risiko pasar kuantitatif, persamaan forecasting volatility, dan batas Value-at-Risk Filtered Historical Simulation (FHS) yang dihasilkan oleh Autonomous Financial Risk Intelligence Engine berada pada <b>GREEN ZONE</b> (p = {p_val:.4f} &gt; 0.05) dan lulus uji Kupiec POF Likelihood Ratio pada confidence level {conf_level * 100:.0f}%."
            )
        else:
            cert_body = (
                "<b>CATATAN STATUS KEPATUHAN REGULASI:</b><br/>"
                f"Berdasarkan hasil backtest Kupiec POF pada confidence level {conf_level * 100:.0f}%, model saat ini berada pada <b>{basel_zone} ZONE</b> (p = {p_val:.4f}, LR = {lr_stat:.4f}). Diperlukan kalibrasi ulang parameter atau peninjauan pengawas risiko sebelum digunakan untuk alokasi modal resmi."
            )

        cert_text = Paragraph(cert_body, body_style)
        elements.append(cert_text)
        elements.append(Spacer(1, 10))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#E2E8F0'), spaceAfter=10))
        
        footer_text = Paragraph(f"Autonomous Financial Risk Intelligence Agent v{settings.VERSION} • Dokumen Regulasi Rahasia &amp; Eksklusif", subtitle_style)
        elements.append(footer_text)

        doc.build(elements)
        buffer.seek(0)
        return buffer.getvalue()

package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.response.AnalyticsDTO;
import com.cognizant.smartlogix.dto.response.KpiResponseDTO;
import com.cognizant.smartlogix.service.PdfService;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
public class PdfServiceImpl implements PdfService {

    // ── Brand colours ──────────────────────────────────────────────────────────
    private static final Color NAVY      = new Color(15,  23,  42);
    private static final Color SLATE_600 = new Color(71,  85,  105);
    private static final Color SLATE_100 = new Color(241, 245, 249);
    private static final Color EMERALD   = new Color(5,   150, 105);
    private static final Color AMBER     = new Color(217, 119, 6);
    private static final Color RED_CLR   = new Color(220, 38,  38);
    private static final Color HEADER_BG = new Color(30,  41,  59);

    private static final DateTimeFormatter DT_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy  HH:mm");

    // ── KPI Summary PDF ────────────────────────────────────────────────────────
    @Override
    public byte[] generateKpiSummaryPdf(List<KpiResponseDTO> kpis) {
        Document document = new Document(PageSize.A4.rotate());   // landscape — fits 5 cols
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        try {
            PdfWriter.getInstance(document, out);
            document.open();

            // Title
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, NAVY);
            Paragraph title = new Paragraph("SmartLogix — KPI Summary Report", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            document.add(title);

            Font subFont = FontFactory.getFont(FontFactory.HELVETICA, 10, SLATE_600);
            Paragraph sub = new Paragraph("Generated: " + LocalDateTime.now().format(DT_FMT), subFont);
            sub.setAlignment(Element.ALIGN_CENTER);
            document.add(sub);
            document.add(new Paragraph(" "));

            if (kpis == null || kpis.isEmpty()) {
                document.add(new Paragraph(
                    "No KPI records found. Create KPIs via POST /api/kpis.",
                    FontFactory.getFont(FontFactory.HELVETICA, 11, SLATE_600)));
            } else {
                document.add(new Paragraph(
                    kpis.size() + " KPI(s) tracked",
                    FontFactory.getFont(FontFactory.HELVETICA, 10, SLATE_600)));
                document.add(new Paragraph(" "));

                // 5-column table
                PdfPTable table = new PdfPTable(5);
                table.setWidthPercentage(100);
                table.setWidths(new float[]{3f, 4.5f, 2f, 2f, 2.5f});

                addStyledHeader(table, "KPI Name", "Definition", "Current Value", "Target", "Reporting Period");

                Font cellFont  = FontFactory.getFont(FontFactory.HELVETICA, 9, SLATE_600);
                Font boldCell  = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, NAVY);

                for (int i = 0; i < kpis.size(); i++) {
                    KpiResponseDTO kpi = kpis.get(i);
                    Color rowBg = (i % 2 == 0) ? Color.WHITE : SLATE_100;

                    String current = kpi.currentValue() != null ? String.valueOf(kpi.currentValue()) : "—";
                    String target  = kpi.target()       != null ? String.valueOf(kpi.target())       : "—";

                    // Colour-code value vs target
                    Color valColor = SLATE_600;
                    if (kpi.currentValue() != null && kpi.target() != null && kpi.target() > 0) {
                        double pct = (double) kpi.currentValue() / kpi.target() * 100;
                        valColor = pct >= 95 ? EMERALD : pct >= 80 ? AMBER : RED_CLR;
                    }
                    Font coloredVal = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, valColor);

                    addCell(table, safe(kpi.name()),            boldCell,   rowBg, Element.ALIGN_LEFT);
                    addCell(table, safe(kpi.definition()),      cellFont,   rowBg, Element.ALIGN_LEFT);
                    addCell(table, current,                     coloredVal, rowBg, Element.ALIGN_CENTER);
                    addCell(table, target,                      cellFont,   rowBg, Element.ALIGN_CENTER);
                    addCell(table, safe(kpi.reportingPeriod()), cellFont,   rowBg, Element.ALIGN_CENTER);
                }

                document.add(table);
            }

        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            // Always close — ensures PDF trailer is written even on exception
            if (document.isOpen()) {
                try { document.close(); } catch (Exception ignored) {}
            }
        }

        return out.toByteArray();
    }

    // ── Driver Performance PDF ─────────────────────────────────────────────────
    @Override
    public byte[] generateDriverPerformancePdf(String driverId, AnalyticsDTO p) {
        Document document = new Document(PageSize.A4);
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        try {
            PdfWriter.getInstance(document, out);
            document.open();

            // Title block
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, NAVY);
            Paragraph title = new Paragraph("Driver Performance Report", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            document.add(title);

            Font infoFont = FontFactory.getFont(FontFactory.HELVETICA, 10, SLATE_600);
            Paragraph driverLine = new Paragraph("Driver ID: " + safe(driverId), infoFont);
            driverLine.setAlignment(Element.ALIGN_CENTER);
            document.add(driverLine);

            Paragraph dateLine = new Paragraph("Generated: " + LocalDateTime.now().format(DT_FMT), infoFont);
            dateLine.setAlignment(Element.ALIGN_CENTER);
            document.add(dateLine);
            document.add(new Paragraph(" "));

            // Key metrics table
            PdfPTable stats = new PdfPTable(2);
            stats.setWidthPercentage(65);
            stats.setHorizontalAlignment(Element.ALIGN_CENTER);
            stats.setWidths(new float[]{3f, 2f});

            addStyledHeader(stats, "Metric", "Value");

            Font labelFont = FontFactory.getFont(FontFactory.HELVETICA, 10, SLATE_600);
            Font valueFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, NAVY);

            addStatRow(stats, "Total Manifests",
                p != null && p.totalManifests() != null ? String.valueOf(p.totalManifests()) : "—",
                labelFont, valueFont, 0);
            addStatRow(stats, "Completed Manifests",
                p != null && p.completedManifests() != null ? String.valueOf(p.completedManifests()) : "—",
                labelFont, valueFont, 1);
            addStatRow(stats, "Success Rate",
                p != null && p.successRate() != null ? String.format("%.1f%%", p.successRate()) : "—",
                labelFont, valueFont, 2);
            addStatRow(stats, "Total Distance Covered",
                p != null && p.totalDistanceCovered() != null ? String.format("%.2f km", p.totalDistanceCovered()) : "—",
                labelFont, valueFont, 3);

            document.add(stats);

            // Manifests by status breakdown
            if (p != null && p.manifestsByStatus() != null && !p.manifestsByStatus().isEmpty()) {
                document.add(new Paragraph(" "));

                Font sectionFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, NAVY);
                Paragraph sectionTitle = new Paragraph("Manifest Status Breakdown", sectionFont);
                document.add(sectionTitle);
                document.add(new Paragraph(" "));

                PdfPTable statusTable = new PdfPTable(2);
                statusTable.setWidthPercentage(60);
                statusTable.setHorizontalAlignment(Element.ALIGN_CENTER);
                statusTable.setWidths(new float[]{3f, 1.5f});

                addStyledHeader(statusTable, "Status", "Count");

                int row = 0;
                for (Map.Entry<String, Long> entry : p.manifestsByStatus().entrySet()) {
                    Color bg = (row % 2 == 0) ? Color.WHITE : SLATE_100;
                    Font sFont = FontFactory.getFont(FontFactory.HELVETICA, 10, SLATE_600);
                    Color cColor = "COMPLETED".equals(entry.getKey()) ? EMERALD
                                 : "CANCELLED".equals(entry.getKey()) ? RED_CLR : NAVY;
                    Font cFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, cColor);

                    addCell(statusTable, entry.getKey().replace("_", " "), sFont, bg, Element.ALIGN_LEFT);
                    addCell(statusTable, String.valueOf(entry.getValue()),  cFont, bg, Element.ALIGN_CENTER);
                    row++;
                }
                document.add(statusTable);
            }

        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            if (document.isOpen()) {
                try { document.close(); } catch (Exception ignored) {}
            }
        }

        return out.toByteArray();
    }

    // ── Manifest Analytics PDF ────────────────────────────────────────────────
    @Override
    public byte[] generateAnalyticsPdf(AnalyticsDTO p) {
        Document document = new Document(PageSize.A4);
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        try {
            PdfWriter.getInstance(document, out);
            document.open();

            // Title block
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, NAVY);
            Paragraph title = new Paragraph("SmartLogix — Manifest Analytics Report", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            document.add(title);

            Font infoFont = FontFactory.getFont(FontFactory.HELVETICA, 10, SLATE_600);
            Paragraph dateLine = new Paragraph("Generated: " + LocalDateTime.now().format(DT_FMT), infoFont);
            dateLine.setAlignment(Element.ALIGN_CENTER);
            document.add(dateLine);
            document.add(new Paragraph(" "));

            if (p == null) {
                document.add(new Paragraph(
                    "No analytics data available.",
                    FontFactory.getFont(FontFactory.HELVETICA, 11, SLATE_600)));
            } else {
                // Summary metrics table
                Font sectionFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, NAVY);
                Paragraph sectionTitle = new Paragraph("Summary Metrics", sectionFont);
                document.add(sectionTitle);
                document.add(new Paragraph(" "));

                PdfPTable stats = new PdfPTable(2);
                stats.setWidthPercentage(70);
                stats.setHorizontalAlignment(Element.ALIGN_LEFT);
                stats.setWidths(new float[]{3.5f, 2f});

                addStyledHeader(stats, "Metric", "Value");

                Font labelFont = FontFactory.getFont(FontFactory.HELVETICA, 10, SLATE_600);
                Font valueFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, NAVY);

                addStatRow(stats, "Total Manifests",
                    p.totalManifests() != null ? String.valueOf(p.totalManifests()) : "—",
                    labelFont, valueFont, 0);
                addStatRow(stats, "Completed Manifests",
                    p.completedManifests() != null ? String.valueOf(p.completedManifests()) : "—",
                    labelFont, valueFont, 1);

                // Success rate — colour-coded
                String srText = "—";
                Color srColor = SLATE_600;
                if (p.successRate() != null) {
                    srText = String.format("%.1f%%", p.successRate());
                    srColor = p.successRate() >= 95 ? EMERALD : p.successRate() >= 80 ? AMBER : RED_CLR;
                }
                Font srFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, srColor);
                Color bg2 = SLATE_100;
                addCell(stats, "Success Rate", labelFont, bg2, Element.ALIGN_LEFT);
                addCell(stats, srText, srFont, bg2, Element.ALIGN_CENTER);

                addStatRow(stats, "Total Distance Covered",
                    p.totalDistanceCovered() != null ? String.format("%.2f km", p.totalDistanceCovered()) : "—",
                    labelFont, valueFont, 3);

                document.add(stats);

                // Manifests by status breakdown
                if (p.manifestsByStatus() != null && !p.manifestsByStatus().isEmpty()) {
                    document.add(new Paragraph(" "));

                    Paragraph bsTitle = new Paragraph("Manifest Status Breakdown", sectionFont);
                    document.add(bsTitle);
                    document.add(new Paragraph(" "));

                    PdfPTable statusTable = new PdfPTable(2);
                    statusTable.setWidthPercentage(60);
                    statusTable.setHorizontalAlignment(Element.ALIGN_LEFT);
                    statusTable.setWidths(new float[]{3f, 1.5f});

                    addStyledHeader(statusTable, "Status", "Count");

                    int row = 0;
                    for (Map.Entry<String, Long> entry : p.manifestsByStatus().entrySet()) {
                        Color bg = (row % 2 == 0) ? Color.WHITE : SLATE_100;
                        Font sFont = FontFactory.getFont(FontFactory.HELVETICA, 10, SLATE_600);
                        Color cColor = "COMPLETED".equals(entry.getKey()) ? EMERALD
                                     : "CANCELLED".equals(entry.getKey()) ? RED_CLR : NAVY;
                        Font cFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, cColor);

                        addCell(statusTable, entry.getKey().replace("_", " "), sFont, bg, Element.ALIGN_LEFT);
                        addCell(statusTable, String.valueOf(entry.getValue()), cFont, bg, Element.ALIGN_CENTER);
                        row++;
                    }
                    document.add(statusTable);
                }
            }

        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            if (document.isOpen()) {
                try { document.close(); } catch (Exception ignored) {}
            }
        }

        return out.toByteArray();
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    private void addStyledHeader(PdfPTable table, String... headers) {
        Font hFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);
        for (String header : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(header, hFont));
            cell.setBackgroundColor(HEADER_BG);
            cell.setHorizontalAlignment(Element.ALIGN_CENTER);
            cell.setPadding(7);
            cell.setBorderColor(HEADER_BG);
            table.addCell(cell);
        }
    }

    private void addCell(PdfPTable table, String text, Font font, Color bg, int align) {
        PdfPCell cell = new PdfPCell(new Phrase(safe(text), font));
        cell.setBackgroundColor(bg);
        cell.setHorizontalAlignment(align);
        cell.setPadding(5);
        cell.setBorderColor(new Color(226, 232, 240));
        table.addCell(cell);
    }

    private void addStatRow(PdfPTable table, String label, String value,
                            Font labelFont, Font valueFont, int rowIndex) {
        Color bg = (rowIndex % 2 == 0) ? Color.WHITE : SLATE_100;
        addCell(table, label, labelFont, bg, Element.ALIGN_LEFT);
        addCell(table, value, valueFont, bg, Element.ALIGN_CENTER);
    }

    private static String safe(String s) {
        return (s != null && !s.isBlank()) ? s : "—";
    }
}

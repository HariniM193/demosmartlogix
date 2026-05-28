package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.manifest.ManifestMapper;
import com.cognizant.smartlogix.dto.manifest.ManifestResponseDTO;
import com.cognizant.smartlogix.dto.manifest.StopDTO;
import com.cognizant.smartlogix.service.PdfExportService;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.util.stream.Stream;

@Service
public class PdfExportServiceImpl implements PdfExportService {

    @Autowired
    private ManifestMapper manifestMapper;

    @Override
    public byte[] generateManifestPdf(ManifestResponseDTO manifest) {
        if (manifest == null) {
            throw new IllegalArgumentException("Cannot generate PDF: Manifest data is null");
        }

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 36, 36, 36, 36);

        try {
            PdfWriter.getInstance(document, out);
            document.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, Color.BLACK);
            Font subHeaderFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, Color.DARK_GRAY);
            Font tableHeaderFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE);
            Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 9);

            // Title Section
            Paragraph title = new Paragraph("SmartLogix - Digital Trip Sheet", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            title.setSpacingAfter(20);
            document.add(title);

            // 1. MANIFEST SUMMARY BOX
            PdfPTable summaryTable = new PdfPTable(2);
            summaryTable.setWidthPercentage(100);
            summaryTable.setSpacingAfter(20);

            addSummaryCell(summaryTable, "Manifest ID: " + manifest.manifestId(), subHeaderFont);
            addSummaryCell(summaryTable, "Scheduled Date: " + manifest.scheduledDate(), subHeaderFont);

            // Added Driver ID here next to Vehicle ID
            addSummaryCell(summaryTable, "Vehicle ID: " + manifest.vehicleId(), subHeaderFont);
            addSummaryCell(summaryTable, "Driver ID: " + (manifest.driverId() != null ? manifest.driverId() : "--"), subHeaderFont);

            addSummaryCell(summaryTable, "Current Status: " + manifest.status(), subHeaderFont);
            addSummaryCell(summaryTable, "Total Est. Duration: " + manifest.totalTime(), subHeaderFont);
            addSummaryCell(summaryTable, "Travel Distance: " + manifest.totalDistance() + " km", subHeaderFont);

            // Adding an empty cell to balance out the 2-column layout grid since we now have 7 items
            addSummaryCell(summaryTable, "", subHeaderFont);

            document.add(summaryTable);

            // 2. DELIVERY STOPS TABLE
            PdfPTable stopsTable = new PdfPTable(new float[]{0.8f, 1.2f, 3f, 1.5f, 1.5f, 2f});
            stopsTable.setWidthPercentage(100);

            Stream.of("Seq", "Fulfillment ID", "Coordinates", "Est. Arrival", "Actual Time", "Status")
                    .forEach(columnTitle -> {
                        PdfPCell header = new PdfPCell(new Phrase(columnTitle, tableHeaderFont));
                        header.setBackgroundColor(new Color(44, 62, 80));
                        header.setHorizontalAlignment(Element.ALIGN_CENTER);
                        header.setPadding(6);
                        stopsTable.addCell(header);
                    });

            if (manifest.stops() != null) {
                for (StopDTO stop : manifest.stops()) {
                    stopsTable.addCell(createCenterCell(String.valueOf(stop.sequence()), cellFont));
                    stopsTable.addCell(createCenterCell(String.valueOf(stop.fulfillmentId()), cellFont));
                    stopsTable.addCell(createCenterCell(stop.latitude() + ", " + stop.longitude(), cellFont));
                    stopsTable.addCell(createCenterCell(manifestMapper.formatTimeForPdf(stop.estimatedArrivalTime()), cellFont));
                    stopsTable.addCell(createCenterCell(manifestMapper.formatTimeForPdf(stop.actualArrivalTime()), cellFont));

                    PdfPCell statusCell = createCenterCell(stop.status(), cellFont);
                    if ("COMPLETED".equals(stop.status())) {
                        statusCell.setBackgroundColor(new Color(232, 245, 233));
                    } else if ("PENDING".equals(stop.status())) {
                        statusCell.setBackgroundColor(new Color(255, 243, 224));
                    }
                    stopsTable.addCell(statusCell);
                }
            }

            document.add(stopsTable);

            // 3. SIGNATURE SECTION
            Paragraph sign = new Paragraph("\n\n\n__________________________\nDriver Signature", subHeaderFont);
            sign.setAlignment(Element.ALIGN_RIGHT);
            document.add(sign);

            document.close();

        } catch (Exception e) {
            throw new RuntimeException("Failure during PDF generation for Manifest: " + manifest.manifestId(), e);
        }
        return out.toByteArray();
    }

    private void addSummaryCell(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text != null ? text : "--", font));
        cell.setBorder(Rectangle.NO_BORDER);
        cell.setPadding(4);
        table.addCell(cell);
    }

    private PdfPCell createCenterCell(String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text != null ? text : "--", font));
        cell.setHorizontalAlignment(Element.ALIGN_CENTER);
        cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
        cell.setPadding(5);
        return cell;
    }
}
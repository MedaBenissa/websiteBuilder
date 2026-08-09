export type ExcelCellValue = string | number | boolean | Date | null | undefined;

export interface ExcelColumn<Row> {
    header: string;
    value: (row: Row) => ExcelCellValue;
}

function escapeXml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function safeSpreadsheetString(value: string): string {
    const normalized = value.replace(/\u0000/g, "");

    /* Prevent spreadsheet formula injection in exported customer data. */
    return /^[=+\-@]/.test(normalized)
        ? `'${normalized}`
        : normalized;
}

function cellXml(value: ExcelCellValue): string {
    if (value === null || value === undefined) {
        return '<Cell><Data ss:Type="String"></Data></Cell>';
    }

    if (value instanceof Date) {
        const valid = !Number.isNaN(value.getTime());
        return valid
            ? `<Cell><Data ss:Type="DateTime">${escapeXml(value.toISOString())}</Data></Cell>`
            : '<Cell><Data ss:Type="String"></Data></Cell>';
    }

    if (typeof value === "number") {
        return Number.isFinite(value)
            ? `<Cell><Data ss:Type="Number">${value}</Data></Cell>`
            : '<Cell><Data ss:Type="String"></Data></Cell>';
    }

    if (typeof value === "boolean") {
        return `<Cell><Data ss:Type="Boolean">${value ? 1 : 0}</Data></Cell>`;
    }

    return `<Cell><Data ss:Type="String">${escapeXml(
        safeSpreadsheetString(value),
    )}</Data></Cell>`;
}

function safeSheetName(value: string): string {
    const normalized = value
        .replace(/[\\/?*\[\]:]/g, " ")
        .trim()
        .slice(0, 31);

    return normalized || "Export";
}

function ensureXlsExtension(fileName: string): string {
    const normalized = fileName.trim() || "export";
    return normalized.toLowerCase().endsWith(".xls")
        ? normalized
        : `${normalized}.xls`;
}

export function exportRowsToExcel<Row>(options: {
    fileName: string;
    sheetName: string;
    columns: ExcelColumn<Row>[];
    rows: Row[];
}): void {
    const header = options.columns
        .map(
            (column) =>
                `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(
                    column.header,
                )}</Data></Cell>`,
        )
        .join("");

    const body = options.rows
        .map(
            (row) =>
                `<Row>${options.columns
                    .map((column) => cellXml(column.value(row)))
                    .join("")}</Row>`,
        )
        .join("");

    const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Arial" ss:Size="10"/>
  </Style>
  <Style ss:ID="Header">
   <Font ss:FontName="Arial" ss:Size="10" ss:Bold="1"/>
   <Interior ss:Color="#E2E8F0" ss:Pattern="Solid"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="${escapeXml(safeSheetName(options.sheetName))}">
  <Table>
   <Row>${header}</Row>
   ${body}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <FreezePanes/><FrozenNoSplit/><SplitHorizontal>1</SplitHorizontal><TopRowBottomPane>1</TopRowBottomPane>
  </WorksheetOptions>
 </Worksheet>
</Workbook>`;

    const blob = new Blob(["\uFEFF", workbook], {
        type: "application/vnd.ms-excel;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = ensureXlsExtension(options.fileName);
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function exportDateStamp(date = new Date()): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

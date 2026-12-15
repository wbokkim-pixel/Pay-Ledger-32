import * as XLSX from 'xlsx';
import { SAMPLE_EMPLOYEES } from '../data/sampleEmployees';
import {
  CalculatedPayrollRow,
  EmployeeInput,
  ExcelParseResult,
  PayrollSettings,
  PayrollTotals,
} from '../types/payroll';
import {
  formatPayMonthLabel,
  getRoundingRuleLabel,
} from './payrollCalculator';

function normalizeHeader(raw: unknown): string {
  return String(raw ?? '')
    .replace(/\r?\n/g, '')
    .replace(/\s+/g, '')
    .replace(/\(.*?\)/g, '')
    .toLowerCase()
    .trim();
}

function parseSafeNumber(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : fallback;
  }
  if (raw === null || raw === undefined) return fallback;
  const cleaned = String(raw)
    .replace(/,/g, '')
    .replace(/원|시간|일|₩|\s/g, '')
    .trim();
  if (!cleaned) return fallback;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseSafeString(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  return String(raw).trim();
}

interface HeaderAliases {
  key: string;
  label: string;
  required: boolean;
  aliases: string[];
}

const COLUMN_SCHEMA: HeaderAliases[] = [
  { key: 'name', label: '이름', required: true, aliases: ['이름', '성명', '직원명', '사원명', '근로자명', 'name', 'employee'] },
  { key: 'baseSalary', label: '기본급', required: true, aliases: ['기본급', '월기본급', '월급', '기본급여', '기준급여', 'basesalary', 'salary'] },
  { key: 'workDays', label: '근무일수', required: true, aliases: ['근무일수', '실근무일수', '출근일수', '근무일', 'workdays', 'workingdays'] },
  { key: 'employeeNo', label: '사번', required: false, aliases: ['사번', '사원번호', '직원번호', 'empno', 'id'] },
  { key: 'department', label: '부서', required: false, aliases: ['부서', '부서명', '소속', '팀', 'department', 'team'] },
  { key: 'position', label: '직급', required: false, aliases: ['직급', '직책', '직위', 'position', 'title'] },
  { key: 'genericNonTaxable', label: '비과세수당', required: false, aliases: ['비과세수당', '비과세', '비과세합계', '비과세금액', 'nontaxable'] },
  { key: 'mealAllowance', label: '식대', required: false, aliases: ['식대', '식비', '중식대', '식대비과세', 'meal', 'mealallowance'] },
  { key: 'carAllowance', label: '자가운전', required: false, aliases: ['자가운전', '자가운전보조금', '차량유지비', '차량보조금', '교통비', 'car', 'carallowance'] },
  { key: 'overtimeHours', label: '연장근로시간', required: false, aliases: ['연장근로시간', '연장시간', '연장근로', '초과근무시간', '잔업시간', 'overtime', 'overtimehours'] },
  { key: 'nightHours', label: '야간근로시간', required: false, aliases: ['야간근로시간', '야간시간', '야간근로', '심야근로시간', 'night', 'nighthours'] },
  { key: 'holidayHours', label: '휴일근로시간', required: false, aliases: ['휴일근로시간', '휴일시간', '휴일근로', '특근시간', 'holiday', 'holidayhours'] },
  { key: 'email', label: '이메일', required: false, aliases: ['이메일', '메일', '메일주소', '이메일주소', 'email', 'e-mail'] },
];

export async function parseEmployeeExcelFile(
  file: File,
  defaultWorkDays = 22
): Promise<ExcelParseResult> {
  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return {
        success: false,
        employees: [],
        errorTitle: '시트를 찾을 수 없습니다',
        errorMessage: '업로드한 파일에 유효한 워크시트가 포함되어 있지 않습니다. 샘플 명부(.xlsx) 양식을 참고해 주세요.',
      };
    }

    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      defval: '',
      blankrows: false,
    });

    if (!rawMatrix || rawMatrix.length < 2) {
      return {
        success: false,
        employees: [],
        errorTitle: '직원 데이터가 비어 있습니다',
        errorMessage: '첫 번째 행에 컬럼 헤더(이름, 기본급, 근무일수)가 있고, 두 번째 행부터 직원 데이터가 입력되어 있어야 합니다.',
      };
    }

    // Locate header row within the first 5 non-empty rows (handles files with title rows above headers)
    let headerRowIndex = 0;
    let bestScore = -1;
    const scanLimit = Math.min(rawMatrix.length, 5);
    for (let r = 0; r < scanLimit; r++) {
      const row = rawMatrix[r];
      if (!Array.isArray(row)) continue;
      let score = 0;
      for (const cell of row) {
        const norm = normalizeHeader(cell);
        if (COLUMN_SCHEMA.some((col) => col.aliases.includes(norm))) {
          score += 1;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        headerRowIndex = r;
      }
    }

    const headerRow = rawMatrix[headerRowIndex] as unknown[];
    const detectedHeaders = headerRow
      .map((h) => parseSafeString(h))
      .filter((h) => h.length > 0);

    const colIndexMap: Record<string, number> = {};
    headerRow.forEach((cell, idx) => {
      const norm = normalizeHeader(cell);
      if (!norm) return;
      for (const schemaCol of COLUMN_SCHEMA) {
        if (colIndexMap[schemaCol.key] === undefined && schemaCol.aliases.includes(norm)) {
          colIndexMap[schemaCol.key] = idx;
        }
      }
    });

    const missingRequired = COLUMN_SCHEMA.filter(
      (c) => c.required && colIndexMap[c.key] === undefined
    );

    if (missingRequired.length > 0) {
      return {
        success: false,
        employees: [],
        errorTitle: `필수 컬럼 누락: ${missingRequired.map((c) => c.label).join(', ')}`,
        errorMessage: `업로드한 엑셀에서 필수 컬럼(${missingRequired.map((c) => `'${c.label}'`).join(', ')})을 인식하지 못했습니다. 헤더명을 확인하거나 상단의 '샘플 명부(.xlsx) 다운로드' 양식을 사용해 주세요.`,
        detectedHeaders,
      };
    }

    const employees: EmployeeInput[] = [];
    const warnings: string[] = [];

    for (let r = headerRowIndex + 1; r < rawMatrix.length; r++) {
      const row = rawMatrix[r];
      if (!Array.isArray(row)) continue;

      const name = parseSafeString(row[colIndexMap.name]);
      // Skip empty or summary rows like "합계" / "총계"
      if (!name || name === '합계' || name === '총계' || name === '소계') {
        continue;
      }

      const baseSalary = parseSafeNumber(row[colIndexMap.baseSalary], 0);
      const rawWorkDaysCell = row[colIndexMap.workDays];
      const workDays =
        rawWorkDaysCell === '' || rawWorkDaysCell === null || rawWorkDaysCell === undefined
          ? defaultWorkDays
          : parseSafeNumber(rawWorkDaysCell, defaultWorkDays);

      if (baseSalary < 0 || workDays < 0) {
        warnings.push(`${r + 1}행(${name}): 음수 값이 감지되어 0으로 보정되었습니다.`);
      }

      employees.push({
        id: `emp-upload-${r}-${Date.now()}`,
        employeeNo:
          colIndexMap.employeeNo !== undefined
            ? parseSafeString(row[colIndexMap.employeeNo])
            : `EMP-${String(employees.length + 1).padStart(3, '0')}`,
        name,
        department:
          colIndexMap.department !== undefined
            ? parseSafeString(row[colIndexMap.department])
            : '',
        position:
          colIndexMap.position !== undefined
            ? parseSafeString(row[colIndexMap.position])
            : '',
        baseSalary: Math.max(0, baseSalary),
        workDays: Math.max(0, workDays),
        genericNonTaxable:
          colIndexMap.genericNonTaxable !== undefined
            ? Math.max(0, parseSafeNumber(row[colIndexMap.genericNonTaxable], 0))
            : 0,
        mealAllowance:
          colIndexMap.mealAllowance !== undefined
            ? Math.max(0, parseSafeNumber(row[colIndexMap.mealAllowance], 0))
            : 0,
        carAllowance:
          colIndexMap.carAllowance !== undefined
            ? Math.max(0, parseSafeNumber(row[colIndexMap.carAllowance], 0))
            : 0,
        overtimeHours:
          colIndexMap.overtimeHours !== undefined
            ? Math.max(0, parseSafeNumber(row[colIndexMap.overtimeHours], 0))
            : 0,
        nightHours:
          colIndexMap.nightHours !== undefined
            ? Math.max(0, parseSafeNumber(row[colIndexMap.nightHours], 0))
            : 0,
        holidayHours:
          colIndexMap.holidayHours !== undefined
            ? Math.max(0, parseSafeNumber(row[colIndexMap.holidayHours], 0))
            : 0,
        email:
          colIndexMap.email !== undefined ? parseSafeString(row[colIndexMap.email]) : '',
      });
    }

    if (employees.length === 0) {
      return {
        success: false,
        employees: [],
        errorTitle: '계산할 직원 행이 없습니다',
        errorMessage: '헤더는 정상 인식되었으나 직원 이름이 입력된 유효 행이 없습니다.',
        detectedHeaders,
      };
    }

    const optionalSchema = COLUMN_SCHEMA.filter(
      (c) => !c.required && !['employeeNo', 'department', 'position'].includes(c.key)
    );
    const detectedOptionalColumns = optionalSchema
      .filter((c) => colIndexMap[c.key] !== undefined)
      .map((c) => c.label);
    const missingOptionalColumns = optionalSchema
      .filter((c) => colIndexMap[c.key] === undefined)
      .map((c) => c.label);

    return {
      success: true,
      employees,
      report: {
        fileName: file.name,
        rowCount: employees.length,
        detectedOptionalColumns,
        missingOptionalColumns,
        warnings,
      },
    };
  } catch {
    return {
      success: false,
      employees: [],
      errorTitle: '엑셀 파일을 읽을 수 없습니다',
      errorMessage:
        '손상된 파일이거나 지원하지 않는 형식입니다. 암호가 해제된 표준 .xlsx 또는 .xls 파일인지 확인해 주세요.',
    };
  }
}

export function downloadSampleExcel(): void {
  const rows = SAMPLE_EMPLOYEES.map((emp) => ({
    사번: emp.employeeNo,
    이름: emp.name,
    부서: emp.department,
    직급: emp.position,
    기본급: emp.baseSalary,
    근무일수: emp.workDays,
    식대: emp.mealAllowance,
    자가운전: emp.carAllowance,
    비과세수당: emp.genericNonTaxable,
    연장근로시간: emp.overtimeHours,
    야간근로시간: emp.nightHours,
    휴일근로시간: emp.holidayHours,
    이메일: emp.email,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 14 },
    { wch: 10 },
    { wch: 16 },
    { wch: 12 },
    { wch: 14 },
    { wch: 10 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 28 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '직원명부_샘플');
  XLSX.writeFile(workbook, '페이롤웍스_샘플직원명부_32명.xlsx');
}

export function exportPayrollLedgerExcel(
  rows: CalculatedPayrollRow[],
  totals: PayrollTotals,
  settings: PayrollSettings
): void {
  const ledgerRows = rows.map((r, index) => {
    const baseRow: Record<string, string | number> = {
      번호: index + 1,
      사번: r.employee.employeeNo || '-',
      이름: r.employee.name,
      부서: r.employee.department || '-',
      직급: r.employee.position || '-',
      기본급: r.employee.baseSalary,
      근무일수: r.employee.workDays,
      일할급여: r.proratedBasePay,
      통상시급: r.ordinaryHourlyWage,
      연장시간: r.employee.overtimeHours,
      연장수당: r.overtimePay,
      야간시간: r.employee.nightHours,
      야간수당: r.nightPay,
      휴일시간: r.employee.holidayHours,
      휴일수당: r.holidayPay,
      비과세인정액: r.recognizedNonTaxable,
      비과세초과과세분: r.nonTaxableExcess,
      총지급액: r.grossPay,
      과세급여: r.taxablePay,
      국민연금: r.nationalPension,
      건강보험: r.healthInsurance,
    };

    if (settings.includeLongTermCare) {
      baseRow['장기요양보험'] = r.longTermCare;
    }

    baseRow['고용보험'] = r.employmentInsurance;
    baseRow['근로소득세'] = r.incomeTax;

    if (settings.includeLocalIncomeTax) {
      baseRow['지방소득세'] = r.localIncomeTax;
    }

    baseRow['공제합계'] = r.totalDeductions;
    baseRow['실수령액'] = r.netPay;
    baseRow['이메일'] = r.employee.email || '';

    return baseRow;
  });

  // Append fixed summary total row
  const totalRow: Record<string, string | number> = {
    번호: '',
    사번: '',
    이름: '합계',
    부서: `총 ${totals.employeeCount}명`,
    직급: '',
    기본급: totals.baseSalary,
    근무일수: '',
    일할급여: totals.proratedBasePay,
    통상시급: '',
    연장시간: totals.overtimeHours,
    연장수당: totals.overtimePay,
    야간시간: totals.nightHours,
    야간수당: totals.nightPay,
    휴일시간: totals.holidayHours,
    휴일수당: totals.holidayPay,
    비과세인정액: totals.recognizedNonTaxable,
    비과세초과과세분: totals.nonTaxableExcess,
    총지급액: totals.grossPay,
    과세급여: totals.taxablePay,
    국민연금: totals.nationalPension,
    건강보험: totals.healthInsurance,
  };

  if (settings.includeLongTermCare) {
    totalRow['장기요양보험'] = totals.longTermCare;
  }

  totalRow['고용보험'] = totals.employmentInsurance;
  totalRow['근로소득세'] = totals.incomeTax;

  if (settings.includeLocalIncomeTax) {
    totalRow['지방소득세'] = totals.localIncomeTax;
  }

  totalRow['공제합계'] = totals.totalDeductions;
  totalRow['실수령액'] = totals.netPay;
  totalRow['이메일'] = '';

  ledgerRows.push(totalRow);

  const ledgerSheet = XLSX.utils.json_to_sheet(ledgerRows);
  ledgerSheet['!cols'] = [
    { wch: 6 },
    { wch: 13 },
    { wch: 10 },
    { wch: 14 },
    { wch: 10 },
    { wch: 13 },
    { wch: 9 },
    { wch: 13 },
    { wch: 11 },
    { wch: 9 },
    { wch: 12 },
    { wch: 9 },
    { wch: 12 },
    { wch: 9 },
    { wch: 12 },
    { wch: 13 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 12 },
    { wch: 12 },
    ...(settings.includeLongTermCare ? [{ wch: 12 }] : []),
    { wch: 12 },
    { wch: 12 },
    ...(settings.includeLocalIncomeTax ? [{ wch: 12 }] : []),
    { wch: 14 },
    { wch: 15 },
    { wch: 26 },
  ];

  // Sheet 2: Calculation basis & summary
  const summaryRows = [
    { 항목: '회사명', 기준값: settings.companyName },
    { 항목: '귀속연월', 기준값: formatPayMonthLabel(settings.payMonth) },
    { 항목: '지급예정일', 기준값: settings.payDate },
    { 항목: '해당월 기준 근무일수', 기준값: `${settings.standardWorkDays}일` },
    { 항목: '일 소정근로시간', 기준값: `${settings.dailyWorkHours}시간 (월 ${settings.standardWorkDays * settings.dailyWorkHours}시간)` },
    { 항목: '비과세 공제 전 차감', 기준값: settings.applyNonTaxableDeduction ? '적용 (과세급여 기준 산출)' : '미적용 (총지급액 기준)' },
    { 항목: '식대 비과세 월 한도', 기준값: settings.mealAllowanceLimit },
    { 항목: '자가운전보조금 월 한도', 기준값: settings.carAllowanceLimit },
    { 항목: '공제 단수 처리 규칙', 기준값: getRoundingRuleLabel(settings.roundingRule) },
    { 항목: '4대보험 요율', 기준값: '국민연금 4.5% / 건강보험 3.545% / 고용보험 0.9%' },
    { 항목: '총 정산 인원', 기준값: `${totals.employeeCount}명 (일할정산 ${totals.proratedCount}명)` },
    { 항목: '총 지급액 합계', 기준값: totals.grossPay },
    { 항목: '총 공제액 합계', 기준값: totals.totalDeductions },
    { 항목: '총 실수령액 합계', 기준값: totals.netPay },
  ];

  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 24 }, { wch: 44 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, ledgerSheet, '급여대장');
  XLSX.utils.book_append_sheet(workbook, summarySheet, '정산기준_요약');

  const safeCompany = settings.companyName.replace(/[\\/:*?"<>|]/g, '').trim() || '급여대장';
  XLSX.writeFile(workbook, `${safeCompany}_${settings.payMonth}_급여대장.xlsx`);
}

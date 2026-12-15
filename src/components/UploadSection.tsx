import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ColumnDetectionReport } from '../types/payroll';

interface UploadSectionProps {
  onFileSelect: (file: File) => void;
  onDownloadSample: () => void;
  onLoadSampleData: () => void;
  isProcessing: boolean;
  parseError: {
    title: string;
    message: string;
    detectedHeaders?: string[];
  } | null;
  onClearError: () => void;
  detectionReport: ColumnDetectionReport | null;
  hasEmployees: boolean;
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  onFileSelect,
  onDownloadSample,
  onLoadSampleData,
  isProcessing,
  parseError,
  onClearError,
  detectionReport,
  hasEmployees,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelect(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
      e.target.value = '';
    }
  };

  return (
    <section
      id="upload-section"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="px-6 py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            직원 명부 엑셀(.xlsx) 업로드 및 즉시 테스트
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            필수 컬럼(이름, 기본급, 근무일수)과 선택 컬럼(비과세수당·식대·자가운전, 연장·야간·휴일시간, 이메일)을 자동 인식하여 브라우저에서 즉시 산출합니다.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onDownloadSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            샘플 명부(.xlsx) 다운로드
          </button>
          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            샘플 데이터 바로 불러오기 (32명)
          </button>
        </div>
      </div>

      <div className="p-6">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`group relative flex flex-col sm:flex-row items-center justify-between gap-4 px-5 ${
            hasEmployees ? 'py-4' : 'py-8'
          } border border-dashed rounded-md transition-colors cursor-pointer ${
            isDragging
              ? 'border-blue-600 bg-blue-50/50'
              : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleInputChange}
            className="hidden"
            aria-label="직원 명부 엑셀 파일 선택"
          />
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-md bg-white border border-slate-200 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-slate-700" />
            </div>
            <div className="text-left">
              <p className="text-sm font-medium text-slate-900">
                {isProcessing
                  ? '엑셀 파일을 분석하는 중입니다...'
                  : '직원 명부 파일(.xlsx, .xls, .csv)을 여기에 드래그하거나 클릭하여 선택하세요'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                숫자 쉼표(,)·공백·빈 셀 자동 정제 · 외부 서버 전송 없이 브라우저 내부에서 즉시 계산
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md group-hover:border-slate-400 transition-colors whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5" />
            파일 선택
          </span>
        </div>

        {/* Error Alert */}
        {parseError && (
          <div
            role="alert"
            className="mt-4 p-4 bg-red-50/80 border border-red-200 rounded-md flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
              <div className="text-xs leading-relaxed">
                <p className="font-semibold text-red-900">{parseError.title}</p>
                <p className="mt-0.5 text-red-800">{parseError.message}</p>
                {parseError.detectedHeaders && parseError.detectedHeaders.length > 0 && (
                  <p className="mt-1.5 text-red-700">
                    감지된 헤더: {parseError.detectedHeaders.join(', ')}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClearError}
              className="p-1 text-red-500 hover:text-red-800 transition-colors cursor-pointer"
              aria-label="오류 메시지 닫기"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Parsed File Summary Metadata (Unboxed clean text) */}
        {detectionReport && !parseError && (
          <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="font-medium text-slate-900">{detectionReport.fileName}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="tabular-nums">총 {detectionReport.rowCount}명 인식</span>
              {detectionReport.detectedOptionalColumns.length > 0 && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span>
                    선택 컬럼 인식: {detectionReport.detectedOptionalColumns.join(', ')}
                  </span>
                </>
              )}
            </div>
            {detectionReport.missingOptionalColumns.length > 0 && (
              <div className="text-slate-500">
                미포함 항목(기본값 0 적용): {detectionReport.missingOptionalColumns.join(', ')}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

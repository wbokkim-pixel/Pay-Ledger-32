import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EmployeeInput } from '../types/payroll';

interface EmployeeEditModalProps {
  employee: EmployeeInput | null;
  isNew: boolean;
  defaultWorkDays: number;
  onClose: () => void;
  onSave: (employee: EmployeeInput) => void;
  onDelete?: (id: string) => void;
}

export const EmployeeEditModal: React.FC<EmployeeEditModalProps> = ({
  employee,
  isNew,
  defaultWorkDays,
  onClose,
  onSave,
  onDelete,
}) => {
  const [form, setForm] = useState<EmployeeInput | null>(employee);

  useEffect(() => {
    setForm(employee);
  }, [employee]);

  if (!form) return null;

  const setNum = (key: keyof EmployeeInput, val: string) => {
    const cleaned = val.replace(/,/g, '').trim();
    const num = cleaned === '' ? 0 : Math.max(0, Number(cleaned) || 0);
    setForm({ ...form, [key]: num });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave({
      ...form,
      name: form.name.trim(),
      department: form.department.trim(),
      position: form.position.trim(),
      employeeNo: form.employeeNo.trim(),
      email: form.email.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="employee-edit-title"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 id="employee-edit-title" className="text-base font-semibold text-slate-900">
            {isNew ? '직원 개별 추가' : `${form.name} 급여 항목 수정`}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                성명 *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                placeholder="홍길동"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                사번
              </label>
              <input
                type="text"
                value={form.employeeNo}
                onChange={(e) => setForm({ ...form, employeeNo: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                placeholder="HB-2026-033"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                부서
              </label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                placeholder="경영지원팀"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                직급
              </label>
              <input
                type="text"
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                placeholder="대리"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                이메일 (급여명세서 수신용)
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                placeholder="name@company.co.kr"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                기본급 (원) *
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={form.baseSalary}
                onChange={(e) => setNum('baseSalary', e.target.value)}
                className="w-full px-3 py-2 text-sm text-right font-mono-num border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                실근무일수 (기준 {defaultWorkDays}일)
              </label>
              <input
                type="number"
                min={0}
                max={31}
                step={0.5}
                value={form.workDays}
                onChange={(e) => setNum('workDays', e.target.value)}
                className="w-full px-3 py-2 text-sm text-right font-mono-num border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                식대 (원)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={form.mealAllowance}
                onChange={(e) => setNum('mealAllowance', e.target.value)}
                className="w-full px-3 py-2 text-sm text-right font-mono-num border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                자가운전보조금 (원)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={form.carAllowance}
                onChange={(e) => setNum('carAllowance', e.target.value)}
                className="w-full px-3 py-2 text-sm text-right font-mono-num border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                기타 비과세수당 (원)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={form.genericNonTaxable}
                onChange={(e) => setNum('genericNonTaxable', e.target.value)}
                className="w-full px-3 py-2 text-sm text-right font-mono-num border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                연장근로 (시간)
              </label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={form.overtimeHours}
                onChange={(e) => setNum('overtimeHours', e.target.value)}
                className="w-full px-3 py-2 text-sm text-right font-mono-num border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                야간근로 (시간)
              </label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={form.nightHours}
                onChange={(e) => setNum('nightHours', e.target.value)}
                className="w-full px-3 py-2 text-sm text-right font-mono-num border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                휴일근로 (시간)
              </label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={form.holidayHours}
                onChange={(e) => setNum('holidayHours', e.target.value)}
                className="w-full px-3 py-2 text-sm text-right font-mono-num border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            {!isNew && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(form.id)}
                className="px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
              >
                직원 삭제
              </button>
            ) : (
              <div />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer"
              >
                저장 및 재계산
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

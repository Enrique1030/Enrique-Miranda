
import React, { useState, useEffect } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon?: React.ReactNode;
  helperText?: string;
}

export const Input: React.FC<InputProps> = ({ label, icon, helperText, className, ...props }) => {
  return (
    <div className={`flex flex-col gap-1 ${className || ''}`}>
      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">
        {label}
      </label>
      <div className="relative">
        <input
          className={`w-full bg-surface-800 text-slate-900 border border-slate-300 rounded-xl px-4 py-3 ${icon ? 'pl-10' : 'pl-4'} focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent focus:bg-white transition-all shadow-sm placeholder-slate-400 text-base font-bold ${className || ''}`}
          {...props}
        />
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            {icon}
          </div>
        )}
      </div>
      {helperText && (
        <p className="text-[10px] text-slate-500 ml-1">{helperText}</p>
      )}
    </div>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label: string;
}

export const Select: React.FC<SelectProps> = ({ label, children, ...props }) => {
    return (
        <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">
                {label}
            </label>
            <div className="relative">
                <select
                    className="w-full bg-surface-800 text-slate-900 border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent focus:bg-white transition-all shadow-sm text-base font-bold appearance-none"
                    {...props}
                >
                    {children}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
            </div>
        </div>
    )
}

interface FormattedNumberInputProps extends Omit<InputProps, 'value' | 'onChange' | 'type'> {
  value: number;
  onChange: (value: number) => void;
}

export const FormattedNumberInput: React.FC<FormattedNumberInputProps> = ({ value, onChange, ...props }) => {
  const [displayValue, setDisplayValue] = useState(() => 
    value === 0 ? '' : value.toLocaleString('en-US', { maximumFractionDigits: 10 })
  );

  useEffect(() => {
    const cleanState = displayValue.replace(/,/g, '');
    const numState = parseFloat(cleanState);
    const currentVal = isNaN(numState) ? 0 : numState;
    
    if (Math.abs(currentVal - value) > 0.000001) {
       setDisplayValue(value === 0 ? '' : value.toLocaleString('en-US', { maximumFractionDigits: 10 }));
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const cleanVal = val.replace(/[^0-9.]/g, ''); 
    const parts = cleanVal.split('.');
    if (parts.length > 2) return;

    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const formatted = parts.join('.');
    setDisplayValue(formatted);

    const numVal = parseFloat(cleanVal);
    onChange(isNaN(numVal) ? 0 : numVal);
  };

  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      value={displayValue}
      onChange={handleChange}
    />
  );
};

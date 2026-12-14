import React from 'react';

interface UsdtIconProps {
  size?: number;
  className?: string;
}

export const UsdtIcon: React.FC<UsdtIconProps> = ({ size = 14, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={`inline-block shrink-0 ${className}`}
  >
    <circle cx="12" cy="12" r="11" fill="#26A17B" />
    <path
      d="M13.3 10.65V8.6H17.2V6.3H6.8V8.6H10.7V10.65C7.6 10.8 5.25 11.45 5.25 12.22C5.25 12.99 7.6 13.64 10.7 13.79V18.3H13.3V13.79C16.4 13.64 18.75 12.99 18.75 12.22C18.75 11.45 16.4 10.8 13.3 10.65ZM12 13.35C9.15 13.35 6.85 12.84 6.85 12.22C6.85 11.68 8.65 11.23 11.05 11.12V12.5C11.36 12.52 11.68 12.53 12 12.53C12.32 12.53 12.64 12.52 12.95 12.5V11.12C15.35 11.23 17.15 11.68 17.15 12.22C17.15 12.84 14.85 13.35 12 13.35Z"
      fill="#FFFFFF"
    />
  </svg>
);

interface UsdtTagProps {
  amount: string;
  prefix?: string;
  iconSize?: number;
  className?: string;
  labelClassName?: string;
}

export const UsdtTag: React.FC<UsdtTagProps> = ({
  amount,
  prefix = '',
  iconSize = 14,
  className = '',
  labelClassName = 'text-[#75C9FF]',
}) => (
  <span className={`inline-flex items-center gap-1 font-mono-tabular whitespace-nowrap ${className}`}>
    <span>
      {prefix}
      {amount}
    </span>
    <UsdtIcon size={iconSize} />
    <span className={labelClassName}>USDT</span>
  </span>
);

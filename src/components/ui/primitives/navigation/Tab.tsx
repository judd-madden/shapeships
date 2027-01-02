/**
 * Tab
 * States: Default, Hover, Selected
 */

interface TabProps {
  label: string;
  selected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  /** Slowly pulses the background, to draw the eye. */
  attention?: boolean;
  className?: string;
}

export function Tab({ 
  label,
  selected = false, 
  onClick, 
  disabled = false, 
  attention = false,
  className = "" 
}: TabProps) {
  const bgColor = selected ? 'var(--shapeships-grey-70)' : 'var(--shapeships-grey-90)'; // Grey 70 selected, Grey 90 default

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        relative rounded-tl-[10px] rounded-tr-[10px] w-full h-full
        group
        cursor-pointer
        disabled:opacity-50 disabled:cursor-not-allowed
        ${attention ? 'ss-tabAttention' : ''}
        ${className}
      `}
      style={{ backgroundColor: bgColor }}
    >
      <div className="flex flex-row items-center justify-center size-full">
        <div className="content-stretch flex items-center justify-center px-[20px] py-[10px] relative w-full">
          <p 
            className={`
              font-bold leading-[normal] relative text-[15px] 2xl:text-[18px] text-nowrap text-white
              ${!selected ? 'group-hover:underline decoration-solid' : ''}
            `}
            style={{ 
              textUnderlinePosition: 'from-font'
            }}
          >
            {label}
          </p>
        </div>
      </div>
    </button>
  );
}
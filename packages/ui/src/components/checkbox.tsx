"use client";

import * as React from "react";
import { cn } from "../lib/utils";
import { Check, Minus } from "lucide-react";

export interface CheckboxProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  checked?: boolean;
  indeterminate?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

const Checkbox = React.forwardRef<HTMLButtonElement, CheckboxProps>(
  (
    { className, checked = false, indeterminate = false, onCheckedChange, disabled, ...props },
    ref,
  ) => {
    const isChecked = indeterminate ? false : checked;

    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={indeterminate ? "mixed" : isChecked}
        ref={ref}
        disabled={disabled}
        className={cn(
          "peer h-4 w-4 shrink-0 rounded-sm border border-primary ring-offset-background",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          (isChecked || indeterminate) &&
            "bg-primary text-primary-foreground border-primary",
          className,
        )}
        onClick={() => onCheckedChange?.(!checked)}
        {...props}
      >
        <span className="flex items-center justify-center">
          {indeterminate ? (
            <Minus className="h-3 w-3" />
          ) : isChecked ? (
            <Check className="h-3 w-3" />
          ) : null}
        </span>
      </button>
    );
  },
);
Checkbox.displayName = "Checkbox";

export { Checkbox };

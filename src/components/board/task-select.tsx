"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type TaskSelectOption = { value: string; label: string };

export function TaskSelect({
  id,
  name,
  value,
  options,
  placeholder,
  onValueChange,
}: {
  id?: string;
  name: string;
  value: string;
  options: TaskSelectOption[];
  placeholder?: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <Select<string>
      name={name}
      items={options}
      value={value}
      onValueChange={(next) => {
        if (typeof next === "string") onValueChange(next);
      }}
    >
      <SelectTrigger
        id={id}
        className="h-11 w-full rounded-md border-border bg-card px-3 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-card"
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="rounded-[14px] border border-border bg-popover p-1.5 shadow-theme">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className="rounded-[10px] py-2">
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

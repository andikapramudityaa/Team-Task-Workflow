"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  formatDateOnlyLong,
  parseDateOnly,
  toDateOnly,
} from "@/lib/tasks";

export function DueDatePicker({
  id,
  name = "dueDate",
  defaultValue,
}: {
  id?: string;
  name?: string;
  defaultValue?: string | null;
}) {
  const [date, setDate] = useState<Date | undefined>(() => parseDateOnly(defaultValue));
  const [open, setOpen] = useState(false);

  const formatted = date ? formatDateOnlyLong(toDateOnly(date)) : "";

  return (
    <>
      <input type="hidden" name={name} value={date ? toDateOnly(date) : ""} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              id={id}
              aria-label={`Due date: ${formatted || "Pick a date"}`}
              className={cn(
                "flex h-11 w-full items-center justify-between gap-2 rounded-md border border-border bg-card px-3 text-left text-sm shadow-xs transition-colors outline-none hover:border-ring/50 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50",
                !formatted && "text-muted-foreground",
              )}
            />
          }
        >
          <span className="truncate">{formatted || "Pick a date"}</span>
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-auto rounded-[18px] border border-border bg-popover p-2 shadow-theme"
        >
          <Calendar
            mode="single"
            selected={date}
            defaultMonth={date}
            onSelect={(nextDate) => {
              setDate(nextDate);
              if (nextDate) setOpen(false);
            }}
          />
          {date ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setDate(undefined);
                setOpen(false);
              }}
              className="h-9 w-full justify-center rounded-md text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Clear date
            </Button>
          ) : null}
        </PopoverContent>
      </Popover>
    </>
  );
}

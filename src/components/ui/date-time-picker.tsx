"use client";

import { format, isValid, parse } from "date-fns";
import { CalendarClock } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

function parseDateTimeLocal(value: string): Date | undefined {
  if (!value) return undefined;
  // Accept datetime-local strings like 2026-03-01T14:30
  const parsed = parse(value, "yyyy-MM-dd'T'HH:mm", new Date());
  if (isValid(parsed)) return parsed;
  const asDate = new Date(value);
  return isValid(asDate) ? asDate : undefined;
}

function toDateTimeLocal(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

export function DateTimePicker({
  value,
  onChange,
  placeholder = "Pick date & time",
  disabled,
  id,
  className,
  allowClear = true,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  allowClear?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = parseDateTimeLocal(value);

  const hour = selected ? format(selected, "HH") : "12";
  const minute = useMemo(() => {
    if (!selected) return "00";
    const m = selected.getMinutes();
    const snapped = Math.round(m / 5) * 5;
    return String(snapped === 60 ? 55 : snapped).padStart(2, "0");
  }, [selected]);

  function emit(next: Date) {
    onChange(toDateTimeLocal(next));
  }

  function onDaySelect(date: Date | undefined) {
    if (!date) {
      onChange("");
      return;
    }
    const next = new Date(date);
    next.setHours(Number(hour), Number(minute), 0, 0);
    emit(next);
  }

  function onHourChange(h: string | null) {
    if (h == null) return;
    const base = selected ?? new Date();
    const next = new Date(base);
    next.setHours(Number(h), Number(minute), 0, 0);
    emit(next);
  }

  function onMinuteChange(m: string | null) {
    if (m == null) return;
    const base = selected ?? new Date();
    const next = new Date(base);
    next.setHours(Number(hour), Number(m), 0, 0);
    emit(next);
  }

  const hourItems = HOURS.map((h) => ({ label: h, value: h }));
  const minuteItems = MINUTES.map((m) => ({ label: m, value: m }));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            data-empty={!selected}
            className={cn(
              "h-9 w-full justify-between font-normal text-foreground focus-visible:ring-2 data-[empty=true]:text-muted-foreground/50",
              className,
            )}
          />
        }
      >
        {selected ? format(selected, "PPP p") : <span>{placeholder}</span>}
        <CalendarClock className="size-4 opacity-60" />
      </PopoverTrigger>
      <PopoverContent className="w-auto gap-0 p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={onDaySelect}
        />
        <div className="flex items-center gap-2 border-t px-3 py-2">
          <span className="text-xs text-muted-foreground">Time</span>
          <Select items={hourItems} value={hour} onValueChange={onHourChange}>
            <SelectTrigger className="h-8 w-[4.5rem]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {hourItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-muted-foreground">:</span>
          <Select items={minuteItems} value={minute} onValueChange={onMinuteChange}>
            <SelectTrigger className="h-8 w-[4.5rem]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {minuteItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {allowClear && value ? (
          <div className="border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              Clear
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

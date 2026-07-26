"use client";

import { useEffect, useState } from "react";
import PhoneInputBase, {
  type Country,
  type Value,
} from "react-phone-number-input";
import flags from "react-phone-number-input/flags";

import {
  detectDefaultPhoneCountry,
  syncDefaultPhoneCountry,
} from "@/lib/auth/phone";
import { cn } from "@/lib/utils";

import "react-phone-number-input/style.css";

type PhoneInputProps = {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  name?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  placeholder?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
};

export function PhoneInput({
  value,
  onChange,
  onBlur,
  name,
  disabled,
  className,
  id,
  placeholder = "Phone number",
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: PhoneInputProps) {
  const [defaultCountry, setDefaultCountry] = useState<Country>(() =>
    syncDefaultPhoneCountry(),
  );

  useEffect(() => {
    let cancelled = false;
    void detectDefaultPhoneCountry().then((country) => {
      if (!cancelled) setDefaultCountry(country);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <PhoneInputBase
      international
      countryCallingCodeEditable={false}
      flags={flags}
      defaultCountry={defaultCountry}
      value={(value || undefined) as Value | undefined}
      onChange={(next) => onChange(next ?? "")}
      onBlur={onBlur}
      name={name}
      id={id}
      disabled={disabled}
      placeholder={placeholder}
      className={cn("PhoneInput eatwell-phone-input", className)}
      numberInputProps={{
        className: "PhoneInputInput",
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
      }}
    />
  );
}

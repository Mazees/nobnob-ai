import { useRef, useState } from "react";
import { controlClass } from "./PostsUi";

const units = ["Jam", "Menit", "Detik"];

export function DurationInput({
  value,
  onChange,
  onBlur,
  inputRef,
  disabled,
  invalid,
}) {
  const [parts, setParts] = useState(() =>
    value ? value.split(":") : ["", "", ""],
  );
  const inputs = useRef([]);

  function focus(index) {
    inputs.current[index]?.focus();
    inputs.current[index]?.select();
  }

  function update(index, text) {
    const digits = text.replace(/\D/g, "").slice(0, 2);
    const next = parts.map((part, i) => (i === index ? digits : part));
    setParts(next);
    onChange(
      next.every((part) => !part)
        ? ""
        : next.map((part) => part.padStart(2, "0")).join(":"),
    );
    if (digits.length === 2 && index < 2) focus(index + 1);
  }

  return (
    <fieldset
      disabled={disabled}
      className="space-y-2"
      aria-describedby={invalid ? "duration-error" : undefined}
    >
      <legend className="text-sm font-medium">Durasi</legend>
      <div className="flex items-start gap-2">
        {units.map((unit, index) => (
          <div key={unit} className="flex items-start gap-2">
            {index > 0 && (
              <span aria-hidden="true" className="pt-2.5 text-muted">
                :
              </span>
            )}
            <label className="grid w-16 gap-1.5 text-center text-xs text-muted sm:w-20">
              <input
                ref={(element) => {
                  inputs.current[index] = element;
                  if (index === 0) inputRef(element);
                }}
                aria-label={`Durasi ${unit.toLowerCase()}`}
                aria-invalid={invalid}
                aria-describedby={invalid ? "duration-error" : undefined}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                placeholder="00"
                value={parts[index]}
                onChange={(event) => update(index, event.target.value)}
                onFocus={(event) => event.target.select()}
                onBlur={() => {
                  setParts((current) =>
                    current.map((part, i) =>
                      i === index && part ? part.padStart(2, "0") : part,
                    ),
                  );
                  onBlur();
                }}
                onKeyDown={(event) => {
                  if (event.key === "Backspace" && !parts[index] && index > 0) {
                    event.preventDefault();
                    focus(index - 1);
                  }
                  if (
                    event.key === "ArrowLeft" &&
                    event.currentTarget.selectionStart === 0 &&
                    index > 0
                  ) {
                    event.preventDefault();
                    focus(index - 1);
                  }
                  if (
                    event.key === "ArrowRight" &&
                    event.currentTarget.selectionEnd === parts[index].length &&
                    index < 2
                  ) {
                    event.preventDefault();
                    focus(index + 1);
                  }
                }}
                className={`${controlClass} text-center text-base tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20`}
              />
              {unit}
            </label>
          </div>
        ))}
      </div>
    </fieldset>
  );
}

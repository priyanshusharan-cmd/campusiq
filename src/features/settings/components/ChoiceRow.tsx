import React, { useState } from 'react';
import { ListRow, Sheet } from '@/components/ui';
import type { IconName } from '@/components/ui';
import { RadioRows, type RadioOption } from '@/components/form/RadioRows';

interface ChoiceRowProps<Value extends string> {
  title: string;
  icon: IconName;
  options: readonly RadioOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}

/** A setting with its current value. Pressing it opens the choices. */
export function ChoiceRow<Value extends string>({ title, icon, options, value, onChange }: ChoiceRowProps<Value>) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ListRow title={title} icon={icon} value={options.find((option) => option.value === value)?.label} onPress={() => setOpen(true)} />
      <Sheet visible={open} onClose={() => setOpen(false)} title={title}>
        <RadioRows
          label={title}
          options={options}
          value={value}
          onChange={(next) => {
            onChange(next);
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}

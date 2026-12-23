import { useState } from 'react';

interface SheetItem<Item> {
  /** Kept after closing, so the sheet does not lose its text while it slides away. */
  item: Item | null;
  isOpen: boolean;
  open: (item: Item) => void;
  close: () => void;
}

/** What a sheet is about, and whether it is showing. */
export function useSheetItem<Item>(): SheetItem<Item> {
  const [item, setItem] = useState<Item | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  return {
    item,
    isOpen,
    open: (next) => {
      setItem(next);
      setIsOpen(true);
    },
    close: () => setIsOpen(false),
  };
}

import { createContext } from 'react';

export interface MenuOverlayHost {
  host: HTMLDivElement | null;
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const MenuOverlayContext = createContext<MenuOverlayHost | null>(null);

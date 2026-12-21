import { createContext, useRef } from "react";

export const HeaderContext = createContext({
  mobileMenuOpen: false, 
  setMobileMenuOpen: (el: boolean) => {},
  menuRef: null as any,
  isMobile: false,
  onDark: true,
});

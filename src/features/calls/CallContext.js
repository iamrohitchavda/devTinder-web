import { createContext, useContext } from "react";
export const CallContext = createContext(null);
export const useVoiceCall = () => useContext(CallContext);

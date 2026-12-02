import { io } from "socket.io-client";
import { API_BASE_URL } from "./constants";

let socketInstance = null;

export const createSocketConnection = () => {
  if (!socketInstance) {
    const isLocal = location.hostname === "localhost";
    socketInstance = io(isLocal ? API_BASE_URL : "/", {
      withCredentials: true,
      ...(isLocal ? {} : { path: "/api/socket.io" }),
    });
  } else if (!socketInstance.connected) {
    socketInstance.connect();
  }
  return socketInstance;
};

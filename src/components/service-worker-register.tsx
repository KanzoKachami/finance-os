"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Тихо игнорируем — если регистрация не удалась, приложение
        // просто останется обычным сайтом, ничего не сломается.
      });
    }
  }, []);

  return null;
}
